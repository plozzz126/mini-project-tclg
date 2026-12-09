// Контракт МП9. Все функции чистые: без fetch, state и JSX.
// counts — объект «символ → число атомов», masses — объект «символ → атомная масса».

const DOT = /[·*.]/

/** Цифры в позиции i; если цифр нет — default. Нулевое значение — ошибка. */
function readNumber(s, i, def) {
  let j = i
  while (j < s.length && s[j] >= '0' && s[j] <= '9') j++
  if (j === i) return { value: def, next: i }
  const value = Number(s.slice(i, j))
  if (value === 0) return { value: null, next: j }
  return { value, next: j }
}

/**
 * Разбор одной части формулы (без точки гидрата) с позициями: коэффициент в начале, элементы, скобки.
 * Успех → { counts }; ошибка → { error } — индекс символа в исходной строке, где разбор сломался.
 */
function scanPart(part, offset) {
  if (!part) return { error: offset }
  const lead = readNumber(part, 0, 1)
  if (lead.value === null) return { error: offset }
  let i = lead.next
  const stack = []
  let current = {}
  while (i < part.length) {
    const ch = part[i]
    if (ch >= 'A' && ch <= 'Z') {
      let sym = ch
      i++
      if (i < part.length && part[i] >= 'a' && part[i] <= 'z') {
        sym += part[i]
        i++
      }
      const idx = readNumber(part, i, 1)
      if (idx.value === null) return { error: offset + i }
      i = idx.next
      current[sym] = (current[sym] ?? 0) + idx.value
    } else if (ch === '(' || ch === '[') {
      stack.push({ counts: current, closer: ch === '(' ? ')' : ']' })
      current = {}
      i++
    } else if (ch === ')' || ch === ']') {
      if (stack.length === 0) return { error: offset + i }
      const frame = stack.pop()
      if (frame.closer !== ch) return { error: offset + i }
      const mult = readNumber(part, i + 1, 1)
      if (mult.value === null) return { error: offset + i + 1 }
      i = mult.next
      const keys = Object.keys(current)
      if (keys.length === 0) return { error: offset + i }
      for (const sym of keys) {
        frame.counts[sym] = (frame.counts[sym] ?? 0) + current[sym] * mult.value
      }
      current = frame.counts
    } else {
      return { error: offset + i }
    }
  }
  // Незакрытая скобка или пустые скобки — виноват последний символ части
  if (stack.length > 0 || Object.keys(current).length === 0) return { error: offset + part.length - 1 }
  if (lead.value !== 1) {
    for (const sym of Object.keys(current)) {
      current[sym] *= lead.value
    }
  }
  return { counts: current }
}

/**
 * Разбор формулы в counts. Элемент — заглавная буква со строчной; индекс — цифры (0 недопустим);
 * скобки () и [] любой вложенности с числом после закрывающей; точка гидрата ·, * или .
 * с коэффициентом перед частью; коэффициент в начале; пробелы игнорируются.
 * Повтор элемента суммируется. Любая ошибка синтаксиса → null.
 */
export function parseFormula(formula) {
  if (typeof formula !== 'string') return null
  const s = formula.replace(/\s+/g, '')
  if (!s) return null
  const total = {}
  let offset = 0
  for (const part of s.split(DOT)) {
    const r = scanPart(part, offset)
    if (r.error !== undefined) return null
    for (const [sym, n] of Object.entries(r.counts)) {
      total[sym] = (total[sym] ?? 0) + n
    }
    offset += part.length + 1
  }
  return total
}

/**
 * Позиция ошибки разбора: индекс символа в строке без пробелов (0-based).
 * Формула разбирается или строка пуста → null. Для подсветки места ошибки (средний уровень).
 */
export function parseErrorAt(formula) {
  if (typeof formula !== 'string') return null
  const s = formula.replace(/\s+/g, '')
  if (!s) return null
  if (parseFormula(s) !== null) return null
  let offset = 0
  for (const part of s.split(DOT)) {
    const r = scanPart(part, offset)
    if (r.error !== undefined) return r.error
    offset += part.length + 1
  }
  return s.length - 1
}

/** Символы из counts, которых нет в masses, по алфавиту. */
export function unknownElements(counts, masses) {
  if (!counts || typeof counts !== 'object') return []
  const known = masses && typeof masses === 'object' ? masses : {}
  return Object.keys(counts)
    .filter((sym) => !(sym in known))
    .sort()
}

const round = (x, digits) => Math.round(x * 10 ** digits) / 10 ** digits

