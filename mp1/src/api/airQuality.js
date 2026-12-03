import { request } from "./client";

export function getAirQuality(city, options = {}) {
  return request(
    "https://air-quality-api.open-meteo.com/v1/air-quality",
    {
      latitude: city.latitude,
      longitude: city.longitude,
      current: "pm2_5,pm10",
      hourly: "pm2_5,pm10",
      forecast_days: 2,
      timezone: "auto",
      timeformat: "unixtime",
    },
    { ...options, validate: (data) => Number.isFinite(data?.current?.time) },
  );
}
