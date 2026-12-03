// Бережные запросы: один запрос на все места, кеш 30 минут, понятные ошибки.
import { afterEach, describe, expect, it, vi } from 'vitest'
import one from '../lib/fixtures/forecast-one.json'
import two from '../lib/fixtures/forecast-two.json'
import far from '../lib/fixtures/forecast-400.json'
import medeu from '../lib/fixtures/geo-medeu.json'
import { buildArchiveUrl, CACHE_TTL, getForecast, searchPlaces } from './meteo.js'

/** localStorage в памяти. */
function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    },
  }
}

const reply = (body, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
const WEEKEND = ['2026-12-05', '2026-12-06']
const almaty = { name: 'Алматы', lat: 43.25, lon: 76.92 }
const bishkek = { name: 'Бишкек', lat: 42.87, lon: 74.59 }

afterEach(() => vi.unstubAllGlobals())

describe('getForecast', () => {
  it('два места — один запрос, ответ-массив по порядку мест', async () => {
    const fetch = vi.fn(() => reply(two))
    vi.stubGlobal('fetch', fetch)
    const r = await getForecast([almaty, bishkek], WEEKEND, { storage: memoryStorage(), now: 0 })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0][0]).toContain('latitude=43.25,42.87&longitude=76.92,74.59')
    expect(r.data).toHaveLength(2)
    expect(r.fromCache).toBe(false)
  })

  it('одно место: объект в ответе всё равно становится массивом', async () => {
    vi.stubGlobal('fetch', vi.fn(() => reply(one)))
    const r = await getForecast([almaty], WEEKEND, { storage: memoryStorage(), now: 0 })
    expect(r.data).toEqual([one])
  })

  it('в течение 30 минут — 0 запросов, после — новый запрос', async () => {
    const storage = memoryStorage()
    const fetch = vi.fn(() => reply(two))
    vi.stubGlobal('fetch', fetch)
    await getForecast([almaty, bishkek], WEEKEND, { storage, now: 0 })
    const again = await getForecast([almaty, bishkek], WEEKEND, { storage, now: CACHE_TTL - 1 })
    expect(again.fromCache).toBe(true)
    expect(fetch).toHaveBeenCalledTimes(1)
    await getForecast([almaty, bishkek], WEEKEND, { storage, now: CACHE_TTL })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('ключ кеша зависит от набора мест и дат', async () => {
    const storage = memoryStorage()
    const fetch = vi.fn(() => reply(two))
    vi.stubGlobal('fetch', fetch)
    await getForecast([almaty, bishkek], WEEKEND, { storage, now: 0 })
    await getForecast([bishkek, almaty], WEEKEND, { storage, now: 1 })
    await getForecast([almaty, bishkek], ['2026-12-05'], { storage, now: 2 })
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('400 «дальше 16 дней» — понятное сообщение, сеть — своё сообщение; ошибки не кешируются', async () => {
    const storage = memoryStorage()
    vi.stubGlobal('fetch', vi.fn(() => reply(far, 400)))
    await expect(getForecast([almaty], ['2026-12-26', '2026-12-27'], { storage, now: 0 })).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('только на 16 дней'),
      reason: far.reason,
    })
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(getForecast([almaty], WEEKEND, { storage, now: 0 })).rejects.toMatchObject({ status: 0, message: expect.stringContaining('Нет связи') })
    expect(storage.length).toBe(0)
  })

  it('испорченная запись в кеше не ломает загрузку', async () => {
    const storage = memoryStorage()
    vi.stubGlobal('fetch', vi.fn(() => reply(one)))
    const first = await getForecast([almaty], WEEKEND, { storage, now: 0 })
    storage.setItem(storage.key(0), '{oops')
    const second = await getForecast([almaty], WEEKEND, { storage, now: 10 })
    expect(second.data).toEqual(first.data)
  })

  it('нет мест — без запроса', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await getForecast([], WEEKEND, { storage: memoryStorage() })).data).toEqual([])
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('searchPlaces и архив', () => {
  it('несколько мест с одним названием: название + регион', async () => {
    const fetch = vi.fn(() => reply(medeu))
    vi.stubGlobal('fetch', fetch)
    const found = await searchPlaces('Медеу')
    expect(fetch.mock.calls[0][0]).toContain('countryCode=KZ')
    expect(found.map((p) => p.region)).toEqual(['Абайская область', 'Алматы', 'Алматы'])
    expect(found[1]).toMatchObject({ name: 'Медеу', lat: 43.39195, lon: 76.98387 })
  })

  it('ничего не найдено — поля results нет, получаем []', async () => {
    vi.stubGlobal('fetch', vi.fn(() => reply({ generationtime_ms: 0.17 })))
    expect(await searchPlaces('Шымбулак')).toEqual([])
  })

  it('архив: те же даты год назад', () => {
    const url = buildArchiveUrl(almaty, WEEKEND)
    expect(url).toContain('archive-api.open-meteo.com')
    expect(url).toContain('start_date=2025-12-05&end_date=2025-12-06')
  })
})
