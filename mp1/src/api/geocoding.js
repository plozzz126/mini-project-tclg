import { request } from "./client";
import { isCity } from "../lib/cities";

export async function searchCities(name, options = {}) {
  const { data } = await request(
    "https://geocoding-api.open-meteo.com/v1/search",
    {
      name: name.trim(),
      count: 30,
      language: "ru",
      format: "json",
    },
    {
      ...options,
      validate: (data) =>
        data &&
        typeof data === "object" &&
        (!data.results || Array.isArray(data.results)),
    },
  );
  return (data.results || []).filter(isCity);
}
