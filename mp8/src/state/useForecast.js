import { getForecast } from '../api/meteo.js'
import { buildForecastUrl } from '../lib/weekend.js'
import { useRequest } from './useRequest.js'

/**
 * Прогноз для списка мест одним запросом. Ключ — адрес запроса: сменились места или даты —
 * старый запрос отменяется, новый уходит (или берётся из кеша на 30 минут).
 */
export function useForecast(places, dates) {
  const url = buildForecastUrl(places, dates[0], dates[dates.length - 1])
  const r = useRequest(url, (signal) => getForecast(places, dates, { signal }))
  return { ...r, data: r.data?.data ?? null, fromCache: r.data?.fromCache, savedAt: r.data?.savedAt }
}
