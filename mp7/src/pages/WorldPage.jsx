import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { countryName, doublyLandlocked, shortestPath } from '../lib/borders.js'
import { BORDERS, plural } from '../lib/format.js'
import PathMap from '../components/PathMap.jsx'
import { CountryLink, DataGate, Flag, PathChips } from '../components/ui.jsx'

export default function WorldPage() {
  return <DataGate>{(data) => <World data={data} />}</DataGate>
}

function World({ data }) {
  const { graph, byCode, countries } = data
  const workerRef = useRef(null)
  const [job, setJob] = useState({ status: 'idle' }) // idle | running | done | error
  const [clicks, setClicks] = useState(0)

  useEffect(() => () => workerRef.current?.terminate(), [])

  const run = () => {
    workerRef.current?.terminate()
    const worker = new Worker(new URL('../workers/farthest.worker.js', import.meta.url), { type: 'module' })
    workerRef.current = worker
    setJob({ status: 'running', done: 0, total: graph.size })
    worker.onmessage = (e) => {
      if (e.data.type === 'progress') setJob({ status: 'running', done: e.data.done, total: e.data.total })
      else {
        setJob({ status: 'done', ...e.data })
        worker.terminate()
      }
    }
    worker.onerror = (e) => {
      setJob({ status: 'error', message: e.message })
      worker.terminate()
    }
    worker.postMessage({ entries: [...graph] })
  }

  const dl = doublyLandlocked(countries)
  const islands = [...graph.values()].filter((n) => n.length === 0).length

  return (
    <section>
      <h1>Мир целиком</h1>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Самая далёкая пара стран</h2>
        <p className="muted">
          Поиск в ширину из каждой из {graph.size} стран — {graph.size} обходов графа. Считается в Web Worker, поэтому
          страница не зависает: попробуйте нажать кнопку-счётчик во время расчёта.
        </p>
        <div className="toolbar">
          <button className="primary" onClick={run} disabled={job.status === 'running'}>
            {job.status === 'done' ? 'Посчитать заново' : 'Найти самую далёкую пару'}
          </button>
          <button onClick={() => setClicks((c) => c + 1)}>Интерфейс живой: {clicks}</button>
          {job.status === 'running' && <span className="pulse" aria-hidden="true" />}
        </div>
        {job.status === 'running' && (
          <div role="status">
            <div className="progress">
              <span style={{ width: `${(100 * job.done) / job.total}%` }} />
            </div>
            <p className="muted small">
              Обработано {job.done} из {job.total}
            </p>
          </div>
        )}
        {job.status === 'error' && <p className="error-text">Ошибка в Web Worker: {job.message}</p>}
        {job.status === 'done' && <FarthestResult job={job} graph={graph} byCode={byCode} />}
      </div>

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Дважды без выхода к морю</h2>
        <p className="muted">Нет выхода к морю ни у страны, ни у всех её соседей.</p>
        <ul className="links">
          {dl.map((c) => (
            <li key={c}>
              <CountryLink country={byCode.get(c)} />
            </li>
          ))}
        </ul>
      </div>

      <p className="muted">
        Стран без сухопутных границ: {islands}. Начать игру можно на <Link to="/">главной</Link>.
      </p>
    </section>
  )
}

function FarthestResult({ job, graph, byCode }) {
  const { best, histogram, ms } = job
  if (!best) return <p className="muted">Связанных пар нет.</p>
  const path = shortestPath(graph, best.from, best.to)
  const max = Math.max(...Object.values(histogram))
  const pairs = Object.values(histogram).reduce((a, b) => a + b, 0)

  return (
    <>
      <p className="route-line big">
        <Flag country={byCode.get(best.from)} size="md" /> <b>{countryName(byCode.get(best.from))}</b> ↔{' '}
        <Flag country={byCode.get(best.to)} size="md" /> <b>{countryName(byCode.get(best.to))}</b> — {plural(best.crossings, BORDERS)}
      </p>
      <p className="muted small">Посчитано за {ms} мс.</p>
      <PathChips path={path} byCode={byCode} />
      <PathMap byCode={byCode} routes={[{ kind: 'best', path, label: 'Кратчайший путь между ними' }]} title="Путь между самыми далёкими странами" />
      <h3>Сколько пар стран на каком расстоянии ({pairs} пар, связанных по суше)</h3>
      <ul className="bars">
        {Object.entries(histogram).map(([d, count]) => (
          <li key={d}>
            <span>{d}</span>
            <span className="bar" style={{ width: `${(100 * count) / max}%` }} />
            <b>{count}</b>
          </li>
        ))}
      </ul>
    </>
  )
}
