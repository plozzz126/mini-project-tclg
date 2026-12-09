import { describe, expect, it, vi } from "vitest";
import {
  CACHE_TTL,
  readCache,
  readStored,
  writeCache,
  writeStored,
} from "./storage";

describe("Кеш на 15 минут", () => {
  it("возвращает свежие данные", () => {
    writeCache("weather", { value: 8 }, 1000);
    expect(readCache("weather", 1000 + CACHE_TTL - 1).data).toEqual({
      value: 8,
    });
  });
  it("истекает ровно через 15 минут и не принимает время из будущего", () => {
    writeCache("weather", {}, 1000);
    expect(readCache("weather", 1000 + CACHE_TTL)).toBeNull();
    expect(readCache("weather", 999)).toBeNull();
  });
  it("переживает повреждённый JSON", () => {
    localStorage.setItem("chem-dyshim:v1:favorites", "broken");
    expect(readStored("favorites", [])).toEqual([]);
  });
  it("не падает при запрете localStorage", () => {
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Quota exceeded");
      });
    expect(() => writeStored("favorites", [])).not.toThrow();
    spy.mockRestore();
  });
});
