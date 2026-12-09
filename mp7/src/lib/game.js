// Чистые функции приложения сверх контракта: задание дня, режим на время, история, схема пути.
import { crossings, dailyIndex, distancesFrom, gameReducer, initialGame, scoreGame } from './borders.js'

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/** Коды стран, достижимых по суше из from (без неё самой), по алфавиту. */
export function reachableFrom(graph, from) {
  return [...distancesFrom(graph, from).keys()].filter((c) => c !== from).sort(byCode)
}

/** «Задание дня»: старт варианта и страна с индексом dailyIndex(дата, n) среди достижимых. */
export function dailyTask(graph, start, dateISO) {
  const list = reachableFrom(graph, start)
  const i = dailyIndex(dateISO, list.length)
  return i < 0 ? null : { from: start, to: list[i] }
}

/** Дата «ГГГГ-ММ-ДД» по местному времени (toISOString дал бы дату по UTC). */
export function todayLocal(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

// ---------- режим «на время» ----------
export const TIME_STEP = 10 // секунд
export const TIME_PENALTY = 50 // очков за каждые полные 10 секунд

/** Очки в режиме на время: каждые полные 10 секунд −50, но не меньше 100. Не дошёл → 0. */
export function timedScore(score, seconds) {
  if (!(score > 0)) return 0
  const periods = Math.floor(Math.max(0, seconds) / TIME_STEP)
  return Math.max(100, score - TIME_PENALTY * periods)
}

/** «2:05» из секунд. */
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// ---------- игровая сессия: контрактное состояние + сведения для истории ----------
export const initialSession = { game: initialGame, meta: null }

/**
 * Обёртка над gameReducer. NEW начинает игру с нуля (после won/gaveup START игнорируется по контракту),
 * RESET — к экрану выбора. Остальное отдаётся gameReducer.
 */
export function sessionReducer(session, action, graph) {
  switch (action.type) {
    case 'NEW': {
      const game = gameReducer(initialGame, { type: 'START', from: action.from, to: action.to }, graph)
      if (game === initialGame) return session
      return {
        game,
        meta: { id: action.now, timed: Boolean(action.timed), daily: action.daily ?? null, startedAt: action.now, endedAt: null },
      }
    }
    case 'RESET':
      return initialSession
    default: {
      const game = gameReducer(session.game, action, graph)
      if (game === session.game) return session
      const finished = game.status === 'won' || game.status === 'gaveup'
      return { game, meta: finished ? { ...session.meta, endedAt: action.now ?? null } : session.meta }
    }
  }
}

/**
 * Состояние приложения: { session, history }. Как только игра закончилась (won/gaveup),
 * итог сразу записывается в историю — тем же действием, без эффектов.
 */
export function appReducer(state, action, graph) {
  if (action.type === 'CLEAR_HISTORY') return state.history.length ? { ...state, history: [] } : state
  const session = sessionReducer(state.session, action, graph)
  if (session === state.session) return state
  const wasOver = isOver(state.session.game.status)
  const history = !wasOver && isOver(session.game.status) && session.meta ? addToHistory(state.history, gameResult(session, graph)) : state.history
  return { session, history }
}

const isOver = (status) => status === 'won' || status === 'gaveup'

/** Итог игры: ходы, оптимум, очки (с учётом времени), запись для истории. */
export function gameResult(session, graph) {
  const { game, meta } = session
  const steps = game.path.length - 1
  const optimal = crossings(graph, game.from, game.to)
  const finished = game.status === 'won'
  const base = optimal === null ? 0 : scoreGame({ finished, steps, optimal, hints: game.hints })
  const seconds = meta?.endedAt != null && meta?.startedAt != null ? Math.round((meta.endedAt - meta.startedAt) / 1000) : null
  const score = meta?.timed ? timedScore(base, seconds ?? 0) : base
  return {
    id: meta?.id ?? 0,
    from: game.from,
    to: game.to,
    path: game.path,
    steps,
    optimal,
    hints: game.hints,
    status: game.status,
    score,
    timed: Boolean(meta?.timed),
    seconds,
    daily: meta?.daily ?? null,
    date: meta?.endedAt ?? meta?.startedAt ?? 0,
  }
}

/** Текст для «Поделиться»: «KAZ → FRA: 4 из 4, 1000 очков». */
export function shareText(result) {
  const head = `${result.from} → ${result.to}`
  if (result.status !== 'won') return `${head}: не дошёл, 0 очков`
  const time = result.timed && result.seconds != null ? `, за ${formatTime(result.seconds)}` : ''
  return `${head}: ${result.steps} из ${result.optimal}, ${result.score} очков${time}`
}

// ---------- история ----------
export const HISTORY_LIMIT = 20

/** Новая запись в начало, без повторов по id, не больше 20. */
export function addToHistory(history, entry) {
  return [entry, ...history.filter((h) => h.id !== entry.id)].slice(0, HISTORY_LIMIT)
}

/** Лучший результат: больше очков, при равенстве — раньше сыгранный. */
export function bestResult(history) {
  let best = null
  for (const h of history) {
    if (h.status !== 'won') continue
    if (!best || h.score > best.score || (h.score === best.score && h.date < best.date)) best = h
  }
  return best
}

const isCode = (v) => typeof v === 'string' && /^[A-Z]{3}$/.test(v)

/** Проверка записи истории из localStorage: мусор отбрасывается. */
export function isHistoryEntry(h) {
  return (
    h !== null &&
    typeof h === 'object' &&
    isCode(h.from) &&
    isCode(h.to) &&
    Array.isArray(h.path) &&
    h.path.every(isCode) &&
    Number.isFinite(h.score) &&
    ['won', 'gaveup'].includes(h.status)
  )
}

/** Проверка сохранённой сессии: если формат не тот — начинаем с чистого листа. */
export function isSession(s) {
  if (!s || typeof s !== 'object' || !s.game || typeof s.game !== 'object') return false
  const g = s.game
  if (!['idle', 'playing', 'won', 'gaveup'].includes(g.status) || !Array.isArray(g.path) || !Number.isInteger(g.hints)) return false
  if (g.status === 'idle') return true
  return isCode(g.from) && isCode(g.to) && g.path.length >= 1 && g.path.every(isCode) && g.path[0] === g.from && s.meta && typeof s.meta === 'object'
}

/** JSON.parse из localStorage в try/catch с проверкой формата. */
export function loadJSON(key, fallback, check) {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    const value = JSON.parse(raw)
    return check(value) ? value : fallback
  } catch {
    return fallback
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // переполнение или приватный режим — игра продолжает работать без сохранения
  }
}

