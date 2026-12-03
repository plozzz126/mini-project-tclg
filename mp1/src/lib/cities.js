export const CITIES = [
  {
    id: "almaty",
    name: "Алматы",
    country: "Казахстан",
    country_code: "KZ",
    admin1: "Алматы",
    latitude: 43.252,
    longitude: 76.916,
    timezone: "Asia/Almaty",
  },
  {
    id: "astana",
    name: "Астана",
    country: "Казахстан",
    country_code: "KZ",
    admin1: "Астана",
    latitude: 51.18,
    longitude: 71.446,
    timezone: "Asia/Almaty",
  },
  {
    id: "shymkent",
    name: "Шымкент",
    country: "Казахстан",
    country_code: "KZ",
    admin1: "Шымкент",
    latitude: 42.3,
    longitude: 69.6,
    timezone: "Asia/Almaty",
  },
  {
    id: "karaganda",
    name: "Караганда",
    country: "Казахстан",
    country_code: "KZ",
    admin1: "Карагандинская область",
    latitude: 49.802,
    longitude: 73.103,
    timezone: "Asia/Almaty",
  },
  {
    id: "aktobe",
    name: "Актобе",
    country: "Казахстан",
    country_code: "KZ",
    admin1: "Актюбинская область",
    latitude: 50.28,
    longitude: 57.207,
    timezone: "Asia/Aqtobe",
  },
  {
    id: "oskemen",
    name: "Усть-Каменогорск",
    country: "Казахстан",
    country_code: "KZ",
    admin1: "Восточно-Казахстанская область",
    latitude: 49.971,
    longitude: 82.606,
    timezone: "Asia/Almaty",
  },
  {
    id: 2988507,
    name: "Париж",
    country: "Франция",
    country_code: "FR",
    admin1: "Иль-де-Франс",
    latitude: 48.85341,
    longitude: 2.3488,
    timezone: "Europe/Paris",
  },
  {
    id: 1850147,
    name: "Токио",
    country: "Япония",
    country_code: "JP",
    admin1: "Токио",
    latitude: 35.6895,
    longitude: 139.69171,
    timezone: "Asia/Tokyo",
  },
  {
    id: 5128581,
    name: "Нью-Йорк",
    country: "США",
    country_code: "US",
    admin1: "Нью-Йорк",
    latitude: 40.71427,
    longitude: -74.00597,
    timezone: "America/New_York",
  },
  {
    id: 2147714,
    name: "Сидней",
    country: "Австралия",
    country_code: "AU",
    admin1: "Новый Южный Уэльс",
    latitude: -33.86785,
    longitude: 151.20732,
    timezone: "Australia/Sydney",
  },
];

// Это быстрые примеры; поиск через API не ограничен этим списком.
export const QUICK_CITIES = [CITIES[0], CITIES[6], CITIES[7], CITIES[8]];

const countryNames = new Intl.DisplayNames("ru", { type: "region" });

function knownCity(city) {
  return CITIES.find((candidate) => cityKey(candidate) === cityKey(city));
}

export function countryCode(city) {
  // Старые избранные города могли сохраниться без страны.
  return city.country_code || knownCity(city)?.country_code || "";
}

export function countryName(city) {
  if (city.country) return city.country;
  const code = countryCode(city);
  return /^[A-Z]{2}$/.test(code) ? countryNames.of(code) : "";
}

export function cityLocation(city) {
  return (
    [...new Set([city.admin1, countryName(city)].filter(Boolean))].join(
      " · ",
    ) || "Текущие координаты"
  );
}

export function cityKey(city) {
  return `${city.latitude.toFixed(4)},${city.longitude.toFixed(4)}`;
}

export function isCity(city) {
  return Boolean(
    city &&
    typeof city.name === "string" &&
    city.name.trim().length &&
    Number.isFinite(city.latitude) &&
    Math.abs(city.latitude) <= 90 &&
    Number.isFinite(city.longitude) &&
    Math.abs(city.longitude) <= 180,
  );
}
