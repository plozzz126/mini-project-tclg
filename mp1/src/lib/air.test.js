import { describe, expect, it } from "vitest";
import {
  airLevel,
  bestVentilationHours,
  getAdvice,
  nextHours,
  pollutantLevel,
} from "./air";

describe("Уровни загрязнения", () => {
  it.each([
    [0, 0],
    [5, 0],
    [5.1, 1],
    [15, 1],
    [15.1, 2],
    [50, 2],
    [50.1, 3],
    [90, 3],
    [90.1, 4],
    [140, 4],
    [140.1, 5],
  ])("PM2.5 %s → уровень %s", (value, expected) => {
    expect(pollutantLevel(value)).toBe(expected);
  });
  it("учитывает отдельные границы PM10", () => {
    expect(pollutantLevel(45, "pm10")).toBe(1);
    expect(pollutantLevel(45.1, "pm10")).toBe(2);
    expect(pollutantLevel(270.1, "pm10")).toBe(5);
  });
  it.each([null, undefined, NaN, Infinity, -1, "10"])(
    "не считает %s чистым воздухом",
    (value) => {
      expect(pollutantLevel(value)).toBeNull();
      expect(airLevel(2, value)).toBeNull();
    },
  );
  it("выбирает худший из двух показателей", () => {
    expect(airLevel(4, 130)).toBe(3);
    expect(airLevel(150, 10)).toBe(5);
    expect(airLevel(0, 0)).toBe(0);
  });
  it("не даёт положительную рекомендацию без данных", () => {
    expect(getAdvice(null).title).toBe("Недостаточно данных");
    expect(getAdvice(4).walk).toContain("перенесите");
    expect(getAdvice(0).walk).toContain("прогулку");
  });
});

describe("Почасовой прогноз и проветривание", () => {
  const now = Date.UTC(2026, 9, 21, 20, 30);
  const hour = Math.floor(now / 3_600_000) * 3600;
  const makeHour = (offset, pm25, pm10 = 20) => ({
    time: hour + offset * 3600,
    pm25,
    pm10,
  });

  it("возвращает 24 часа через полночь, исключает прошлые часы и лишний день", () => {
    const times = Array.from({ length: 50 }, (_, i) => hour + (i - 2) * 3600);
    const result = nextHours(
      { time: times, pm2_5: times.map(() => 8), pm10: times.map(() => 20) },
      now,
    );
    expect(result).toHaveLength(24);
    expect(result[0].time).toBe(hour);
    expect(result.at(-1).time).toBe(hour + 23 * 3600);
  });
  it("не включает прошедшую часть текущего часа в лучшие часы", () => {
    expect(bestVentilationHours([makeHour(0, 1), makeHour(1, 8)], now)).toEqual(
      [{ ...makeHour(1, 8), suitable: true }],
    );
  });
  it("учитывает PM10: низкий PM2.5 не делает час подходящим", () => {
    const result = bestVentilationHours(
      [makeHour(1, 1, 180), makeHour(2, 12, 30)],
      now,
      1,
    );
    expect(result[0]).toMatchObject({ time: hour + 7200, suitable: true });
  });
  it("отбрасывает пропуски и возвращает минимумы в хронологическом порядке", () => {
    const input = [
      makeHour(1, 10),
      makeHour(2, null),
      makeHour(3, 3),
      makeHour(4, 2),
      makeHour(5, 8),
    ];
    const original = structuredClone(input);
    expect(bestVentilationHours(input, now).map((h) => h.time)).toEqual([
      hour + 3 * 3600,
      hour + 4 * 3600,
      hour + 5 * 3600,
    ]);
    expect(input).toEqual(original);
  });
  it("помечает загрязнённые минимумы как неподходящие", () => {
    expect(bestVentilationHours([makeHour(1, 80, 150)], now)[0].suitable).toBe(
      false,
    );
  });
  it("обрабатывает отсутствие прогноза", () => {
    expect(nextHours(null, now)).toEqual([]);
    expect(bestVentilationHours([], now)).toEqual([]);
  });
});
