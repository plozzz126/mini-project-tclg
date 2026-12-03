// Функции сверх контракта: даты, свой профиль, ссылка на подборку.
import { describe, expect, it } from 'vitest'
import { addDaysISO, datesBetween, forecastRange, lastYearISO, todayLocal, weekendDates } from './dates.js'
import { activeProfile, DEFAULT_CUSTOM, validateProfile } from './profile.js'
import { decodeSelection, encodeSelection } from './share.js'
import { dayScore, initialPlaces } from './weekend.js'
import { initialSettings, restorePlaces, restoreSettings } from './storage.js'

describe('даты', () => {
  it('todayLocal — местная дата, а не UTC', () => {
    expect(todayLocal(new Date(2026, 11, 5, 0, 30))).toBe('2026-12-05')
  })

  it('выходные: ближайшие, через неделю, через две (в том числе из воскресенья)', () => {
    expect(weekendDates('2026-12-02', 0)).toEqual(['2026-12-05', '2026-12-06'])
    expect(weekendDates('2026-12-02', 1)).toEqual(['2026-12-12', '2026-12-13'])
    expect(weekendDates('2026-12-06', 0)).toEqual(['2026-12-06'])
    expect(weekendDates('2026-12-06', 1)).toEqual(['2026-12-12', '2026-12-13'])
    expect(weekendDates('2026-12-02', 2)).toEqual(['2026-12-19', '2026-12-20'])
  })

  it('диапазон запроса: от сегодня минимум на неделю и до конца выходных', () => {
    expect(forecastRange('2026-12-03', ['2026-12-05', '2026-12-06'])).toEqual(['2026-12-03', '2026-12-09'])
    expect(forecastRange('2026-12-03', ['2026-12-12', '2026-12-13'])).toEqual(['2026-12-03', '2026-12-13'])
    expect(datesBetween('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('та же дата год назад, 29 февраля → 28', () => {
    expect(lastYearISO('2026-12-05')).toBe('2025-12-05')
    expect(lastYearISO('2028-02-29')).toBe('2027-02-28')
  })
})

describe('свой профиль', () => {
  const ok = { min: 10, max: 20, weights: { temp: 50, rain: 20, sun: 20, wind: 10 } }

  it('сумма весов ровно 100', () => {
    expect(validateProfile(ok)).toEqual({ ok: true, errors: [] })
    const bad = validateProfile({ ...ok, weights: { ...ok.weights, wind: 20 } })
    expect(bad.ok).toBe(false)
    expect(bad.errors).toContain('Сумма весов должна быть 100, сейчас 110')
  })

  it('границы температуры и целые веса', () => {
    expect(validateProfile({ ...ok, min: 25 }).errors).toContain('Нижняя граница температуры больше верхней')
    expect(validateProfile({ ...ok, min: Number.NaN }).ok).toBe(false)
    expect(validateProfile({ ...ok, weights: { temp: 50.5, rain: 19.5, sun: 20, wind: 10 } }).ok).toBe(false)
    expect(validateProfile({ ...ok, weights: { temp: 110, rain: -10, sun: 0, wind: 0 } }).ok).toBe(false)
  })

  it('веса по умолчанию дают ту же оценку, что и контракт', () => {
    const day = { tmax: 24, rainProb: 20, sunSec: 27000, windMax: 15 }
    expect(dayScore(day, { min: 18, max: 26, weights: { ...DEFAULT_CUSTOM.weights } })).toBe(dayScore(day, 'city'))
  })

  it('свой вес меняет вклад частей', () => {
    const rainy = { tmax: 20, rainProb: 100, sunSec: 0, windMax: 0 }
    expect(dayScore(rainy, { min: 15, max: 25, weights: { temp: 100, rain: 0, sun: 0, wind: 0 } })).toBe(100)
    expect(dayScore(rainy, { min: 15, max: 25, weights: { temp: 0, rain: 100, sun: 0, wind: 0 } })).toBe(0)
  })

  it('неверный свой профиль не используется', () => {
    expect(activeProfile('custom', { min: 30, max: 10, weights: DEFAULT_CUSTOM.weights })).toBe('city')
    expect(activeProfile('mountains', null)).toBe('mountains')
  })
})

describe('ссылка на подборку', () => {
  const selection = {
    home: { name: 'Алматы', lat: 43.25, lon: 76.92 },
    places: [
      { name: 'Медеу', lat: 43.15722, lon: 77.05889, region: 'лишнее поле' },
      { name: 'Чолпон-Ата', lat: 42.64944, lon: 77.08225 },
    ],
    profile: 'mountains',
  }

  it('туда и обратно', () => {
    const back = decodeSelection(encodeSelection(selection))
    expect(back.places).toEqual([
      { name: 'Медеу', lat: 43.1572, lon: 77.0589 },
      { name: 'Чолпон-Ата', lat: 42.6494, lon: 77.0823 },
    ])
    expect(back.home).toEqual({ name: 'Алматы', lat: 43.25, lon: 76.92 })
    expect(back.profile).toBe('mountains')
  })

  it('свой профиль тоже передаётся', () => {
    const custom = { min: -5, max: 5, weights: { temp: 40, rain: 40, sun: 10, wind: 10 } }
    expect(decodeSelection(encodeSelection({ ...selection, profile: custom })).profile).toEqual(custom)
  })

  it('мусор в ссылке не ломает приложение', () => {
    expect(decodeSelection('')).toBeNull()
    expect(decodeSelection('?places=abc')).toBeNull()
    expect(decodeSelection('?places=A~99~10|B~43~77&profile=moon')).toEqual({ places: [{ name: 'B', lat: 43, lon: 77 }], home: null, profile: null })
  })
})

describe('сохранённое состояние', () => {
  it('мусор в localStorage → начальное состояние (дом — Алматы)', () => {
    expect(restorePlaces('abc')).toBe(initialPlaces)
    expect(restorePlaces(null)).toBe(initialPlaces)
    expect(restorePlaces({ home: { name: 'X' }, places: [] })).toBe(initialPlaces)
  })

  it('битые места и повторы отбрасываются, не больше 10', () => {
    const home = { name: 'Алматы', lat: 43.25, lon: 76.92 }
    const p = (i) => ({ name: `P${i}`, lat: 40 + i, lon: 70 })
    const restored = restorePlaces({ home, places: [p(1), p(1), { name: 'без координат' }, ...Array.from({ length: 12 }, (_, i) => p(i + 2))] })
    expect(restored.places).toHaveLength(10)
    expect(restored.places[0]).toEqual(p(1))
  })

  it('настройки: неизвестный профиль → горы (вариант 1), неверный свой профиль → по умолчанию', () => {
    expect(restoreSettings('abc')).toBe(initialSettings)
    expect(restoreSettings({ profile: 'moon', custom: { min: 1 } })).toEqual(initialSettings)
    expect(restoreSettings({ profile: 'beach' }).profile).toBe('beach')
  })
})