/** Точная сумма масс без округления; неизвестный элемент или ошибка → null. */
function exactMass(counts, masses) {
  if (!counts || typeof counts !== 'object') return null
  if (!masses || typeof masses !== 'object') return null
  let sum = 0
  for (const [sym, n] of Object.entries(counts)) {
    const m = masses[sym]
    if (typeof m !== 'number' || !Number.isFinite(m)) return null
    sum += m * n
  }
  return Number.isFinite(sum) ? sum : null
}

/** Сумма масс, округлённая до 3 знаков. counts = null или неизвестный элемент → null. */
export function molarMass(counts, masses) {
  const sum = exactMass(counts, masses)
  return sum === null ? null : round(sum, 3)
}

/** «Символ → доля в %», каждая доля округлена до 2 знаков. Ошибка → null. */
export function massFractions(counts, masses) {
  const total = exactMass(counts, masses)
  if (total === null || total === 0) return null
  const out = {}
  for (const [sym, n] of Object.entries(counts)) {
    out[sym] = round((masses[sym] * n * 100) / total, 2)
  }
  return out
}

/** Формула Хилла: C, затем H, затем остальные по алфавиту; без углерода — все по алфавиту. */
export function hillFormula(counts) {
  if (!counts || typeof counts !== 'object') return null
  const syms = Object.keys(counts)
  if (syms.length === 0) return ''
  const sorted = [...syms].sort()
  const order = []
  if (sorted.includes('C')) {
    order.push('C')
    if (sorted.includes('H')) order.push('H')
    order.push(...sorted.filter((s) => s !== 'C' && s !== 'H'))
  } else {
    order.push(...sorted)
  }
  return order
    .map((s) => `${s}${counts[s] === 1 ? '' : counts[s]}`)
    .join('')
}

/** true, если обе строки разбираются и дают одну формулу Хилла. */
export function sameComposition(a, b) {
  const ha = hillFormula(parseFormula(a))
  const hb = hillFormula(parseFormula(b))
  return ha !== null && ha === hb
}

/** Моли из граммов, 4 знака. M не больше 0 → null. */
export function gramsToMoles(g, M) {
  if (typeof g !== 'number' || !Number.isFinite(g)) return null
  if (typeof M !== 'number' || !Number.isFinite(M) || M <= 0) return null
  return round(g / M, 4)
}

/** Граммы из молей, 3 знака. M не больше 0 → null. */
export function molesToGrams(n, M) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null
  if (typeof M !== 'number' || !Number.isFinite(M) || M <= 0) return null
  return round(n * M, 3)
}

/** |mine − ref| / ref × 100, 3 знака. reference может быть строкой; не число или 0 → null. */
export function percentDiff(mine, reference) {
  const ref = typeof reference === 'string' ? Number(reference.trim()) : reference
  if (typeof ref !== 'number' || !Number.isFinite(ref) || ref === 0) return null
  const m = typeof mine === 'string' ? Number(mine.trim()) : mine
  if (typeof m !== 'number' || !Number.isFinite(m)) return null
  return round((Math.abs(m - ref) / ref) * 100, 3)
}

/** Задача варианта 1: масса вещества по объёму и молярной концентрации, m = C × V × M. */
export function solutionMass(concentration, volume, molarMassValue) {
  if (typeof concentration !== 'number' || !Number.isFinite(concentration)) return null
  if (typeof volume !== 'number' || !Number.isFinite(volume)) return null
  if (typeof molarMassValue !== 'number' || !Number.isFinite(molarMassValue) || molarMassValue <= 0) return null
  return round(concentration * volume * molarMassValue, 3)
}

export const MAX_SAVED = 20
export const initialSaved = []

/**
 * Избранное: элементы { formula, hill }. ADD — новая сверху, запись с той же формулой Хилла
 * заменяется, неверная формула игнорируется, не больше MAX_SAVED; REMOVE { hill }; CLEAR.
 * Игнор — тот же объект state. Исходный state не изменяется.
 */
export function savedReducer(state, action) {
  const list = Array.isArray(state) ? state : []
  switch (action?.type) {
    case 'ADD': {
      const counts = parseFormula(action.formula)
      if (!counts) return list
      const hill = hillFormula(counts)
      if (!hill) return list
      const idx = list.findIndex((it) => it.hill === hill)
      const entry = { formula: action.formula, hill }
      if (idx >= 0) {
        const next = list.slice()
        next.splice(idx, 1)
        return [entry, ...next]
      }
      if (list.length >= MAX_SAVED) return list
      return [entry, ...list]
    }
    case 'REMOVE': {
      const idx = list.findIndex((it) => it.hill === action.hill)
      if (idx < 0) return list
      const next = list.slice()
      next.splice(idx, 1)
      return next
    }
    case 'CLEAR':
      return []
    default:
      return list
  }
}