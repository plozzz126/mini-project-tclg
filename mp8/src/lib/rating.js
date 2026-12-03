// Строки рейтинга из одного ответа API. Смена профиля пересчитывает их без нового запроса.
import { compareResults, haversineKm, placeKey, toDays, verdict, weekendScore } from './weekend.js'

/**
 * places[i] ↔ data[i] (ответ приходит в том же порядке, что и координаты в запросе).
 * Возвращает строки { key, place, name, days, score, km, verdict } в порядке rankPlaces.
 */
export function buildRating({ places, home, data, weekend, profile }) {
  const rows = places.map((place, i) => {
    const days = toDays(data?.[i], weekend)
    const score = weekendScore(days, profile)
    const km = home ? haversineKm(home, place) : null
    return { key: placeKey(place), place, name: place.name, days, score, km, verdict: verdict(score, km) }
  })
  return rows.sort(compareResults)
}

/** Все дни ответа для одного места — для графика температуры. */
export function allDays(location) {
  return toDays(location, location?.daily?.time ?? [])
}
