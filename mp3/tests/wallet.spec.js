import { test, expect } from "@playwright/test";
async function mockRates(page) {
  await page.route(
    /https:\/\/(cdn\.jsdelivr\.net|[^/]+\.currency-api\.pages\.dev)\/.*/,
    async (route) => {
      const url = route.request().url();
      const date =
        url.match(/@(\d{4}-\d{2}-\d{2})/)?.[1] ||
        url.match(/\/\/(\d{4}-\d{2}-\d{2})\./)?.[1] ||
        "2026-10-03";
      await route.fulfill({
        json: {
          date,
          kzt: {
            usd: 0.002,
            eur: 0.0018,
            try: 0.08,
            aed: 0.007,
            gel: 0.005,
            thb: 0.07,
            cny: 0.014,
            uzs: 25,
            kgs: 0.17,
            jpy: 0.3,
            krw: 2.5,
            vnd: 50,
            idr: 30,
            kzt: 1,
          },
        },
      });
    },
  );
}
async function createTrip(page) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Новая поездка", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Название поездки").fill("Осень в Стамбуле");
  await dialog.getByLabel("Бюджет, ₸").fill("100000");
  await dialog.getByLabel("Дата отъезда").fill("2026-10-01");
  await dialog.getByLabel("Дата возвращения").fill("2026-10-10");
  await dialog.getByLabel("Участники").fill("Алия, Данияр, Я");
  await dialog.getByRole("button", { name: "Создать поездку" }).click();
  await expect(page).toHaveURL(/\/trip\//);
}
async function addExpense(page, amount, currency, date, comment) {
  await page
    .getByRole("button", { name: "Добавить расход", exact: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Сумма", { exact: true }).fill(String(amount));
  await dialog
    .getByRole("combobox", { name: "Валюта", exact: true })
    .selectOption(currency);
  await dialog.getByLabel("Дата расхода").fill(date);
  await dialog.getByLabel("Комментарий").fill(comment);
  await dialog
    .getByRole("button", { name: "Добавить расход", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
}
test("три валюты и даты, F5, редактирование, CSV, удаление и долги", async ({
  page,
}) => {
  await mockRates(page);
  await createTrip(page);
  await addExpense(page, 100, "usd", "2026-10-01", "Отель");
  await addExpense(page, 800, "try", "2026-10-02", "Кофе");
  await addExpense(page, 1500, "kzt", "2026-10-03", "Такси");
  await expect(
    page.locator(".budget-metrics").getByText(/61.500,00/),
  ).toBeVisible();
  await expect(page.locator(".debts li")).toHaveCount(2);
  const tripUrl = page.url();
  await page.reload();
  await expect(page.locator(".expense-item")).toHaveCount(3);
  await page.getByRole("button", { name: "Редактировать Кофе" }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Сумма", { exact: true })
    .fill("1600");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(
    page.locator(".budget-metrics").getByText(/71.500,00/),
  ).toBeVisible();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Экспорт CSV" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  await page.getByRole("button", { name: "Посчитать разницу" }).click();
  await expect(page.locator(".comparison-result")).toBeVisible();
  await page.getByRole("button", { name: "Курс TRY за 30 дней" }).click();
  await expect(
    page.getByRole("img", { name: /Стоимость 1 TRY/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Удалить расход Такси" }).click();
  await page
    .locator(".expense-confirm")
    .getByRole("button", { name: "Удалить", exact: true })
    .click();
  await expect(page.locator(".expense-item")).toHaveCount(2);
  await page.getByRole("link", { name: "Все поездки", exact: true }).click();
  await page
    .getByRole("button", { name: "Удалить поездку Осень в Стамбуле" })
    .click();
  await page
    .locator(".inline-confirm")
    .getByRole("button", { name: "Удалить", exact: true })
    .click();
  await expect(page.locator(".trip-card")).toHaveCount(0);
  await page.goto(tripUrl);
  await expect(
    page.getByRole("heading", { name: "Поездка не найдена" }),
  ).toBeVisible();
});
test("конвертер в обе стороны и историческая дата", async ({ page }) => {
  await mockRates(page);
  await page.goto("/rates");
  await expect(page.locator(".converter-result strong")).toHaveText(
    /50.000,00/,
  );
  await page
    .getByRole("button", { name: "Поменять направление конвертации" })
    .click();
  await page.getByLabel("Сумма для конвертации").fill("50000");
  await expect(page.locator(".converter-result strong")).toHaveText(/100,00/);
  await page.getByLabel("Режим даты курса").selectOption("custom");
  await page.getByLabel("Дата курса", { exact: true }).fill("2026-10-01");
  await expect(page.locator(".rate-date")).toContainText("1 окт. 2026");
});
test("повреждённое хранилище и неизвестный маршрут не ломают приложение", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("travel-wallet:trips:v1", "abc"),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Мои поездки" }),
  ).toBeVisible();
  await expect(page.locator(".trip-card")).toHaveCount(0);
  await page.goto("/unknown");
  await expect(
    page.getByRole("heading", { name: "Кажется, мы сбились с пути" }),
  ).toBeVisible();
});
test("новая сессия браузера пуста", async ({ page, browser }) => {
  await createTrip(page);
  const fresh = await browser.newContext();
  const cleanPage = await fresh.newPage();
  await cleanPage.goto(new URL("/", page.url()).href);
  await expect(cleanPage.locator(".trip-card")).toHaveCount(0);
  await expect(
    cleanPage.getByRole("button", { name: "Создать первую поездку" }),
  ).toBeVisible();
  await fresh.close();
});
test("ошибка обоих API: понятное сообщение и повторная загрузка", async ({
  page,
}) => {
  await page.route(
    /https:\/\/(cdn\.jsdelivr\.net|[^/]+\.currency-api\.pages\.dev)\/.*/,
    (route) => route.fulfill({ status: 404, body: "not found" }),
  );
  await page.goto("/rates");
  await expect(page.getByRole("alert")).toContainText(
    "Не удалось загрузить курсы",
  );
  await page.unrouteAll();
  await mockRates(page);
  await page.getByRole("button", { name: "Повторить загрузку" }).click();
  await expect(page.locator(".converter-result strong")).toHaveText(
    /50.000,00/,
  );
});
test("мобильный экран без горизонтального скролла", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockRates(page);
  for (const url of ["/", "/rates"]) {
    await page.goto(url);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await createTrip(page);
  await addExpense(
    page,
    100,
    "usd",
    "2026-10-01",
    "Длинный комментарий о поездке",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("перерасход выделяется красным, сбой курса не сохраняет расход", async ({
  page,
}) => {
  await createTrip(page);
  await addExpense(page, 120000, "kzt", "2026-10-01", "Билеты");
  await expect(page.locator(".budget-metrics .negative-light")).toHaveText(
    /-20.000,00/,
  );
  await expect(page.locator(".trip-budget .progress")).toHaveClass(/over/);
  await page.route(
    /https:\/\/(cdn\.jsdelivr\.net|[^/]+\.currency-api\.pages\.dev)\/.*/,
    (route) => route.fulfill({ status: 404, body: "not found" }),
  );
  await page
    .getByRole("button", { name: "Добавить расход", exact: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Сумма", { exact: true }).fill("100");
  await dialog
    .getByRole("combobox", { name: "Валюта", exact: true })
    .selectOption("usd");
  await dialog.getByLabel("Дата расхода").fill("2026-10-02");
  await dialog
    .getByRole("button", { name: "Добавить расход", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("обоих серверах");
  await expect(page.locator(".expense-item")).toHaveCount(1);
  await dialog.getByRole("button", { name: "Отмена" }).click();
  await page.reload();
  await expect(page.locator(".expense-item")).toHaveCount(1);
});
