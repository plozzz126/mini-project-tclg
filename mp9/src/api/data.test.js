import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, buildMasses, categoryClass, lookupNames, lookupPubChem, lookupPubChemByFormula, searchByFormula } from './data.js'

const reply = (body, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })

afterEach(() => vi.unstubAllGlobals())

describe('loadElements', () => {
  it('404 — ошибка, кеш сбрасывается, повторный запрос работает', async () => {
    vi.resetModules()
    const { loadElements: load, ApiError: E } = await import('./data.js')
    const fetch = vi.fn(() => reply(null, 404))
    vi.stubGlobal('fetch', fetch)
    await expect(load()).rejects.toBeInstanceOf(E)
    fetch.mockImplementation(() => reply({ elements: [{ number: 1, symbol: 'H', name: 'Hydrogen', atomic_mass: 1.008, category: 'diatomic nonmetal', xpos: 1, ypos: 1 }] }))
    const els = await load()
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(els[0]).toMatchObject({ symbol: 'H', mass: 1.008, class: 'k-nonmetal' })
  })

  it('один запрос за сессию: два вызова подряд — один fetch', async () => {
    vi.resetModules()
    const { loadElements: load } = await import('./data.js')
    const fetch = vi.fn(() => reply({ elements: [{ number: 26, symbol: 'Fe', name: 'Iron', atomic_mass: 55.8452, category: 'transition metal', xpos: 8, ypos: 4 }] }))
    vi.stubGlobal('fetch', fetch)
    const a = await load()
    const b = await load()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(a).toBe(b)
    expect(a[0]).toMatchObject({ symbol: 'Fe', mass: 55.8452, class: 'k-transition' })
  })

  it('ошибка сети → ApiError', async () => {
    vi.resetModules()
    const { loadElements: load, ApiError: E } = await import('./data.js')
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(load()).rejects.toBeInstanceOf(E)
  })
})

describe('buildMasses и categoryClass', () => {
  it('buildMasses берёт только числовые массы', () => {
    const els = [
      { symbol: 'H', mass: 1.008 },
      { symbol: 'X', mass: null },
      { symbol: 'Y', mass: '2' },
      { symbol: 'Z', mass: Infinity },
    ]
    expect(buildMasses(els)).toEqual({ H: 1.008 })
  })

  it('categoryClass: известные категории и все unknown', () => {
    expect(categoryClass('alkali metal')).toBe('k-alkali')
    expect(categoryClass('noble gas')).toBe('k-noble')
    expect(categoryClass('metalloid')).toBe('k-metalloid')
    expect(categoryClass('unknown, predicted to be noble gas')).toBe('k-unknown')
    expect(categoryClass(undefined)).toBe('k-unknown')
  })
})

describe('lookupPubChem', () => {
  it('нашёл: свойства из строки, повторный запрос — из Map-кеша', async () => {
    const fetch = vi.fn((url) => {
      if (url.includes('/cids/')) return reply({ IdentifierList: { CID: [2244] } })
      return reply({ PropertyTable: { Properties: [{ CID: 2244, MolecularFormula: 'C9H8O4', MolecularWeight: '180.16', IUPACName: '2-acetyloxybenzoic acid' }] } })
    })
    vi.stubGlobal('fetch', fetch)
    const r = await lookupPubChem('aspirin')
    expect(r).toEqual({ cid: 2244, formula: 'C9H8O4', weight: 180.16, iupac: '2-acetyloxybenzoic acid' })
    const again = await lookupPubChem('  Aspirin  ')
    expect(again).toEqual(r)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('404 → null, отрицательный ответ тоже кешится', async () => {
    const fetch = vi.fn(() => reply(null, 404))
    vi.stubGlobal('fetch', fetch)
    expect(await lookupPubChem('substance xyz 1')).toBeNull()
    expect(await lookupPubChem('substance xyz 1')).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('ошибка сети → ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(lookupPubChem('substance xyz 2')).rejects.toBeInstanceOf(ApiError)
  })
})

describe('lookupPubChemByFormula и searchByFormula', () => {
  it('fastformula → свойства первого CID, счётчик и список CID', async () => {
    const fetch = vi.fn((url) => {
      if (url.includes('fastformula')) return reply({ IdentifierList: { CID: [2244, 689043] } })
      return reply({ PropertyTable: { Properties: [{ CID: 2244, MolecularFormula: 'C9H8O4', MolecularWeight: '180.16' }] } })
    })
    vi.stubGlobal('fetch', fetch)
    expect(await lookupPubChemByFormula('C9H8O4')).toEqual({
      cid: 2244,
      formula: 'C9H8O4',
      weight: 180.16,
      iupac: '',
      count: 2,
      cids: [2244, 689043],
    })
  })

  it('fastformula без совпадений → null, отрицательный ответ кэшируется', async () => {
    const fetch = vi.fn(() => reply({ IdentifierList: { CID: [] } }))
    vi.stubGlobal('fetch', fetch)
    expect(await lookupPubChemByFormula('Xx9Yy0')).toBeNull()
    expect(await lookupPubChemByFormula('Xx9Yy0')).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('searchByFormula: список CID; 404 → []', async () => {
    const fetch = vi.fn(() => reply({ IdentifierList: { CID: [2244, 689043] } }))
    vi.stubGlobal('fetch', fetch)
    expect(await searchByFormula('C9H8O4')).toEqual([2244, 689043])
    fetch.mockImplementation(() => reply(null, 404))
    expect(await searchByFormula('Xx9Yy')).toEqual([])
  })
})

describe('lookupNames', () => {
  it('IUPAC-названия для первых пяти CID; повтор — из кеша без запроса', async () => {
    const fetch = vi.fn(() => reply({ PropertyTable: { Properties: [{ CID: 2244, IUPACName: '2-acetyloxybenzoic acid' }] } }))
    vi.stubGlobal('fetch', fetch)
    const args = [2244, 689043, 979, 20392, 57449178, 111]
    const expected = [{ cid: 2244, iupac: '2-acetyloxybenzoic acid' }]
    expect(await lookupNames(args)).toEqual(expected)
    expect(await lookupNames(args)).toEqual(expected)
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})