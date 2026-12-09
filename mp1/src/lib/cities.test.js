import { expect, it } from "vitest";
import { CITIES, cityLocation, countryCode, countryName } from "./cities";

it("восстанавливает страну старого избранного, сохранённого без новых полей", () => {
  const { country, country_code, ...oldAlmaty } = CITIES[0];
  expect(countryName(oldAlmaty)).toBe("Казахстан");
  expect(countryCode(oldAlmaty)).toBe("KZ");
});

it("различает одинаковые имена городов по региону и стране", () => {
  const paris = {
    name: "Париж",
    admin1: "Техас",
    country_code: "US",
    latitude: 33.66,
    longitude: -95.56,
  };
  expect(cityLocation(paris)).toBe("Техас · Соединенные Штаты");
});

it("не приписывает Казахстан точке геолокации без страны", () => {
  const location = {
    name: "Моё местоположение",
    latitude: -20,
    longitude: -40,
  };
  expect(countryName(location)).toBe("");
  expect(cityLocation(location)).toBe("Текущие координаты");
});
