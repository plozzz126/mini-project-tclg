import { haversineKm, normalizeQuake } from "../lib/quakes.js";
import { validateFilters } from "../lib/filters.js";

export const PAGE_SIZE = 100;
export const MAX_EVENTS = 2000;
const USGS = "https://earthquake.usgs.gov/fdsnws/event/1";

async function requestJson(url, signal) {
  const response = await fetch(url, { signal });
  if (response.status === 204) return null;
  if (!response.ok)
    throw new Error(
      `Сервис вернул ошибку ${response.status}. Попробуйте ещё раз или измените фильтры.`,
    );
  return response.json();
}

export async function searchCity(name, signal) {
  if (name.trim().length < 2) return [];
  const params = new URLSearchParams({
    name: name.trim(),
    count: "5",
    language: "ru",
    format: "json",
  });
  const data = await requestJson(
    `https://geocoding-api.open-meteo.com/v1/search?${params}`,
    signal,
  );
  return (data?.results ?? []).map((city) => ({
    id: city.id,
    name: city.name,
    lat: city.latitude,
    lon: city.longitude,
    region: [city.admin1, city.country].filter(Boolean).join(", "),
  }));
}

export function quakeParams(filters) {
  return new URLSearchParams({
    format: "geojson",
    latitude: filters.city.lat,
    longitude: filters.city.lon,
    maxradiuskm: filters.radius,
    minmagnitude: filters.minMagnitude,
    starttime: `${filters.startDate}T00:00:00Z`,
    endtime: filters.endTime ?? `${filters.endDate}T23:59:59.999Z`,
    eventtype: "earthquake",
    nodata: "204",
  });
}

export async function countQuakes(filters, signal) {
  const data = await requestJson(
    `${USGS}/count?${quakeParams(filters)}`,
    signal,
  );
  if (data === null) return 0;
  if (!Number.isInteger(data.count) || data.count < 0)
    throw new Error("Сервис вернул некорректное число событий.");
  return data.count;
}

export async function getQuakes(filters, { signal, offset = 1 } = {}) {
  const params = quakeParams(filters);
  params.set("orderby", "time");
  params.set("limit", PAGE_SIZE);
  params.set("offset", offset); // USGS starts counting at 1, not 0.
  const data = await requestJson(`${USGS}/query?${params}`, signal);
  if (data !== null && !Array.isArray(data.features))
    throw new Error("Сервис вернул некорректный список событий.");
  const features = data?.features ?? [];
  const quakes = features
    .map(normalizeQuake)
    .filter(Boolean)
    .map((q) => ({ ...q, distanceKm: haversineKm(filters.city, q) }));
  return { quakes, received: features.length };
}

export async function loadInitialQuakes(filters, signal) {
  const error = validateFilters(filters);
  if (error) throw new Error(error);
  const snapshot = {
    ...filters,
    endTime: new Date(
      Math.min(Date.parse(`${filters.endDate}T23:59:59.999Z`), Date.now()),
    ).toISOString(),
  };
  const total = await countQuakes(snapshot, signal);
  signal?.throwIfAborted();
  if (total > MAX_EVENTS)
    throw new Error(
      `Найдено ${total.toLocaleString("ru-RU")} событий — больше ${MAX_EVENTS}. Уменьшите радиус или период, либо увеличьте магнитуду.`,
    );
  const page = total
    ? await getQuakes(snapshot, { signal })
    : { quakes: [], received: 0 };
  signal?.throwIfAborted();
  return { ...page, total, filters: snapshot };
}
