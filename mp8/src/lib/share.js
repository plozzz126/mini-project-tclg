// Ссылка на подборку мест (средний уровень): ?places=…&home=…&profile=…
import { MAX_PLACES, PROFILES } from './weekend.js'
import { validateProfile } from './profile.js'

const SEP = '~' // название~широта~долгота
const LIST = '|' // между местами

const clean = (name) => String(name ?? '').replace(/[~|]/g, ' ').trim().slice(0, 60) || 'Место'
const round = (n) => Math.round(n * 1e4) / 1e4

function encodePlace(p) {
  return [clean(p.name), round(p.lat), round(p.lon)].join(SEP)
}

function decodePlace(text) {
  const [name, lat, lon] = String(text).split(SEP)
  const place = { name: clean(name), lat: Number(lat), lon: Number(lon) }
  const ok = Number.isFinite(place.lat) && Number.isFinite(place.lon) && Math.abs(place.lat) <= 90 && Math.abs(place.lon) <= 180
  return ok ? place : null
}

function encodeProfile(profile) {
  if (typeof profile === 'string') return profile
  const { min, max, weights: w } = profile
  return ['custom', min, max, w.temp, w.rain, w.sun, w.wind].join('_')
}

function decodeProfile(text) {
  if (!text) return null
  if (PROFILES[text]) return text
  const parts = text.split('_')
  if (parts[0] !== 'custom' || parts.length !== 7) return null
  const [min, max, temp, rain, sun, wind] = parts.slice(1).map(Number)
  const custom = { min, max, weights: { temp, rain, sun, wind } }
  return validateProfile(custom).ok ? custom : null
}

/** Строка запроса для ссылки. */
export function encodeSelection({ home, places, profile }) {
  const params = new URLSearchParams()
  params.set('places', places.map(encodePlace).join(LIST))
  if (home) params.set('home', encodePlace(home))
  if (profile) params.set('profile', encodeProfile(profile))
  return params.toString()
}

/** Разбор ссылки. Нет мест или мусор — null. Больше 10 мест — первые 10. */
export function decodeSelection(search) {
  const params = new URLSearchParams(search)
  const raw = params.get('places')
  if (!raw) return null
  const places = raw.split(LIST).map(decodePlace).filter(Boolean).slice(0, MAX_PLACES)
  if (places.length === 0) return null
  return {
    places,
    home: params.get('home') ? decodePlace(params.get('home')) : null,
    profile: decodeProfile(params.get('profile')),
  }
}
