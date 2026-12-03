import { expect, it } from "vitest";
import { localTime, number, temperature, weatherDescription } from "./format";

it("форматирует пропуски без ложного нуля", () => {
  expect(number(null)).toBe("—");
  expect(temperature(undefined)).toBe("—");
  expect(temperature(0)).toBe("0°");
  expect(temperature(-6.6)).toBe("-7°");
});

it("показывает время города независимо от часового пояса устройства", () => {
  expect(localTime(Date.UTC(2026, 9, 21, 23) / 1000, "Asia/Almaty")).toBe(
    "04:00",
  );
});

it("обрабатывает известные и неизвестные коды погоды", () => {
  expect(weatherDescription(0)).toBe("Ясно");
  expect(weatherDescription(95)).toBe("Гроза");
  expect(weatherDescription(null)).toBe("Нет описания");
});
