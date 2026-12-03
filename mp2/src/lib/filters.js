export const CITIES = [
  { name: "Алматы", lat: 43.25, lon: 76.92, region: "Казахстан" },
  { name: "Астана", lat: 51.1694, lon: 71.4491, region: "Казахстан" },
  { name: "Шымкент", lat: 42.3, lon: 69.6, region: "Казахстан" },
  { name: "Тараз", lat: 42.9, lon: 71.3667, region: "Казахстан" },
];

export function today() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Almaty",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function validDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function validateFilters(filters) {
  if (
    !filters.city ||
    !Number.isFinite(filters.city.lat) ||
    !Number.isFinite(filters.city.lon) ||
    Math.abs(filters.city.lat) > 90 ||
    Math.abs(filters.city.lon) > 180
  )
    return "Выберите город из результатов поиска.";
  if (
    !Number.isFinite(Number(filters.radius)) ||
    filters.radius < 10 ||
    filters.radius > 2000
  )
    return "Радиус должен быть от 10 до 2000 км.";
  if (
    !Number.isFinite(Number(filters.minMagnitude)) ||
    filters.minMagnitude < 0 ||
    filters.minMagnitude > 9
  )
    return "Магнитуда должна быть от 0 до 9.";
  if (!validDate(filters.startDate) || !validDate(filters.endDate))
    return "Укажите корректные даты.";
  if (filters.startDate > filters.endDate)
    return "Начало периода должно быть раньше его окончания.";
  if (filters.endDate > today())
    return "Окончание периода не может быть в будущем.";
  if (filters.startDate < "1900-01-01")
    return "Выберите период начиная с 1900 года.";
  return "";
}

export function defaultFilters() {
  const endDate = today();
  const start = new Date(`${endDate}T00:00:00Z`);
  start.setUTCFullYear(start.getUTCFullYear() - 1);
  return {
    city: CITIES[0],
    radius: 300,
    minMagnitude: 4,
    startDate: start.toISOString().slice(0, 10),
    endDate,
  };
}

export function readFilters(search) {
  const defaults = defaultFilters();
  const p = new URLSearchParams(search);
  if (!p.has("city")) return defaults;
  const filters = {
    city: {
      name: (p.get("city") || "Город").slice(0, 100),
      lat: Number(p.get("lat") ?? NaN),
      lon: Number(p.get("lon") ?? NaN),
      region: "Из ссылки",
    },
    radius: Number(p.get("radius") ?? NaN),
    minMagnitude: Number(p.get("mag") ?? NaN),
    startDate: p.get("from"),
    endDate: p.get("to"),
  };
  return validateFilters(filters) ? defaults : filters;
}

export function filtersSearch(filters) {
  return new URLSearchParams({
    city: filters.city.name,
    lat: filters.city.lat,
    lon: filters.city.lon,
    radius: filters.radius,
    mag: filters.minMagnitude,
    from: filters.startDate,
    to: filters.endDate,
  }).toString();
}
