import { useEffect, useRef, useState } from "react";
import { getWeather } from "../api/weather";
import { getAirQuality } from "../api/airQuality";
import { cityKey } from "../lib/cities";

const initial = { status: "idle", data: null, error: null };

export function useCityData(city, refreshToken = 0, active = true) {
  const [state, setState] = useState({
    key: "",
    weather: initial,
    air: initial,
  });
  const lastRefresh = useRef(refreshToken);
  const key = cityKey(city);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const loading = { status: "loading", data: null, error: null };
    setState({ key, weather: loading, air: loading });
    const options = {
      signal: controller.signal,
      fresh: lastRefresh.current !== refreshToken,
    };
    lastRefresh.current = refreshToken;
    for (const [name, load] of [
      ["weather", getWeather],
      ["air", getAirQuality],
    ]) {
      load(city, options)
        .then((result) => {
          if (!controller.signal.aborted)
            setState((previous) => ({
              ...previous,
              [name]: { ...result, status: "success", error: null },
            }));
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setState((previous) => ({
              ...previous,
              [name]: { status: "error", data: null, error: error.message },
            }));
        });
    }
    return () => controller.abort();
    // Coordinates define the request identity; labels don't affect the API.
  }, [key, refreshToken, active]);
  if (state.key !== key)
    return {
      weather: { ...initial, status: "loading" },
      air: { ...initial, status: "loading" },
    };
  return state;
}
