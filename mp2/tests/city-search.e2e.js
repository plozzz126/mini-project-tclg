import { test, expect } from "@playwright/test";

const shanghai = {
  id: 1796236,
  name: "Шанхай",
  latitude: 31.22222,
  longitude: 121.45806,
  country: "Китай",
};

// Recover the visible map center from tile coordinates and screen positions.
// This checks Leaflet movement, independently of the city label in React.
async function mapCenter(page) {
  return page.locator(".quake-map").evaluate((map) => {
    const tile = map.querySelector("img.leaflet-tile-loaded");
    if (!tile) return null;
    const match = new URL(tile.src).pathname.match(
      /\/(\d+)\/(\d+)\/(\d+)\.png/,
    );
    if (!match) return null;
    const [, zoom, x, y] = match.map(Number);
    const mapRect = map.getBoundingClientRect();
    const rect = tile.getBoundingClientRect();
    const worldSize = 256 * 2 ** zoom;
    const px = x * 256 + mapRect.left + mapRect.width / 2 - rect.left;
    const py = y * 256 + mapRect.top + mapRect.height / 2 - rect.top;
    return {
      lon: (px / worldSize) * 360 - 180,
      lat:
        (Math.atan(Math.sinh(Math.PI * (1 - (2 * py) / worldSize))) * 180) /
        Math.PI,
      zoom,
    };
  });
}

async function expectMapCity(page, city) {
  await expect(
    page.getByRole("region", {
      name: `Карта землетрясений рядом с городом ${city.name}`,
      exact: true,
    }),
  ).toBeVisible();
  await expect
    .poll(async () => {
      const center = await mapCenter(page);
      return center
        ? Math.max(
            Math.abs(center.lat - city.lat),
            Math.abs(center.lon - city.lon),
          )
        : Infinity;
    })
    .toBeLessThan(0.2);
}

test.beforeEach(async ({ page }) => {
  await page.route("**/fonts.googleapis.com/**", (route) => route.abort());
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1eQAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  await page.route("**/fdsnws/event/1/**", (route) => {
    const url = new URL(route.request().url());
    const almaty = Number(url.searchParams.get("latitude")) === 43.25;
    return route.fulfill({
      json: url.pathname.endsWith("/count")
        ? { count: almaty ? 1 : 0 }
        : {
            features: [
              {
                id: "almaty-only",
                properties: {
                  mag: 5,
                  place: "Событие Алматы",
                  time: 1705946940000,
                },
                geometry: { coordinates: [77, 43, 10] },
              },
            ],
          },
    });
  });
  await page.route("**/geocoding-api.open-meteo.com/**", (route) =>
    route.fulfill({ json: { results: [shanghai] } }),
  );
});

test("quick cities and radius update results and actual map without pressing Apply", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Событие Алматы", exact: true }),
  ).toBeVisible();
  await expectMapCity(page, { name: "Алматы", lat: 43.25, lon: 76.92 });

  await page.getByRole("button", { name: "Астана", exact: true }).click();
  await expectMapCity(page, { name: "Астана", lat: 51.1694, lon: 71.4491 });
  await expect(
    page.getByText("За период землетрясений не найдено", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Событие Алматы", exact: true }),
  ).toHaveCount(0);
  await expect(page).toHaveURL(/city=.*&lat=51\.1694&lon=71\.4491/);

  const zoom = (await mapCenter(page)).zoom;
  const request = page.waitForRequest((req) => {
    const url = new URL(req.url());
    return (
      url.pathname.endsWith("/count") &&
      url.searchParams.get("maxradiuskm") === "2000" &&
      url.searchParams.get("latitude") === "51.1694"
    );
  });
  await page.getByLabel("Радиус поиска").press("End");
  await request;
  await expect(page.locator(".map-chip")).toHaveText("Радиус 2000 км");
  await expect
    .poll(async () => (await mapCenter(page))?.zoom ?? zoom)
    .toBeLessThan(zoom);
  expect(errors).toEqual([]);
});

test("typing Shanghai then Enter selects the city and searches automatically", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Название города").fill("Шанхай");
  await page.getByLabel("Название города").press("Enter");
  await expectMapCity(page, {
    name: "Шанхай",
    lat: shanghai.latitude,
    lon: shanghai.longitude,
  });
  await expect(page).toHaveURL(/lat=31\.22222&lon=121\.45806/);
  await expect(
    page.getByText("За период землетрясений не найдено", { exact: true }),
  ).toBeVisible();
});

test("autocomplete selection and the main search button resolve the typed city", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Название города").fill("Шан");
  await page.getByRole("button", { name: "Шанхай Китай", exact: true }).click();
  await expectMapCity(page, {
    name: "Шанхай",
    lat: shanghai.latitude,
    lon: shanghai.longitude,
  });
  await page.getByRole("button", { name: "Астана", exact: true }).click();
  await expectMapCity(page, { name: "Астана", lat: 51.1694, lon: 71.4491 });
  await page.getByLabel("Название города").fill("Шанхай");
  await page.locator(".primary-button").click();
  await expectMapCity(page, {
    name: "Шанхай",
    lat: shanghai.latitude,
    lon: shanghai.longitude,
  });
});
