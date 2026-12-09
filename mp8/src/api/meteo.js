// Сеть: поиск мест, прогноз одним запросом на все места (кеш 30 минут), архив прошлого года.
import { buildForecastUrl, normalizeResponse, TIMEZONE } from '../lib/weekend.js'
import { lastYearISO } from '../lib/dates.js'

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
export const CACHE_TTL = 30 * 60 * 1000
const ARCHIVE_TTL = 30 * 24 * 60 * 60 * 1000 // прошлое не меняется — храним месяц
const PREFIX = 'weekend.cache:'

export class ApiError extends Error {
  constructor(message, status, reason = '') {
    super(message)
    this.status = status
    this.reason = reason
  }
}

/** Понятный текст для ответа 400. */
export function explain400(reason) {
  if (/out of allowed range/i.test(reason)) {
    return 'Прогноз есть только на 16 дней вперёд, а эти выходные дальше. Выберите выходные поближе.'
  }
  return `Open-Meteo не принял запрос${reason ? `: ${reason}` : ''}.`
}

async function request(url, signal) {
  let res
  try {
    res = await fetch(url, { signal })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError('Нет связи с Open-Meteo. Проверьте интернет и нажмите «Повторить».', 0)
  }
  if (res.status === 400) {
    let reason = ''
    try {
      reason = (await res.json()).reason ?? ''
    } catch {
      // тело не JSON — оставим причину пустой
    }
    throw new ApiError(explain400(reason), 400, reason)
  }
  if (!res.ok) throw new ApiError(`Open-Meteo ответил ошибкой ${res.status}. Попробуйте позже.`, res.status)
  return res.json()
}

// ---------- кеш в localStorage: { savedAt, data } ----------
function readCache(storage, key, ttl, now) {
  try {
    const raw = storage.getItem(PREFIX + key)
    if (!raw) return null
    const entry = JSON.parse(raw)
    if (!entry || typeof entry.savedAt !== 'number' || now - entry.savedAt >= ttl || now < entry.savedAt) return null
    return entry
  } catch {
    return null
  }
}

function writeCache(storage, key, data, now) {
  try {
    // старые записи прогноза удаляем, чтобы localStorage не рос бесконечно
    for (let i = storage.length - 1; i >= 0; i--) {
      const k = storage.key(i)
      if (!k?.startsWith(PREFIX + 'forecast:')) continue
      try {
        if (now - JSON.parse(storage.getItem(k)).savedAt >= CACHE_TTL) storage.removeItem(k)
      } catch {
        storage.removeItem(k)
      }
    }
    storage.setItem(PREFIX + key, JSON.stringify({ savedAt: now, data }))
  } catch {
    // переполнение или приватный режим — работаем без кеша
  }
}

const defaultStorage = () => (typeof localStorage === 'undefined' ? null : localStorage)

/** Поиск мест. По умолчанию только Казахстан, как в ТЗ. */
export async function searchPlaces(name, { world = false, signal } = {}) {
  const url = `${GEO_URL}?name=${encodeURIComponent(name.trim())}&count=10&language=ru${world ? '' : '&countryCode=KZ'}`
  const json = await request(url, signal)
  // если ничего не найдено, поля results в ответе нет совсем
  return (json.results ?? []).map((r) => ({
    name: r.name,
    region: r.admin1 ?? '',
    district: r.admin2 ?? '',
    country: r.country ?? '',
    lat: r.latitude,
    lon: r.longitude,
    elevation: r.elevation ?? null,
    population: r.population ?? null,
  }))
}

/**
 * Прогноз для всех мест ОДНИМ запросом. dates — дни, которые нужны (берутся первая и последняя).
 * Ключ кеша — сам адрес запроса, то есть набор мест и даты. Ответ живёт 30 минут.
 * Возвращает { data: [location, …] в порядке мест, fromCache, savedAt }.
 */
export async function getForecast(places, dates, { signal, now = Date.now(), storage = defaultStorage() } = {}) {
  const url = buildForecastUrl(places, dates[0], dates[dates.length - 1])
  if (!url) return { data: [], fromCache: false, savedAt: null }
  const key = 'forecast:' + url
  const cached = storage && readCache(storage, key, CACHE_TTL, now)
  if (cached) return { data: normalizeResponse(cached.data), fromCache: true, savedAt: cached.savedAt }
  const json = await request(url, signal)
  if (storage) writeCache(storage, key, json, now)
  return { data: normalizeResponse(json), fromCache: false, savedAt: now }
}

/** Те же даты год назад (Historical API). В архиве нет вероятности осадков — берём их сумму в мм. */
export function buildArchiveUrl(place, dates) {
  const start = lastYearISO(dates[0])
  const end = lastYearISO(dates[dates.length - 1])
  return (
    `${ARCHIVE_URL}?latitude=${place.lat}&longitude=${place.lon}` +
    `&daily=temperature_2m_max,precipitation_sum,sunshine_duration,wind_speed_10m_max` +
    `&timezone=${TIMEZONE}&start_date=${start}&end_date=${end}`
  )
}

export async function getLastYear(place, dates, { signal, now = Date.now(), storage = defaultStorage() } = {}) {
  const url = buildArchiveUrl(place, dates)
  const key = 'archive:' + url
  const cached = storage && readCache(storage, key, ARCHIVE_TTL, now)
  if (cached) return cached.data
  const json = await request(url, signal)
  if (storage) writeCache(storage, key, json, now)
  return json
}
