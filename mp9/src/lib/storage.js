// Чтение сохранённого состояния: JSON.parse в try/c и проверка формата.

const isSavedItem = (it) =>
  it !== null && typeof it === 'object' && typeof it.formula === 'string' && typeof it.hill === 'string'

/** Избранное из localStorage; мусор → пустой список, дубликаты и лишние записи отбрасываются. */
export function restoreSaved(value, MAX_SAVED) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const out = []
  for (const it of value) {
    if (!isSavedItem(it) || seen.has(it.hill) || out.length >= MAX_SAVED) continue
    seen.add(it.hill)
    out.push(it)
  }
  return out
}

export function readJSON(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // приватный режим или переполнение — работаем без сохранения
  }
}