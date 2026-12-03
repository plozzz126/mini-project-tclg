import { test, expect } from "@playwright/test";

const PARIS_FR = {
  id: 2988507,
  name: "Париж",
  country: "Франция",
  country_code: "FR",
  admin1: "Иль-де-Франс",
  latitude: 48.85341,
  longitude: 2.3488,
  timezone: "Europe/Paris",
};
const PARIS_US = {
  id: 9990001,
  name: "Париж",
  country: "США",
  country_code: "US",
  admin1: "Техас",
  latitude: 33.66,
  longitude: -95.56,
  timezone: "America/Chicago",
};
const SYDNEY = {
  id: 2147714,
  name: "Сидней",
  country: "Австралия",
  country_code: "AU",
  admin1: "Новый Южный Уэльс",
  latitude: -33.86785,
  longitude: 151.20732,
  timezone: "Australia/Sydney",
};

async function mockApis(page, { airError = false, responseGate } = {}) {
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await page.route("https://**open-meteo.com/**", async (route) => {
    const url = new URL(route.request().url());
    const time = Math.floor(Date.now() / 3_600_000) * 3600;
    if (responseGate) await responseGate;
    const query = url.searchParams.get("name")?.toLowerCase() || "";
    if (
      url.hostname.includes("geocoding") &&
      (query.includes("пари") || query.includes("paris"))
    )
      return route.fulfill({ json: { results: [PARIS_FR, PARIS_US] } });
    if (url.hostname.includes("geocoding") && query.includes("сидн"))
      return route.fulfill({ json: { results: [SYDNEY] } });
    if (url.hostname.includes("geocoding"))
      return route.fulfill({
        json: {
          results: [
            {
              id: 123,
              name: "Павлодар",
              admin1: "Павлодарская область",
              country_code: "KZ",
              latitude: 52.28,
              longitude: 76.95,
            },
          ],
        },
      });
    const selectedWorldCity = [PARIS_FR, PARIS_US, SYDNEY].find(
      (city) => city.latitude === Number(url.searchParams.get("latitude")),
    );
    const timezone = selectedWorldCity?.timezone || "Asia/Almaty";
    if (url.hostname.startsWith("air-quality") && airError)
      return route.fulfill({ status: 503, json: {} });
    if (url.hostname.startsWith("air-quality")) {
      const pm25 = Number(url.searchParams.get("latitude")) > 50 ? 25 : 12;
      return route.fulfill({
        json: {
          timezone,
          current: { time, pm2_5: pm25, pm10: 30 },
          hourly: {
            time: Array.from({ length: 48 }, (_, i) => time + i * 3600),
            pm2_5: Array.from(
              { length: 48 },
              (_, i) => pm25 + Math.sin(i / 3) * 7,
            ),
            pm10: Array.from({ length: 48 }, () => 30),
          },
        },
      });
    }
    return route.fulfill({
      json: {
        timezone,
        current: {
          time,
          temperature_2m: 16,
          apparent_temperature: 15,
          wind_speed_10m: 2.5,
          relative_humidity_2m: 62,
          weather_code: 1,
          is_day: 1,
        },
      },
    });
  });
}

