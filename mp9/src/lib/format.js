/** Число с единицей: «—», если значения нет (null). */
export function fmt(value, unit, digits = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(digits)}${unit}` : '—'
}

/** Русское склонение: plural(3, ['атом', 'атома', 'атомов']) → «3 атома». */
export function plural(n, [one, few, many]) {
  const a = Math.abs(n) % 100
  const b = a % 10
  const word = a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many
  return `${n} ${word}`
}

/** Число с разделителями для длинных значений. */
export function fmtNum(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('ru-RU') : '—'
}