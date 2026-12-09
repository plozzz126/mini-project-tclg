// Работа с сетью. Набор стран — один раз за сессию, справка из Википедии — с кешем в Map.

export const COUNTRIES_URL = 'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json'
const WIKI_URL = 'https://ru.wikipedia.org/api/rest_v1/page/summary/'

export class HttpError extends Error {
  constructor(status, url) {
    super(status === 0 ? 'Нет соединения с сервером' : `Ошибка сервера: ${status}`)
    this.status = status
    this.url = url
  }
}

async function getJson(url) {
  let res
  try {
    res = await fetch(url)
  } catch {
    throw new HttpError(0, url)
  }
  if (!res.ok) throw new HttpError(res.status, url)
  return res.json()
}

// Набор стран весит ~1,4 МБ: храним промис в модуле — повторно файл не скачивается,
// даже если две страницы попросят его одновременно. При ошибке промис сбрасывается, чтобы работал «Повторить».
let countriesPromise = null

export function loadCountries() {
  if (!countriesPromise) {
    countriesPromise = getJson(COUNTRIES_URL).catch((err) => {
      countriesPromise = null
      throw err
    })
  }
  return countriesPromise
}

// Справка: title → промис результата. Повторное открытие той же страны — 0 запросов.
const summaries = new Map()

/**
 * Краткая справка о стране из русской Википедии.
 * kind: 'ok' | 'disambiguation' (страница неоднозначности) | 'missing' (404).
 */
export function getSummary(title) {
  if (summaries.has(title)) return summaries.get(title)
  const url = WIKI_URL + encodeURIComponent(title.replaceAll(' ', '_'))
  const promise = getJson(url)
    .then((j) => ({
      kind: j.type === 'disambiguation' ? 'disambiguation' : 'ok',
      requested: title,
      title: j.title,
      extract: j.extract ?? '',
      thumbnail: j.thumbnail?.source ?? null,
      url: j.content_urls?.desktop?.page ?? null,
    }))
    .catch((err) => {
      if (err.status === 404) return { kind: 'missing', requested: title, title }
      summaries.delete(title) // сетевые ошибки не кешируем — можно повторить
      throw err
    })
  summaries.set(title, promise)
  return promise
}

export function flagUrl(cca2) {
  return `https://flagcdn.com/w80/${String(cca2).toLowerCase()}.png`
}
