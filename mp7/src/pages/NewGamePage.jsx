import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { START_CODE, VARIANT } from '../config.js'
import { countryName, crossings } from '../lib/borders.js'
import { dailyTask, reachableFrom, todayLocal } from '../lib/game.js'
import { BORDERS, MOVES, plural } from '../lib/format.js'
import { useGame } from '../state/GameContext.jsx'
import CountryPicker from '../components/CountryPicker.jsx'
import { DataGate, Flag } from '../components/ui.jsx'

export default function NewGamePage() {
  return <DataGate>{(data) => <NewGame data={data} />}</DataGate>
}

function NewGame({ data }) {
  const { graph, byCode, list } = data
  const [params] = useSearchParams()
  const fromParam = params.get('from')?.toUpperCase()
  const toParam = params.get('to')?.toUpperCase()
  const [from, setFrom] = useState(graph.has(fromParam) ? fromParam : START_CODE)
  const [to, setTo] = useState(graph.has(toParam) ? toParam : null)
  const [timed, setTimed] = useState(false)
  const { session, act } = useGame()
  const navigate = useNavigate()

  const today = todayLocal()
  const daily = dailyTask(graph, START_CODE, today)
  const optimal = from && to && from !== to ? crossings(graph, from, to) : null
  const unreachable = from && to && from !== to && optimal === null
  const current = session.game.status === 'playing' ? session.game : null

  const start = (f, t, dailyDate = null) => {
    act({ type: 'NEW', from: f, to: t, timed, daily: dailyDate })
    navigate('/play')
  }

  const randomTarget = () => {
    const options = reachableFrom(graph, from)
    if (options.length) setTo(options[Math.floor(Math.random() * options.length)])
  }

  return (
    <section>
      <h1>Новая игра</h1>
      <p className="muted">
        Дойдите от одной страны до другой, каждый ход переходя только в соседнюю страну по суше. Чем ближе к кратчайшему
        маршруту — тем больше очков.
      </p>

      {current && (
        <div className="banner">
          Есть незаконченная игра {current.from} → {current.to} ({plural(current.path.length - 1, MOVES)}).{' '}
          <Link to="/play">Продолжить</Link>
        </div>
      )}

      {daily && (
        <div className="panel daily">
          <div>
            <h2>Задание дня · {today}</h2>
            <p className="route-line">
              <Flag country={byCode.get(daily.from)} size="md" /> {countryName(byCode.get(daily.from))} →{' '}
              <Flag country={byCode.get(daily.to)} size="md" /> {countryName(byCode.get(daily.to))}
            </p>
            <p className="muted small">
              Вариант {VARIANT}: старт из {countryName(byCode.get(START_CODE))}, цель одна на всех в этот день.
            </p>
          </div>
          <button className="primary" onClick={() => start(daily.from, daily.to, today)}>
            Играть задание дня
          </button>
        </div>
      )}

      <div className="pickers">
        <CountryPicker label="Откуда" value={from} onChange={setFrom} list={list} byCode={byCode} />
        <button className="swap" title="Поменять местами" aria-label="Поменять местами" onClick={() => (setFrom(to), setTo(from))} disabled={!to}>
          ⇄
        </button>
        <CountryPicker label="Куда" value={to} onChange={setTo} list={list} byCode={byCode} />
      </div>

      <div className="toolbar">
        <button onClick={randomTarget} disabled={!from}>
          🎲 Случайная цель
        </button>
        <label className="check">
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> Режим на время (−50 очков каждые
          10 с)
        </label>
      </div>

      {from && to && from === to && <p className="error-text">Выберите две разные страны.</p>}
      {unreachable && (
        <p className="error-text big" role="alert">
          🌊 {countryName(byCode.get(from))} → {countryName(byCode.get(to))}: по суше не добраться, игра невозможна.
        </p>
      )}
      {optimal !== null && (
        <p className="ok-text">Маршрут существует: кратчайший путь — {plural(optimal, BORDERS)}.</p>
      )}

      <button className="primary big" disabled={optimal === null} onClick={() => start(from, to)}>
        Начать игру
      </button>
    </section>
  )
}
