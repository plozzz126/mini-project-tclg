import { parseFormula } from './chem.js'

const MAX_COEFF = 10

/** Сторона уравнения «A + B + …» → массив counts; ошибка разбора → null. */
function parseSide(side) {
  if (typeof side !== 'string') return null
  const terms = side.split('+').map((t) => t.trim()).filter(Boolean)
  if (terms.length === 0) return null
  const counts = []
  for (const t of terms) {
    const c = parseFormula(t)
    if (!c) return null
    counts.push(c)
  }
  return counts
}

/**
 * Уравнивание реакции: коэффициенты целые от 1 до 10, полный перебор с ранним выходом.
 * 'H2 + O2' и 'H2O' → { left: [2, 1], right: [2] }; не уравнено или ошибка → null.
 */
export function balanceReaction(left, right) {
  const L = parseSide(left)
  const R = parseSide(right)
  if (!L || !R) return null

  const nL = L.length
  const nR = R.length
  const total = nL + nR
  const coeffs = new Array(total).fill(1)

  const check = () => {
    const acc = {}
    for (let i = 0; i < nL; i++) {
      for (const [sym, n] of Object.entries(L[i])) acc[sym] = (acc[sym] ?? 0) + coeffs[i] * n
    }
    for (let i = 0; i < nR; i++) {
      for (const [sym, n] of Object.entries(R[i])) acc[sym] = (acc[sym] ?? 0) - coeffs[nL + i] * n
    }
    return Object.values(acc).every((v) => v === 0)
  }

  const search = (pos) => {
    if (pos === total) return check()
    for (let c = 1; c <= MAX_COEFF; c++) {
      coeffs[pos] = c
      if (search(pos + 1)) return true
    }
    return false
  }

  if (!search(0)) return null
  return { left: coeffs.slice(0, nL), right: coeffs.slice(nL) }
}