export const CACHE_TTL = 15 * 60 * 1000;
const PREFIX = "chem-dyshim:v1:";

export function readStored(key, fallback = null) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* Private mode or full storage must not interrupt the app. */
  }
}

export function readCache(key, now = Date.now()) {
  const cached = readStored("cache:" + key);
  if (
    !cached ||
    !Number.isFinite(cached.savedAt) ||
    now < cached.savedAt ||
    now - cached.savedAt >= CACHE_TTL
  )
    return null;
  return cached;
}

export function writeCache(key, data, now = Date.now()) {
  writeStored("cache:" + key, { data, savedAt: now });
}
