// Бережные запросы: набор стран скачивается один раз, справка о стране — один раз.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ok = (body) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) })
const fail = (status) => Promise.resolve({ ok: false, status, json: () => Promise.resolve({}) })

let api
beforeEach(async () => {
  vi.resetModules() // у каждого теста свой «сеанс» с пустым кешем
  api = await import('./data.js')
})
afterEach(() => vi.unstubAllGlobals())

describe('loadCountries', () => {
  it('файл стран скачивается один раз, даже при одновременных вызовах', async () => {
    const fetch = vi.fn(() => ok([{ cca3: 'KAZ' }]))
    vi.stubGlobal('fetch', fetch)
    const [a, b] = await Promise.all([api.loadCountries(), api.loadCountries()])
    await api.loadCountries()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith(api.COUNTRIES_URL)
    expect(a).toBe(b)
  })

  it('после ошибки можно повторить', async () => {
    const fetch = vi.fn().mockReturnValueOnce(fail(503)).mockReturnValueOnce(ok([]))
    vi.stubGlobal('fetch', fetch)
    await expect(api.loadCountries()).rejects.toMatchObject({ status: 503 })
    await expect(api.loadCountries()).resolves.toEqual([])
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})

describe('getSummary', () => {
  it('повторное открытие той же страны — 0 новых запросов', async () => {
    const fetch = vi.fn(() => ok({ type: 'standard', title: 'Казахстан', extract: 'Государство…' }))
    vi.stubGlobal('fetch', fetch)
    const s = await api.getSummary('Казахстан')
    await api.getSummary('Казахстан')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(s).toMatchObject({ kind: 'ok', title: 'Казахстан', extract: 'Государство…' })
  })

  it('пробелы в названии заменяются на _', async () => {
    const fetch = vi.fn(() => ok({ type: 'standard', title: 'Южная Корея' }))
    vi.stubGlobal('fetch', fetch)
    await api.getSummary('Южная Корея')
    expect(fetch.mock.calls[0][0]).toBe('https://ru.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent('Южная_Корея'))
  })

  it('страница неоднозначности и 404 распознаются', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => (url.includes(encodeURIComponent('Конго')) ? ok({ type: 'disambiguation', title: 'Конго' }) : fail(404))))
    await expect(api.getSummary('Конго')).resolves.toMatchObject({ kind: 'disambiguation' })
    await expect(api.getSummary('Нетландия')).resolves.toMatchObject({ kind: 'missing' })
  })

  it('сетевая ошибка не кешируется', async () => {
    const fetch = vi.fn().mockReturnValueOnce(Promise.reject(new TypeError('offline'))).mockReturnValueOnce(ok({ type: 'standard', title: 'Чад' }))
    vi.stubGlobal('fetch', fetch)
    await expect(api.getSummary('Чад')).rejects.toMatchObject({ status: 0 })
    await expect(api.getSummary('Чад')).resolves.toMatchObject({ kind: 'ok' })
  })
})
