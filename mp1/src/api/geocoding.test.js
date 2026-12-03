import { afterEach, expect, it, vi } from "vitest";
import { searchCities } from "./geocoding";

afterEach(() => vi.unstubAllGlobals());

it("возвращает одноимённые города из разных стран без ограничения KZ", async () => {
  const cities = [
    {
      id: 1,
      name: "Париж",
      country_code: "FR",
      latitude: 48.85,
      longitude: 2.35,
    },
    {
      id: 2,
      name: "Париж",
      country_code: "US",
      latitude: 33.66,
      longitude: -95.56,
    },
  ];
  const fetch = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ results: cities }) });
  vi.stubGlobal("fetch", fetch);
  expect(await searchCities("Париж")).toEqual(cities);
  const url = new URL(fetch.mock.calls[0][0]);
  expect(url.searchParams.has("countryCode")).toBe(false);
});

it("принимает отрицательные координаты и исключает некорректные результаты", async () => {
  const sydney = {
    name: "Сидней",
    country_code: "AU",
    latitude: -33.86785,
    longitude: 151.20732,
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            sydney,
            { name: "Invalid", latitude: 91, longitude: 0 },
            { name: "Missing", latitude: null, longitude: 0 },
            { name: " ", latitude: 0, longitude: 0 },
          ],
        }),
      }),
  );
  expect(await searchCities("Сидней")).toEqual([sydney]);
});

it("возвращает пустой список, если город не найден", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({ generationtime_ms: 1 }),
      }),
  );
  expect(await searchCities("Несуществующий город")).toEqual([]);
});
