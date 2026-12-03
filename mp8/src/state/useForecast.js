import { useCallback, useEffect, useState } from 'react'
import { getForecast } from '../api/meteo.js'
import { buildForecastUrl } from '../lib/weekend.js'

/**
 * Прогноз для списка мест одним запросом. Адрес запроса — ключ: сменились места или даты —
 * старый запрос отменяется через AbortController, новый уходит (или берётся из кеша на 30 минут).
 */
export function useForecast(places, dates) {
  const url = buildForecastUrl(places, dates[0], dates[dates.length - 1])
  const [state, setState] = useState({ url: null, data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    getForecast(places, dates, { signal: controller.signal }).then(
      (r) => setState({ url, data: r.data, fromCache: r.fromCache, savedAt: r.savedAt, error: null }),
      (error) => {
        if (error?.name !== 'AbortError') setState({ url, data: null, error })
      },
    )
    return () => controller.abort()
    // places и dates целиком описываются адресом url
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, attempt])

  const retry = useCallback(() => {
    setState({ url: null, data: null, error: null })
    setAttempt((a) => a + 1)
  }, [])

  const current = state.url === url ? state : { url, data: null, error: null }
  return { ...current, loading: Boolean(url) && !current.data && !current.error, retry }
}
