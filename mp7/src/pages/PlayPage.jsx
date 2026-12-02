import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { countryName, crossings, shortestPath } from '../lib/borders.js'
import { formatTime, gameResult, shareText, TIME_PENALTY, TIME_STEP, timedScore } from '../lib/game.js'
import { BORDERS, HINTS, MOVES, plural } from '../lib/format.js'
import { useGame } from '../state/GameContext.jsx'
import PathMap from '../components/PathMap.jsx'
import { DataGate, Flag, PathChips } from '../components/ui.jsx'

export default function PlayPage() {
  return <DataGate>{(data) => <Play data={data} />}</DataGate>
}

/** Текущее время, обновляется раз в секунду, пока active. */
function useNow(active) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}

function Play({ data }) {
  const { graph, byCode } = data
  const { session, act } = useGame()
  const { game, meta } = session
  const [hint, setHint] = useState(null) // { at: длина пути, когда спросили, next: код }
  const [confirmGiveUp, setConfirmGiveUp] = useState(false)
  const now = useNow(game.status === 'playing' && Boolean(meta?.timed))

  if (game.status === 'idle') {
    return (
      <section className="status">
        <h1>Игра не начата</h1>
        <Link to="/">Выбрать страны</Link>
      </section>
    )
  }
  if (!graph.has(game.from) || !graph.has(game.to)) {
    return (
      <section className="status">
        <h1>Сохранённая игра не подходит к данным</h1>
        <button onClick={() => act({ type: 'RESET' })}>Сбросить</button>
      </section>
    )
  }
  if (game.status !== 'playing') return <Result data={data} />

  const current = game.path.at(-1)
  const neighbors = graph.get(current)
  const steps = game.path.length - 1
  const optimal = crossings(graph, game.from, game.to)
  const shownHint = hint && hint.at === game.path.length && hint.from === current ? hint.next : null
  const seconds = meta?.timed ? Math.max(0, Math.floor((now - meta.startedAt) / 1000)) : 0

  const askHint = () => {
    const path = shortestPath(graph, current, game.to)
    if (!path || path.length < 2) return
    act({ type: 'HINT' })
    setHint({ at: game.path.length, from: current, next: path[1] })
  }

  const move = (code) => {
    act({ type: 'MOVE', to: code })
    setConfirmGiveUp(false)
  }

  return (
    <section>
      <div className="play-head">
        <h1>
          <Flag country={byCode.get(game.from)} size="md" /> {countryName(byCode.get(game.from))} →{' '}
          <Flag country={byCode.get(game.to)} size="md" /> {countryName(byCode.get(game.to))}
        </h1>
        <p className="stats-line">
          <span>Ходов: {steps}</span>
          <span>Подсказок: {game.hints}</span>
          {optimal !== null ? <span>Оптимум: {plural(optimal, BORDERS)}</span> : <span className="error-text">по суше не добраться</span>}
          {meta?.timed && (
            <span className="timer" aria-live="off">
              ⏱ {formatTime(seconds)} · потолок {timedScore(1000, seconds)} очков
            </span>
          )}
        </p>
        {meta?.timed && <p className="muted small">Режим на время: каждые {TIME_STEP} секунд — минус {TIME_PENALTY} очков.</p>}
      </div>

      <div className="current panel">
        <Flag country={byCode.get(current)} size="lg" />
        <div>
          <p className="muted small">Вы находитесь в</p>
          <h2>{countryName(byCode.get(current))}</h2>
          <Link to={`/country/${current}`} className="small">
            Справка о стране →
          </Link>
        </div>
      </div>

      <h2>Куда пойти? Соседи по суше</h2>
      {neighbors.length === 0 && <p className="muted">У этой страны нет сухопутных соседей.</p>}
      <div className="neighbors">
        {neighbors.map((code) => (
          <button key={code} className={code === shownHint ? 'neighbor hinted' : 'neighbor'} onClick={() => move(code)}>
            <Flag country={byCode.get(code)} />
            <span>{countryName(byCode.get(code))}</span>
            {code === game.to && <span className="tag">цель</span>}
          </button>
        ))}
      </div>
      {shownHint && (
        <p className="hint" role="status">
          💡 Подсказка: следующая страна кратчайшего пути — <b>{countryName(byCode.get(shownHint))}</b>
        </p>
      )}

      <h2>Пройденный путь</h2>
      <PathChips path={game.path} byCode={byCode} />

      <div className="toolbar">
        <button onClick={() => act({ type: 'UNDO' })} disabled={game.path.length <= 1}>
          ↶ Отменить ход
        </button>
        <button onClick={askHint} disabled={Boolean(shownHint) || optimal === null}>
          💡 Подсказка (−100)
        </button>
        {confirmGiveUp ? (
          <>
            <button className="danger" onClick={() => act({ type: 'GIVE_UP' })}>
              Да, сдаюсь
            </button>
            <button onClick={() => setConfirmGiveUp(false)}>Играть дальше</button>
          </>
        ) : (
          <button className="danger" onClick={() => setConfirmGiveUp(true)}>
            🏳 Сдаться
          </button>
        )}
      </div>
    </section>
  )
}