// ---------- самая далёкая пара (считается в Web Worker) ----------
/**
 * BFS из каждой страны. best — пара с наибольшим числом границ (при равенстве — первая по алфавиту:
 * сначала по from, потом по to; from < to). histogram[d] — сколько пар стран на расстоянии d.
 */
export function worldStats(graph, onProgress) {
  const codes = [...graph.keys()].sort(byCode)
  let best = null
  const histogram = {}
  codes.forEach((from, i) => {
    for (const [to, d] of distancesFrom(graph, from)) {
      if (to <= from) continue
      histogram[d] = (histogram[d] ?? 0) + 1
      // from перебирается по алфавиту, поэтому при равенстве оставляем уже найденную пару
      if (!best || d > best.crossings || (d === best.crossings && from === best.from && to < best.to)) {
        best = { from, to, crossings: d }
      }
    }
    onProgress?.(i + 1, codes.length)
  })
  return { best, histogram }
}

export function farthestPair(graph) {
  return worldStats(graph).best
}

/** Самая далёкая от from страна (при равенстве — первая по алфавиту). */
export function farthestFrom(graph, from) {
  let best = null
  for (const [code, d] of distancesFrom(graph, from)) {
    if (d === 0) continue
    if (!best || d > best.crossings || (d === best.crossings && code < best.code)) best = { code, crossings: d }
  }
  return best
}

// ---------- схема пути ----------
/**
 * Переводит latlng стран в координаты SVG (равнопромежуточная проекция).
 * Возвращает Map: код → {x, y}. Масштаб общий по обеим осям, чтобы схема не искажалась.
 */
export function layoutPoints(latlngs, width, height, pad = 30) {
  const entries = [...latlngs].filter(([, ll]) => Array.isArray(ll) && ll.length === 2)
  const result = new Map()
  if (!entries.length) return result
  const xs = entries.map(([, [, lng]]) => lng)
  const ys = entries.map(([, [lat]]) => -lat)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const spanX = Math.max(...xs) - minX
  const spanY = Math.max(...ys) - minY
  const scale = Math.min((width - 2 * pad) / (spanX || 1), (height - 2 * pad) / (spanY || 1))
  const offX = (width - spanX * scale) / 2
  const offY = (height - spanY * scale) / 2
  for (const [code, [lat, lng]] of entries) {
    result.set(code, { x: +(offX + (lng - minX) * scale).toFixed(1), y: +(offY + (-lat - minY) * scale).toFixed(1) })
  }
  return result
}
