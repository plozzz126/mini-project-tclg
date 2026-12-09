import { describe, expect, it } from "vitest";
import {
  formatAlmaty,
  haversineKm,
  magClass,
  normalizeQuake,
  quakesCsv,
  sortQuakes,
  yearlyCounts,
} from "./quakes.js";
import {
  defaultFilters,
  filtersSearch,
  readFilters,
  validateFilters,
} from "./filters.js";

describe("география и GeoJSON", () => {
  it("расстояние Алматы — Бишкек около 194 км", () => {
    expect(
      haversineKm({ lat: 43.25, lon: 76.92 }, { lat: 42.87, lon: 74.59 }),
    ).toBeCloseTo(194, 0);
  });
  it("совпадающие точки дают ноль, антиподы не дают NaN", () => {
    expect(haversineKm({ lat: 0, lon: 0 }, { lat: 0, lon: 0 })).toBe(0);
    expect(haversineKm({ lat: 0, lon: 0 }, { lat: 0, lon: 180 })).toBeCloseTo(
      Math.PI * 6371,
    );
  });
  it("разбирает порядок долгота, широта, глубина", () => {
    const q = normalizeQuake({
      id: "test",
      properties: { mag: 7, time: 1705946940000 },
      geometry: { coordinates: [78.65, 41.26, 13] },
    });
    expect(q).toMatchObject({ lat: 41.26, lon: 78.65, depthKm: 13, mag: 7 });
  });
  it("отбрасывает событие без координат, сохраняет неизвестную магнитуду", () => {
    expect(normalizeQuake({})).toBeNull();
    expect(
      normalizeQuake({
        id: "x",
        properties: { time: 0 },
        geometry: { coordinates: [0, 0, 0] },
      }).mag,
    ).toBeNull();
  });
});

describe("магнитуда, время, сортировка", () => {
  it.each([
    [2.99, "micro"],
    [3, "minor"],
    [3.99, "minor"],
    [4, "light"],
    [5, "moderate"],
    [6, "strong"],
    [7, "major"],
  ])("M %s → %s", (mag, expected) => expect(magClass(mag)).toBe(expected));
  it("учитывает историческое UTC+6 для Алматы в январе 2024", () => {
    expect(formatAlmaty(1705946940000)).toBe("23.01.2024, 00:09");
  });
  it("учитывает UTC+5 после смены часового пояса", () => {
    expect(formatAlmaty(Date.parse("2024-04-01T00:00:00Z"))).toBe(
      "01.04.2024, 05:00",
    );
  });
  const data = [
    { id: "a", time: 1, mag: 6, distanceKm: 200 },
    { id: "b", time: 2, mag: 4, distanceKm: 10 },
  ];
  it("сортирует по дате, магнитуде и расстоянию, не изменяет исходный массив", () => {
    expect(sortQuakes(data, "time")[0].id).toBe("b");
    expect(sortQuakes(data, "mag")[0].id).toBe("a");
    expect(sortQuakes(data, "distance")[0].id).toBe("b");
    expect(data[0].id).toBe("a");
  });
  it("считает годы по Алматы, включая годы без событий", () => {
    expect(
      yearlyCounts([{ time: Date.parse("2023-12-31T20:00:00Z") }], 2023, 2025),
    ).toEqual([
      { year: 2023, count: 0 },
      { year: 2024, count: 1 },
      { year: 2025, count: 0 },
    ]);
  });
});

describe("ссылки, валидация и CSV", () => {
  it("восстанавливает фильтры из ссылки", () => {
    const filters = defaultFilters();
    const restored = readFilters(filtersSearch(filters));
    expect(restored.city.name).toBe(filters.city.name);
    expect(restored.radius).toBe(filters.radius);
    expect(restored.startDate).toBe(filters.startDate);
  });
  it("не принимает сломанные параметры и невозможные даты", () => {
    expect(readFilters("?city=Bad&lat=nope").city.name).toBe("Алматы");
    expect(
      validateFilters({ ...defaultFilters(), startDate: "2024-13-01" }),
    ).not.toBe("");
    expect(
      validateFilters({ ...defaultFilters(), startDate: "2024-02-30" }),
    ).not.toBe("");
    expect(
      validateFilters({ ...defaultFilters(), startDate: "2099-01-01" }),
    ).not.toBe("");
  });
  it("экранирует CSV, сохраняет кириллицу и защищает от формул", () => {
    const csv = quakesCsv([
      {
        id: "x",
        place: '=SUM("1;2")',
        time: 0,
        mag: 4,
        depthKm: 10,
        distanceKm: 2,
        lat: 0,
        lon: 0,
      },
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"\'=SUM(""1;2"")"');
    expect(csv).toContain('"2.0"');
  });
});
