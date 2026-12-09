/** Показатель: «—», если значения нет (null в ответе). */
export function fmt(value, unit, digits = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(digits)}${unit}` : '—'
}

/** Русское склонение: plural(3, ['место', 'места', 'мест']) → «3 места». */
export function plural(n, [one, few, many]) {
  const a = Math.abs(n) % 100
  const b = a % 10
  const word = a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
  return `${n} ${word}`
}

export const PLACES_WORDS = ['место', 'места', 'мест']

export function formatKm(km) {
  return typeof km === 'number' ? `${km.toLocaleString('ru-RU')} км` : '—'
}

export function formatClock(ms) {
  return new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}
