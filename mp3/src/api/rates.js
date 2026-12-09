import { validDate, localDate, addDays } from "../lib/dates";
const HOUR = 60 * 60 * 1000;
const CACHE_KEY = "travel-wallet:rates:v1";
const memory = new Map();
const pending = new Map();
function validPayload(data, date) {
  return (
    data &&
    validDate(data.date) &&
    (date === "latest" || data.date === date) &&
    data.kzt &&
    typeof data.kzt === "object" &&
    Number.isFinite(data.kzt.usd) &&
    data.kzt.usd > 0 &&
    Object.values(data.kzt).every((v) => Number.isFinite(v) && v > 0)
  );
}
function readCache(date) {
  let entry = memory.get(date);
  if (!entry) {
    try {
      entry = JSON.parse(globalThis.localStorage.getItem(CACHE_KEY) || "{}")[
        date
      ];
    } catch {
      /* Cache is optional. */
    }
  }
  if (
    !entry ||
    !validPayload(entry.data, date) ||
    !Number.isFinite(entry.at) ||
    (date === "latest" &&
      (Date.now() - entry.at >= HOUR || Date.now() < entry.at))
  )
    return null;
  memory.set(date, entry);
  return entry.data;
}
function cache(date, data) {
  const entry = { at: Date.now(), data };
  memory.set(date, entry);
  try {
    let saved;
    try {
      saved = JSON.parse(globalThis.localStorage.getItem(CACHE_KEY) || "{}");
    } catch {
      saved = {};
    }
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
    globalThis.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...saved, [date]: entry }),
    );
  } catch {
    /* A full storage must not block conversion. */
  }
}
export async function getRates(date = "latest") {
  if (date !== "latest" && (!validDate(date) || date > localDate()))
    throw new Error("Выберите сегодняшнюю или прошедшую дату.");
  const cached = readCache(date);
  if (cached) return cached;
  if (pending.has(date)) return pending.get(date);
  const request = (async () => {
    const urls = [
      `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/kzt.json`,
      `https://${date}.currency-api.pages.dev/v1/currencies/kzt.json`,
    ];
    for (const url of urls) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!validPayload(data, date))
          throw new Error("Некорректные данные курса");
        cache(date, data);
        return data;
      } catch {
        /* Try the independent fallback, including on invalid JSON. */
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error(
      date === "latest"
        ? "Не удалось загрузить курсы. Проверьте подключение и попробуйте снова."
        : `Курс на ${date} недоступен на обоих серверах. История есть не за все даты; расход не сохранён.`,
    );
  })();
  pending.set(date, request);
  try {
    return await request;
  } finally {
    pending.delete(date);
  }
}
export async function getRateHistory(currency, end = localDate()) {
  const dates = Array.from({ length: 30 }, (_, i) => addDays(end, i - 29));
  const results = await Promise.allSettled(dates.map((date) => getRates(date)));
  return results.flatMap((r, i) =>
    r.status === "fulfilled" && r.value.kzt[currency]
      ? [{ date: dates[i], value: 1 / r.value.kzt[currency] }]
      : [],
  );
}
// Exposed only to make cache/time/network behavior independently testable.
export function resetRatesMemory() {
  memory.clear();
  pending.clear();
}
