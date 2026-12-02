/** Русское склонение: plural(3, ['граница', 'границы', 'границ']) → «3 границы». */
export function plural(n, [one, few, many]) {
  const a = Math.abs(n) % 100
  const b = a % 10
  const word = a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
  return `${n} ${word}`
}

export const BORDERS = ['граница', 'границы', 'границ']
export const BORDERS_GEN = ['границы', 'границ', 'границ'] // «не больше 1 границы, 2 границ»
export const MOVES = ['ход', 'хода', 'ходов']
export const COUNTRIES = ['страна', 'страны', 'стран']
export const HINTS = ['подсказка', 'подсказки', 'подсказок']

export function formatArea(km2) {
  return Number.isFinite(km2) ? `${Math.round(km2).toLocaleString('ru-RU')} км²` : '—'
}

export function formatDate(ms) {
  return new Date(ms).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
