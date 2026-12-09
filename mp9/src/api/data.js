// Сеть: периодическая таблица (один запрос за сессию, промис-кеш) и PubChem (только по кнопке, Map-кеш).

export class ApiError extends Error {
  constructor(message, status = 0, reason = '') {
    super(message)
    this.status = status
    this.reason = reason
  }
}

const PTABLE_URL =
  'https://cdn.jsdelivr.net/gh/Bowserinator/Periodic-Table-JSON@a4859536499c2cb7ddf2666d8273e4ec98084d0a/PeriodicTableJSON.json'
const PUBCHEM = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug'

const CATEGORY_CLASS = {
  'alkali metal': 'k-alkali',
  'alkaline earth metal': 'k-alkaline',
  'transition metal': 'k-transition',
  'post-transition metal': 'k-post',
  metalloid: 'k-metalloid',
  'diatomic nonmetal': 'k-nonmetal',
  'polyatomic nonmetal': 'k-nonmetal',
  'noble gas': 'k-noble',
  lanthanide: 'k-lanthanide',
  actinide: 'k-actinide',
}

/** Категория элемента → CSS-класс цвета; все «unknown …» → k-unknown. */
export function categoryClass(category) {
  return CATEGORY_CLASS[category] ?? 'k-unknown'
}

async function request(url, signal) {
  let res
  try {
    res = await fetch(url, { signal })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.', 0)
  }
  if (res.status === 429) {
    throw new ApiError('PubChem ограничил частоту запросов. Подождите минуту и нажмите ещё раз.', 429)
  }
  if (!res.ok && res.status !== 404) {
    throw new ApiError(`Сервер ответил ошибкой ${res.status}. Попробуйте позже.`, res.status)
  }
  return res
}

let elementsPromise = null

/** Периодическая таблица: один запрос за сессию; результат хранится в промисе. */
export function loadElements({ signal } = {}) {
  if (!elementsPromise) {
    elementsPromise = (async () => {
      const res = await request(PTABLE_URL, signal)
      if (res.status === 404) throw new ApiError('Таблица элементов не найдена на jsDelivr.', 404)
      const json = await res.json()
      const elements = (json.elements ?? []).map((e) => ({
        number: e.number,
        symbol: e.symbol,
        name: e.name,
        mass: e.atomic_mass,
        category: e.category,
        xpos: e.xpos,
        ypos: e.ypos,
        summary: e.summary ?? '',
        class: categoryClass(e.category),
      }))
      if (!elements.length) throw new ApiError('В ответе PeriodicTableJSON нет элементов.', 0)
      return elements
    })().catch((err) => {
      elementsPromise = null // после ошибки кеш сбрасываем, чтобы повтор работал
      throw err
    })
  }
  return elementsPromise
}

/** «символ → атомная масса»; нечисловые массы пропускаются. */
export function buildMasses(elements) {
  const masses = {}
  for (const e of elements) {
    if (typeof e.mass === 'number' && Number.isFinite(e.mass)) masses[e.symbol] = e.mass
  }
  return masses
}

const pubchemCache = new Map()
const norm = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ')

async function fetchByCid(cid, signal) {
  const res = await request(`${PUBCHEM}/compound/cid/${cid}/property/MolecularFormula,MolecularWeight,IUPACName/JSON`, signal)
  if (res.status === 404) return null
  const prop = (await res.json())?.PropertyTable?.Properties?.[0] ?? {}
  return {
    cid,
    formula: prop.MolecularFormula ?? '',
    // PubChem отдаёт молярную массу строкой — приводим к числу
    weight: typeof prop.MolecularWeight === 'string' ? Number(prop.MolecularWeight) : prop.MolecularWeight,
    iupac: prop.IUPACName ?? '',
  }
}

/** Поиск по английскому названию: формула, молярная масса (число), IUPAC. Не найдено → null. */
export async function lookupPubChem(name, { signal } = {}) {
  const key = norm(name)
  if (!key) return null
  if (pubchemCache.has(key)) return pubchemCache.get(key)
  const res = await request(`${PUBCHEM}/compound/name/${encodeURIComponent(name.trim())}/cids/JSON`, signal)
  if (res.status === 404) {
    pubchemCache.set(key, null)
    return null
  }
  const cids = (await res.json())?.IdentifierList?.CID ?? []
  const result = cids.length ? await fetchByCid(cids[0], signal) : null
  pubchemCache.set(key, result)
  return result
}

/**
 * Поиск по формуле (fastformula): свойства первого CID, общее число совпадений и список CID.
 * Результат (включая отрицательный) кэшируется. Нет совпадений → null.
 */
export async function lookupPubChemByFormula(formula, { signal } = {}) {
  const key = `ff:${norm(formula)}`
  if (pubchemCache.has(key)) return pubchemCache.get(key)
  const res = await request(`${PUBCHEM}/compound/fastformula/${encodeURIComponent(formula.trim())}/cids/JSON`, signal)
  if (res.status === 404) {
    pubchemCache.set(key, null)
    return null
  }
  const cids = (await res.json())?.IdentifierList?.CID ?? []
  if (!cids.length) {
    pubchemCache.set(key, null)
    return null
  }
  const result = { ...(await fetchByCid(cids[0], signal)), count: cids.length, cids }
  pubchemCache.set(key, result)
  return result
}

/** Список CID по формуле (fastformula). Нет совпадений → []. */
export async function searchByFormula(formula, { signal } = {}) {
  const key = `cids:${norm(formula)}`
  if (pubchemCache.has(key)) return pubchemCache.get(key)
  const res = await request(`${PUBCHEM}/compound/fastformula/${encodeURIComponent(formula.trim())}/cids/JSON`, signal)
  if (res.status === 404) return []
  const cids = (await res.json())?.IdentifierList?.CID ?? []
  pubchemCache.set(key, cids)
  return cids
}

/** IUPAC-названия первых CID одним запросом; ответ кэшируется по списку CID. */
export async function lookupNames(cids, { signal } = {}) {
  const ids = cids.slice(0, 5).join(',')
  if (!ids) return []
  const key = `names:${ids}`
  if (pubchemCache.has(key)) return pubchemCache.get(key)
  const res = await request(`${PUBCHEM}/compound/cid/${ids}/property/IUPACName/JSON`, signal)
  if (res.status === 404) {
    pubchemCache.set(key, [])
    return []
  }
  const props = (await res.json())?.PropertyTable?.Properties ?? []
  const names = props.map((p) => ({ cid: p.CID, iupac: p.IUPACName ?? '' }))
  pubchemCache.set(key, names)
  return names
}

/** Ссылка на PNG-структуру молекулы PubChem. */
export function elementImageUrl(cid) {
  return `${PUBCHEM}/compound/cid/${cid}/PNG`
}