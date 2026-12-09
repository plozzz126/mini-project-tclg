import { describe, expect, it } from 'vitest'
import mini from './fixtures/mini.json'
import countries from './fixtures/countries.json'
import { buildGraph } from './borders.js'
import {
  addToHistory,
  appReducer,
  bestResult,
  dailyTask,
  farthestFrom,
  farthestPair,
  formatTime,
  gameResult,
  initialSession,
  isHistoryEntry,
  isSession,
  layoutPoints,
  reachableFrom,
  sessionReducer,
  shareText,
  timedScore,
  todayLocal,
  worldStats,
} from './game.js'

const graph = buildGraph(mini)
const world = buildGraph(countries)

describe('задание дня', () => {
  it('достижимые страны по алфавиту, без стартовой', () => {
    expect(reachableFrom(graph, 'KAZ')).toEqual(['CHN', 'IND', 'KGZ', 'LKA', 'MNG', 'RUS', 'TKM', 'UZB'])
    expect(reachableFrom(graph, 'AUS')).toEqual([])
  })

  it('на настоящих данных: 135 стран, 2 декабря 2026 — Малави', () => {
    expect(reachableFrom(world, 'KAZ')).toHaveLength(135)
    expect(dailyTask(world, 'KAZ', '2026-12-02')).toEqual({ from: 'KAZ', to: 'MWI' }) // 489 % 135 = 84
  })

  it('у острова задания нет', () => {
    expect(dailyTask(graph, 'AUS', '2026-12-02')).toBeNull()
  })

  it('todayLocal — местная дата, а не UTC', () => {
    expect(todayLocal(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
  })
})

describe('режим на время', () => {
  it('каждые полные 10 секунд — минус 50 очков', () => {
    expect(timedScore(1000, 0)).toBe(1000)
    expect(timedScore(1000, 9)).toBe(1000)
    expect(timedScore(1000, 10)).toBe(950)
    expect(timedScore(1000, 65)).toBe(700)
  })

  it('не меньше 100, а за проигрыш — 0', () => {
    expect(timedScore(600, 3600)).toBe(100)
    expect(timedScore(0, 5)).toBe(0)
  })

  it('formatTime', () => {
    expect(formatTime(125)).toBe('2:05')
    expect(formatTime(0)).toBe('0:00')
  })
})

describe('игровая сессия', () => {
  const now = 1_000_000
  const play = (...actions) => actions.reduce((s, a) => sessionReducer(s, { now, ...a }, graph), initialSession)

  it('NEW начинает игру, неверные коды — игнор', () => {
    const s = play({ type: 'NEW', from: 'KAZ', to: 'MNG' })
    expect(s.game.path).toEqual(['KAZ'])
    expect(s.meta).toMatchObject({ id: now, timed: false, endedAt: null })
    expect(sessionReducer(initialSession, { type: 'NEW', from: 'KAZ', to: 'KAZ' }, graph)).toBe(initialSession)
  })

  it('после победы NEW начинает новую игру (START по контракту уже игнорируется)', () => {
    const won = play({ type: 'NEW', from: 'KAZ', to: 'UZB' }, { type: 'MOVE', to: 'UZB' })
    expect(won.game.status).toBe('won')
    const again = sessionReducer(won, { type: 'NEW', from: 'KAZ', to: 'MNG', now: now + 1 }, graph)
    expect(again.game.status).toBe('playing')
  })

  it('итог игры и текст «Поделиться»', () => {
    const s = play({ type: 'NEW', from: 'KAZ', to: 'MNG' }, { type: 'MOVE', to: 'RUS' }, { type: 'MOVE', to: 'MNG' })
    const r = gameResult(s, graph)
    expect(r).toMatchObject({ steps: 2, optimal: 2, score: 1000, status: 'won' })
    expect(shareText(r)).toBe('KAZ → MNG: 2 из 2, 1000 очков')
  })

  it('на время: секунды считаются от старта до конца', () => {
    let s = sessionReducer(initialSession, { type: 'NEW', from: 'KAZ', to: 'UZB', timed: true, now: 0 }, graph)
    s = sessionReducer(s, { type: 'MOVE', to: 'UZB', now: 25_000 }, graph)
    const r = gameResult(s, graph)
    expect(r).toMatchObject({ seconds: 25, score: 900, timed: true })
    expect(shareText(r)).toBe('KAZ → UZB: 1 из 1, 900 очков, за 0:25')
  })

  it('сдался — 0 очков', () => {
    const s = play({ type: 'NEW', from: 'KAZ', to: 'LKA' }, { type: 'GIVE_UP' })
    expect(gameResult(s, graph).score).toBe(0)
    expect(shareText(gameResult(s, graph))).toBe('KAZ → LKA: не дошёл, 0 очков')
  })

  it('проверка сохранённой сессии', () => {
    expect(isSession(initialSession)).toBe(true)
    expect(isSession(play({ type: 'NEW', from: 'KAZ', to: 'MNG' }))).toBe(true)
    expect(isSession('abc')).toBe(false)
    expect(isSession({ game: { status: 'playing', path: 'KAZ', hints: 0 } })).toBe(false)
  })
})

describe('appReducer: история пишется в момент окончания игры', () => {
  const init = { session: initialSession, history: [] }
  const run = (...actions) => actions.reduce((s, a, i) => appReducer(s, { now: i * 1000, ...a }, graph), init)

  it('победа и поражение попадают в историю ровно один раз', () => {
    const s = run({ type: 'NEW', from: 'KAZ', to: 'UZB' }, { type: 'MOVE', to: 'UZB' }, { type: 'UNDO' }, { type: 'HINT' })
    expect(s.history).toHaveLength(1)
    expect(s.history[0]).toMatchObject({ from: 'KAZ', to: 'UZB', status: 'won', score: 1000 })
    const g = run({ type: 'NEW', from: 'KAZ', to: 'MNG' }, { type: 'GIVE_UP' }, { type: 'GIVE_UP' })
    expect(g.history).toHaveLength(1)
    expect(g.history[0].status).toBe('gaveup')
  })

  it('игнорируемое действие — тот же объект состояния', () => {
    const s = run({ type: 'NEW', from: 'KAZ', to: 'MNG' })
    expect(appReducer(s, { type: 'MOVE', to: 'LKA' }, graph)).toBe(s)
    expect(appReducer(init, { type: 'CLEAR_HISTORY' }, graph)).toBe(init)
  })
})

describe('история', () => {
  const entry = (id, score, status = 'won') => ({ id, from: 'KAZ', to: 'MNG', path: ['KAZ'], score, status, date: id })

  it('новые сверху, без повторов, не больше 20', () => {
    let h = []
    for (let i = 1; i <= 25; i++) h = addToHistory(h, entry(i, i))
    expect(h).toHaveLength(20)
    expect(h[0].id).toBe(25)
    expect(addToHistory(h, entry(25, 1))).toHaveLength(20)
  })

  it('лучший результат — только из побед', () => {
    expect(bestResult([entry(1, 500), entry(2, 900), entry(3, 0, 'gaveup'), entry(4, 900)]).id).toBe(2)
    expect(bestResult([entry(1, 0, 'gaveup')])).toBeNull()
  })

  it('мусор из localStorage отбрасывается', () => {
    expect(isHistoryEntry(entry(1, 500))).toBe(true)
    expect(isHistoryEntry({ from: 'KAZ' })).toBe(false)
    expect(isHistoryEntry(null)).toBe(false)
  })
})

describe('самая далёкая пара и схема', () => {
  it('на mini.json — LKA ↔ TKM, 4 границы', () => {
    expect(farthestPair(graph)).toEqual({ from: 'LKA', to: 'TKM', crossings: 4 })
  })

  it('во всём мире — Лесото ↔ Папуа — Новая Гвинея, 18 границ', () => {
    const { best, histogram } = worldStats(world)
    expect(best).toEqual({ from: 'LSO', to: 'PNG', crossings: 18 })
    expect(Math.max(...Object.keys(histogram).map(Number))).toBe(18)
  })

  it('самая далёкая страна от Казахстана в mini.json', () => {
    expect(farthestFrom(graph, 'KAZ')).toEqual({ code: 'LKA', crossings: 3 })
  })

  it('layoutPoints: точки внутри холста, север выше юга', () => {
    const pts = layoutPoints(new Map([['KAZ', [48, 68]], ['LKA', [7, 81]], ['MNG', [46, 105]]]), 600, 300, 20)
    for (const { x, y } of pts.values()) {
      expect(x).toBeGreaterThanOrEqual(20)
      expect(x).toBeLessThanOrEqual(580)
      expect(y).toBeGreaterThanOrEqual(20)
      expect(y).toBeLessThanOrEqual(280)
    }
    expect(pts.get('KAZ').y).toBeLessThan(pts.get('LKA').y)
    expect(layoutPoints(new Map([['KAZ', [48, 68]]]), 600, 300).get('KAZ')).toEqual({ x: 300, y: 150 })
  })
})
