// Свой профиль отдыха (продвинутый уровень): диапазон температуры и вес каждой части формулы.
import { DEFAULT_WEIGHTS, PROFILES } from './weekend.js'

export const PROFILE_NAMES = { city: 'Город', mountains: 'Горы', beach: 'Пляж', custom: 'Свой' }
export const PART_NAMES = { temp: 'Температура', rain: 'Без осадков', sun: 'Солнце', wind: 'Тихий ветер' }

export const DEFAULT_CUSTOM = Object.freeze({ min: 15, max: 25, weights: Object.freeze({ ...DEFAULT_WEIGHTS }) })

const T_MIN = -40
const T_MAX = 50

/** Проверка своего профиля. Сумма весов должна быть ровно 100. */
export function validateProfile(profile) {
  const errors = []
  const { min, max, weights } = profile ?? {}
  if (!Number.isFinite(min) || !Number.isFinite(max)) errors.push('Укажите обе границы температуры числами')
  else {
    if (min > max) errors.push('Нижняя граница температуры больше верхней')
    if (min < T_MIN || max > T_MAX) errors.push(`Температура должна быть в пределах от ${T_MIN} до ${T_MAX} °C`)
  }
  const values = Object.keys(DEFAULT_WEIGHTS).map((k) => weights?.[k])
  if (values.some((v) => !Number.isInteger(v) || v < 0 || v > 100)) errors.push('Каждый вес — целое число от 0 до 100')
  else {
    const sum = values.reduce((a, b) => a + b, 0)
    if (sum !== 100) errors.push(`Сумма весов должна быть 100, сейчас ${sum}`)
  }
  return { ok: errors.length === 0, errors }
}

/** Что передать в dayScore: имя готового профиля или объект своего (если он прошёл проверку). */
export function activeProfile(choice, custom) {
  if (choice === 'custom') return validateProfile(custom).ok ? custom : 'city'
  return PROFILES[choice] ? choice : 'city'
}

/** Диапазон температуры выбранного профиля — для подписи и графика. */
export function profileRange(choice, custom) {
  const p = activeProfile(choice, custom)
  return typeof p === 'string' ? PROFILES[p] : { min: p.min, max: p.max }
}
