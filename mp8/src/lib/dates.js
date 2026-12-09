// Даты строками «ГГГГ-ММ-ДД». Вся арифметика в UTC — часовой пояс компьютера не влияет.
import { nextWeekend } from './weekend.js'

const DAY_MS = 86_400_000
export const FORECAST_DAYS = 16 // Open-Meteo даёт прогноз на сегодня и ещё 15 дней

const toMs = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const toISO = (ms) => new Date(ms).toISOString().slice(0, 10)

/** Сегодня по местному времени (toISOString дал бы дату по UTC: в Алматы до 05:00 это ещё «вчера»). */
export function todayLocal(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

export function addDaysISO(iso, n) {
  return toISO(toMs(iso) + n * DAY_MS)
}

export function daysBetween(fromISO, toISO_) {
  return Math.round((toMs(toISO_) - toMs(fromISO)) / DAY_MS)
}

/** Выходные: 0 — ближайшие (nextWeekend), 1 — через неделю, 2 — через две. */
export function weekendDates(todayISO, weeksAhead = 0) {
  const base = nextWeekend(todayISO)
  if (weeksAhead === 0 || base.length === 0) return base
  const sunday = base[base.length - 1]
  return [addDaysISO(sunday, 7 * weeksAhead - 1), addDaysISO(sunday, 7 * weeksAhead)]
}

/**
 * Даты одного запроса: с сегодняшнего дня и минимум на неделю вперёд (для графика),
 * но обязательно до конца выбранных выходных.
 */
export function forecastRange(todayISO, weekend) {
  const week = addDaysISO(todayISO, 6)
  const last = weekend[weekend.length - 1] ?? week
  return [todayISO, last > week ? last : week]
}

/** Все даты от start до end включительно. */
export function datesBetween(startISO, endISO) {
  const out = []
  for (let d = startISO; d <= endISO; d = addDaysISO(d, 1)) out.push(d)
  return out
}

/** Та же дата год назад; 29 февраля → 28 февраля. */
export function lastYearISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const day = m === 2 && d === 29 ? 28 : d
  return `${y - 1}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

const fmtDay = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const fmtLong = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** «сб, 5 дек.» */
export function formatDay(iso) {
  return fmtDay.format(toMs(iso))
}

/** «суббота, 5 декабря» */
export function formatDayLong(iso) {
  return fmtLong.format(toMs(iso))
}
