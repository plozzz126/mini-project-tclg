import { afterEach, describe, expect, it, vi } from "vitest";
import {
  countQuakes,
  getQuakes,
  loadInitialQuakes,
  searchCity,
} from "./index.js";

const filters = {
  city: { name: "Алматы", lat: 43.25, lon: 76.92 },
  radius: 500,
  minMagnitude: 5,
  startDate: "2024-01-01",
  endDate: "2024-01-31",
};
const response = (body, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), { status });
afterEach(() => vi.unstubAllGlobals());

describe("API и последовательность запросов", () => {
  it("204 означает пустой список без попытки читать JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(null, 204)));
    expect(await countQuakes(filters)).toBe(0);
    expect(await getQuakes(filters)).toEqual({ quakes: [], received: 0 });
  });
  it("не загружает события, когда count больше 2000", async () => {
    const fetch = vi.fn().mockResolvedValue(response({ count: 2001 }));
    vi.stubGlobal("fetch", fetch);
    await expect(loadInitialQuakes(filters)).rejects.toThrow(
      "Уменьшите радиус",
    );
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toContain("/count?");
  });
  it("не выполняет query при нулевом count", async () => {
    const fetch = vi.fn().mockResolvedValue(response({ count: 0 }));
    vi.stubGlobal("fetch", fetch);
    expect((await loadInitialQuakes(filters)).quakes).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("сначала count, затем query с одинаковыми фильтрами и offset=1", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response({ count: 1 }))
      .mockResolvedValueOnce(
        response({
          features: [
            {
              id: "x",
              properties: { mag: 5, time: 1705946940000 },
              geometry: { coordinates: [78.65, 41.26, 13] },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetch);
    const result = await loadInitialQuakes(filters);
    expect(result.total).toBe(1);
    expect(result.quakes[0].distanceKm).toBeGreaterThan(0);
    const count = new URL(fetch.mock.calls[0][0]);
    const query = new URL(fetch.mock.calls[1][0]);
    expect(count.pathname).toContain("/count");
    expect(query.pathname).toContain("/query");
    expect(query.searchParams.get("offset")).toBe("1");
    for (const [key, value] of count.searchParams)
      expect(query.searchParams.get(key)).toBe(value);
  });
  it("использует переданный offset и сигнал отмены", async () => {
    const fetch = vi.fn().mockResolvedValue(response({ features: [] }));
    vi.stubGlobal("fetch", fetch);
    const controller = new AbortController();
    await getQuakes(filters, { offset: 101, signal: controller.signal });
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get("offset")).toBe(
      "101",
    );
    expect(fetch.mock.calls[0][1].signal).toBe(controller.signal);
  });
  it("после отмены count не начинает query", async () => {
    const controller = new AbortController();
    const fetch = vi.fn().mockImplementation(async () => {
      controller.abort();
      return response({ count: 1 });
    });
    vi.stubGlobal("fetch", fetch);
    await expect(
      loadInitialQuakes(filters, controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("сообщает об ошибке HTTP и неправильном ответе", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({}, 500)));
    await expect(countQuakes(filters)).rejects.toThrow("500");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({ count: -1 })));
    await expect(countQuakes(filters)).rejects.toThrow("некорректное число");
  });
  it("кодирует кириллический город и нормализует результаты", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        response({
          results: [
            {
              id: 1,
              name: "Алматы",
              latitude: 43.25,
              longitude: 76.92,
              country: "Казахстан",
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetch);
    expect((await searchCity("Алматы"))[0]).toMatchObject({
      name: "Алматы",
      lat: 43.25,
      lon: 76.92,
    });
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get("name")).toBe(
      "Алматы",
    );
  });
});
