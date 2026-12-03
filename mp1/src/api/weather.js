import { request } from "./client";

export function getWeather(city, options = {}) {
  return request(
    "https://api.open-meteo.com/v1/forecast",
    {
      latitude: city.latitude,
      longitude: city.longitude,
      current:
        "temperature_2m,apparent_temperature,wind_speed_10m,weather_code,relative_humidity_2m,is_day",
      timezone: "auto",
      timeformat: "unixtime",
      wind_speed_unit: "ms",
    },
    { ...options, validate: (data) => Number.isFinite(data?.current?.time) },
  );
}