function Result({ data }) {
  const { graph, byCode } = data
  const { session, act } = useGame()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(null)
  const r = gameResult(session, graph)
  const best = shortestPath(graph, r.from, r.to)
  const text = shareText(r)

  const share = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied('ok')
    } catch {
      setCopied('manual') // буфер обмена недоступен — покажем текст для ручного копирования
    }
  }

  return (
    <section>
      <h1>{r.status === 'won' ? '🎉 Вы дошли!' : '🏳 Игра окончена'}</h1>
      <p className="route-line">
        <Flag country={byCode.get(r.from)} size="md" /> {countryName(byCode.get(r.from))} →{' '}
        <Flag country={byCode.get(r.to)} size="md" /> {countryName(byCode.get(r.to))}
      </p>

      <div className="score-box">
        <span className="score">{r.score}</span>
        <span>
          очков
          <br />
          <span className="muted small">
            {r.status === 'won' ? `${plural(r.steps, MOVES)} при оптимуме ${r.optimal}` : 'не дошли до цели'}
            {r.hints > 0 && ` · ${plural(r.hints, HINTS)}`}
            {r.timed && r.seconds != null && ` · время ${formatTime(r.seconds)}`}
          </span>
        </span>
      </div>

      <div className="compare">
        <div>
          <h2>Ваш путь</h2>
          <PathChips path={r.path} byCode={byCode} />
        </div>
        <div>
          <h2>Кратчайший</h2>
          {best ? <PathChips path={best} byCode={byCode} /> : <p className="muted">по суше не добраться</p>}
        </div>
      </div>

      {best && (
        <PathMap
          byCode={byCode}
          routes={[
            { kind: 'best', path: best, label: `Кратчайший (${best.length - 1})` },
            { kind: 'mine', path: r.path, label: `Ваш путь (${r.steps})` },
          ]}
        />
      )}

      <div className="toolbar">
        <button className="primary" onClick={share}>
          📋 Поделиться результатом
        </button>
        <button onClick={() => act({ type: 'NEW', from: r.from, to: r.to, timed: r.timed, daily: r.daily })}>↻ Сыграть ещё раз</button>
        <button
          onClick={() => {
            act({ type: 'RESET' })
            navigate('/')
          }}
        >
          Новая игра
        </button>
        <Link to="/history">История</Link>
      </div>
      {copied === 'ok' && <p className="ok-text">Скопировано: «{text}»</p>}
      {copied === 'manual' && (
        <p>
          Скопируйте вручную: <input readOnly value={text} onFocus={(e) => e.target.select()} size={text.length} />
        </p>
      )}
    </section>
  )
}
