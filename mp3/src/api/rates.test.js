import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { getRates, resetRatesMemory } from "./rates";
const data = { date: "2026-10-01", kzt: { usd: 0.002, try: 0.08 } };
const response = (value = data) => ({ ok: true, json: async () => value });
let saved;
beforeEach(() => {
  saved = {};
  vi.stubGlobal("localStorage", {
    getItem: (key) => saved[key] || null,
    setItem: (key, value) => {
      saved[key] = value;
    },
  });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response()));
  resetRatesMemory();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe("API и кеш", () => {
  it("делает один запрос для повторных и параллельных расходов за дату", async () => {
    await Promise.all([getRates("2026-10-01"), getRates("2026-10-01")]);
    await getRates("2026-10-01");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("использует постоянный кеш после перезагрузки", async () => {
    await getRates("2026-10-01");
    resetRatesMemory();
    await getRates("2026-10-01");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("переходит на резервный адрес при 404", async () => {
    fetch.mockResolvedValueOnce({ ok: false, status: 404 });
    expect(await getRates("2026-10-01")).toEqual(data);
    expect(fetch.mock.calls[1][0]).toContain(
      "2026-10-01.currency-api.pages.dev",
    );
  });
  it("переходит на резерв при ошибке сети", async () => {
    fetch.mockRejectedValueOnce(new Error("offline"));
    await getRates("2026-10-01");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("сообщает об ошибке обоих серверов и позволяет повторить", async () => {
    fetch.mockRejectedValue(new Error("offline"));
    await expect(getRates("2026-10-01")).rejects.toThrow("обоих серверах");
    fetch.mockResolvedValue(response());
    await expect(getRates("2026-10-01")).resolves.toEqual(data);
  });
  it("обновляет latest спустя час", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-01T12:00:00Z"));
    await getRates();
    await getRates();
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3600001);
    await getRates();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("не подставляет курс за другую дату", async () => {
    fetch.mockResolvedValue(response({ ...data, date: "2026-09-30" }));
    await expect(getRates("2026-10-01")).rejects.toThrow();
  });
  it("отклоняет несуществующую дату", async () => {
    await expect(getRates("2026-02-30")).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
});
