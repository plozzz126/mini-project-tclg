import { describe, expect, it } from 'vitest'
import two from './fixtures/forecast-two.json'
import long from './fixtures/forecast-16days-4places.json'
import { allDays, buildRating } from './rating.js'
import { rankPlaces } from './weekend.js'

const WEEKEND = ['2026-12-05', '2026-12-06']
const almaty = { name: 'Алматы', lat: 43.25, lon: 76.92 }
const bishkek = { name: 'Бишкек', lat: 42.87, lon: 74.59 }

describe('buildRating', () => {
  it('настоящий ответ на два места: оценка, расстояние от дома, вердикт, порядок rankPlaces', () => {
    const rows = buildRating({ places: [bishkek, almaty], home: almaty, data: [two[1], two[0]], weekend: WEEKEND, profile: 'mountains' })
    expect(rows.map(({ name, score, km, verdict }) => ({ name, score, km, verdict }))).toEqual([
      { name: 'Алматы', score: 28, km: 0, verdict: 'Лучше дома' },
      { name: 'Бишкек', score: 27, km: 194, verdict: 'Лучше дома' },
    ])
    expect(rows.map(({ name, score, km }) => ({ name, score, km }))).toEqual(rankPlaces(rows))
    expect(rows[0].days).toHaveLength(2)
  })

  it('смена профиля — тот же ответ, другие оценки', () => {
    const args = { places: [almaty], home: almaty, data: [two[0]], weekend: WEEKEND }
    const mountains = buildRating({ ...args, profile: 'mountains' })[0].score
    const custom = buildRating({ ...args, profile: { min: -10, max: 0, weights: { temp: 70, rain: 10, sun: 10, wind: 10 } } })[0].score
    expect(custom).toBeGreaterThan(mountains)
  })

  it('нет данных для места — оценка 0, без падения', () => {
    expect(buildRating({ places: [almaty], home: null, data: [], weekend: WEEKEND, profile: 'city' })[0]).toMatchObject({ score: 0, km: null, days: [] })
  })

  it('allDays — все 16 дней ответа для графика', () => {
    expect(allDays(long[0])).toHaveLength(16)
    expect(allDays(undefined)).toEqual([])
  })
})