test("показывает загрузку, реальные поля ответа, график и методику", async ({
  page,
}) => {
  let releaseResponses;
  const responseGate = new Promise((resolve) => {
    releaseResponses = resolve;
  });
  await mockApis(page, { responseGate });
  await page.goto("/");
  try {
    await expect(page.getByText("Узнаём погоду…")).toBeVisible();
  } finally {
    releaseResponses();
  }
  await expect(
    page.getByRole("heading", { name: "Приемлемый воздух" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Текущая погода" }),
  ).toContainText("+16°");
  await expect(page.locator(".bar")).toHaveCount(24);
  await page
    .getByRole("button", { name: "Как оценивается качество воздуха" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("ищет город и сохраняет выбор после перезагрузки", async ({ page }) => {
  await mockApis(page);
  await page.goto("/");
  await page.getByRole("textbox", { name: "Найти город мира" }).fill("Павл");
  await page.getByRole("button", { name: /Павлодар Павлодарская/ }).click();
  await expect(
    page.getByRole("heading", { name: "Павлодар", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "В избранное", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Павлодар", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "В избранном", exact: true }),
  ).toBeVisible();
});

test("ищет одноимённые города мира, сохраняет страну и сравнивает зарубежные города", async ({
  page,
}) => {
  await mockApis(page);
  await page.goto("/");
  await page.getByRole("textbox", { name: "Найти город мира" }).fill("Париж");
  await expect(
    page.getByRole("button", { name: /Париж Иль-де-Франс · Франция/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Париж Техас · США/ }).click();
  await expect(page.locator(".city-country")).toHaveText("США");
  await expect(page.locator(".country-tag")).toHaveText("US");
  await page.getByRole("button", { name: "В избранное", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Париж", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".city-country")).toHaveText("США");
  await page
    .getByRole("button", { name: "Сравнить города", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Найти город для сравнения" })
    .fill("Сидней");
  await page
    .getByRole("button", { name: /Сидней Новый Южный Уэльс · Австралия/ })
    .click();
  await expect(page.locator(".compare-card").first()).toContainText("США");
  await expect(page.locator(".compare-card").last()).toContainText("Австралия");
  await expect(page.locator(".compare-card").last()).toContainText("Сидней");
});

test("показывает время и южную широту для Сиднея", async ({ page }) => {
  await mockApis(page);
  await page.goto("/");
  await page.getByRole("textbox", { name: "Найти город мира" }).fill("Сидней");
  await page
    .getByRole("button", { name: /Сидней Новый Южный Уэльс · Австралия/ })
    .click();
  await expect(page.locator(".city-country")).toHaveText("Австралия");
  await expect(page.locator(".weather-card .city-coordinate")).toContainText(
    "ю. ш.",
  );
  const expectedTime = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Australia/Sydney",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000));
  await expect(page.locator(".weather-card .card-heading .eyebrow")).toHaveText(
    expectedTime,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
});

test("показывает погоду при ошибке сервиса воздуха и восстанавливается", async ({
  page,
}) => {
  await mockApis(page, { airError: true });
  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Качество воздуха" }),
  ).toContainText("HTTP 503");
  await expect(
    page.getByRole("region", { name: "Текущая погода" }),
  ).toContainText("+16°");
  await expect(
    page.getByRole("region", { name: "Рекомендации" }),
  ).toContainText("Недостаточно данных");
  await page.unroute("https://**open-meteo.com/**");
  await mockApis(page);
  await page.getByRole("button", { name: "Обновить данные" }).click();
  await expect(
    page.getByRole("heading", { name: "Приемлемый воздух" }),
  ).toBeVisible();
});

test("сравнивает два города и удаляет избранное", async ({ page }) => {
  await mockApis(page);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Сравнить города", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Где воздух чище?" }),
  ).toBeVisible();
  await expect(page.locator(".comparison-insight")).toContainText("Алматы");
  await expect(page.locator(".comparison-insight")).toContainText("13 мкг/м³");
  await page.getByRole("button", { name: /^Избранное/ }).click();
  await page
    .getByRole("button", { name: "Удалить Алматы из избранного" })
    .click();
  await expect(page.locator(".favorite-cards")).not.toContainText("Алматы");
});

test("использует кеш при возврате в город и обновляет по кнопке", async ({
  page,
}) => {
  let weatherRequests = 0;
  await mockApis(page);
  page.on("request", (request) => {
    if (request.url().includes("api.open-meteo.com/v1/forecast"))
      weatherRequests += 1;
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Приемлемый воздух" }),
  ).toBeVisible();
  await page
    .locator(".favorites-strip")
    .getByRole("button", { name: "Астана" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Есть загрязнение" }),
  ).toBeVisible();
  const beforeReturn = weatherRequests;
  await page
    .locator(".favorites-strip")
    .getByRole("button", { name: "Алматы" })
    .click();
  await expect(page.locator(".update-status")).toContainText("Из кеша");
  expect(weatherRequests).toBe(beforeReturn);
  await page.getByRole("button", { name: "Обновить данные" }).click();
  await expect(page.locator(".update-status")).toContainText("Получено");
  expect(weatherRequests).toBeGreaterThan(beforeReturn);
});

test("обрабатывает геолокацию и не выходит за ширину экрана", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 43.25, longitude: 76.92 });
  await mockApis(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Мой город", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Моё местоположение" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
