// Чтение сохранённого состояния: JSON.parse в try/catch и проверка формата.
import { initialPlaces, MAX_PLACES, placeKey, PROFILES } from './weekend.js'
import { DEFAULT_CUSTOM, validateProfile } from './profile.js'
import { DEFAULT_PROFILE } from '../config.js'

const isPlace = (p) => p !== null && typeof p === 'object' && Number.isFinite(p.lat) && Number.isFinite(p.lon) && typeof p.name === 'string'

/** Места из localStorage; мусор → initialPlaces, лишние и повторы отбрасываются. */
export function restorePlaces(value) {
  if (!value || typeof value !== 'object' || !isPlace(value.home) || !Array.isArray(value.places)) return initialPlaces
  const seen = new Set()
  const places = []
  for (const p of value.places) {
    if (!isPlace(p) || seen.has(placeKey(p)) || places.length >= MAX_PLACES) continue
    seen.add(placeKey(p))
    places.push(p)
  }
  return { home: value.home, places }
}

export const initialSettings = Object.freeze({ profile: DEFAULT_PROFILE, custom: DEFAULT_CUSTOM })

/** Настройки: выбранный профиль и свой профиль. */
export function restoreSettings(value) {
  if (!value || typeof value !== 'object') return initialSettings
  const custom = validateProfile(value.custom).ok ? value.custom : DEFAULT_CUSTOM
  const profile = PROFILES[value.profile] || value.profile === 'custom' ? value.profile : DEFAULT_PROFILE
  return { profile, custom }
}

export function readJSON(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // приватный режим или переполнение — работаем без сохранения
  }
}
