import { afterEach, describe, expect, it, vi } from "vitest";
import { request } from "./client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("HTTP-клиент", () => {
  it("использует кеш и позволяет принудительное обновление", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ value: 8 }) });
    vi.stubGlobal("fetch", fetch);
    await request("https://example.com/api", { city: "Алматы" });
    expect(
      (await request("https://example.com/api", { city: "Алматы" })).fromCache,
    ).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
    await request(
      "https://example.com/api",
      { city: "Алматы" },
      { fresh: true },
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("проверяет HTTP-статус и не кеширует ошибку", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    vi.stubGlobal("fetch", fetch);
    await expect(request("https://example.com/api", {})).rejects.toThrow(
      "Слишком много",
    );
    await expect(request("https://example.com/api", {})).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("отклоняет неверную структуру ответа", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }),
    );
    await expect(
      request(
        "https://example.com/api",
        {},
        { validate: (data) => Boolean(data.current) },
      ),
    ).rejects.toThrow("неполные данные");
  });
  it("переводит сетевую ошибку в понятное сообщение", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );
    await expect(request("https://example.com/api", {})).rejects.toThrow(
      "Проверьте интернет",
    );
  });
  it("прерывает зависший запрос через 15 секунд", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        (url, { signal }) =>
          new Promise((resolve, reject) => {
            signal.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    const pending = expect(
      request("https://example.com/api", {}),
    ).rejects.toThrow("15 секунд");
    await vi.advanceTimersByTimeAsync(15_000);
    await pending;
  });
});
