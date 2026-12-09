import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchPlaces } from '../api/meteo.js'
import { formatKm, plural, PLACES_WORDS } from '../lib/format.js'
import { haversineKm, MAX_PLACES, placeKey } from '../lib/weekend.js'
import { EXAMPLE_PLACES } from '../lib/examples.js'
import { useApp } from '../state/AppContext.jsx'
import { ErrorBox } from '../components/ui.jsx'

export default function PlacesPage() {
  const { home, places, dispatch } = useApp()
  const [query, setQuery] = useState('')
  const [world, setWorld] = useState(false)
  const [search, setSearch] = useState({ status: 'idle', results: [], error: null, query: '' })
  const controllerRef = useRef(null)

  const keys = new Set(places.map(placeKey))
  const full = places.length >= MAX_PLACES

  const runSearch = async (e) => {
    e.preventDefault()
    const name = query.trim()
    if (!name) return
    controllerRef.current?.abort() // новый поиск отменяет старый
    const controller = new AbortController()
    controllerRef.current = controller
    setSearch({ status: 'loading', results: [], error: null, query: name })
    try {
      const results = await searchPlaces(name, { world, signal: controller.signal })
      setSearch({ status: 'done', results, error: null, query: name })
    } catch (error) {
      if (error?.name !== 'AbortError') setSearch({ status: 'error', results: [], error, query: name })
    }
  }

  // одно название — несколько мест: показываем регион, район, страну, высоту и расстояние от дома
  const describe = (p) => [p.region, p.district, p.country].filter(Boolean).join(', ')

  return (
    <section>
      <h1>Места</h1>

      <div className="panel">
        <h2 className="flush">Дом</h2>
        <p>
          <b>{home.name}</b> <span className="muted">{describe(home)}</span> <span className="muted small">({placeKey(home)})</span>
        </p>
        <p className="small muted">От дома считается расстояние. Сделать домом можно любое найденное место.</p>
      </div>

      <form className="search" onSubmit={runSearch}>
        <label htmlFor="q">Найти место</label>
        <div className="search-row">
          <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Например, Медеу или Боровое" autoComplete="off" />
          <button className="primary" type="submit" disabled={!query.trim()}>
            Найти
          </button>
        </div>
        <label className="check">
          <input type="checkbox" checked={world} onChange={(e) => setWorld(e.target.checked)} /> искать не только в Казахстане (например, Иссык-Куль)
        </label>
      </form>

      {search.status === 'loading' && <p className="status">Ищем «{search.query}»…</p>}
      {search.status === 'error' && <ErrorBox error={search.error} />}
      {search.status === 'done' && search.results.length === 0 && <p className="muted">По запросу «{search.query}» ничего не найдено.</p>}
      {search.results.length > 1 && (
        <p className="hint">
          Нашлось {plural(search.results.length, PLACES_WORDS)} с таким названием — выберите нужное по региону и расстоянию от дома.
        </p>
      )}
      {search.results.length > 0 && (
        <ul className="results">
          {search.results.map((p) => {
            const key = placeKey(p)
            return (
              <li key={`${key}-${p.name}`}>
                <div>
                  <b>{p.name}</b> <span className="muted">{describe(p)}</span>
                  <div className="small muted">
                    {key}
                    {p.elevation != null && ` · высота ${Math.round(p.elevation)} м`} · {formatKm(haversineKm(home, p))} от дома
                  </div>
                </div>
                <div className="actions">
                  <button onClick={() => dispatch({ type: 'ADD', place: p })} disabled={keys.has(key) || full}>
                    {keys.has(key) ? 'Уже в списке' : 'Добавить'}
                  </button>
                  <button onClick={() => dispatch({ type: 'SET_HOME', place: p })} disabled={placeKey(home) === key}>
                    Сделать домом
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <h2>
        Мои места ({places.length} из {MAX_PLACES})
      </h2>
      {full && <p className="hint">Мест уже 10 — уберите одно, чтобы добавить новое.</p>}
      {places.length === 0 ? (
        <div className="toolbar">
          <span className="muted">Пока пусто.</span>
          <button onClick={() => EXAMPLE_PLACES.forEach((place) => dispatch({ type: 'ADD', place }))}>Добавить примеры рядом с Алматы</button>
        </div>
      ) : (
        <ul className="results">
          {places.map((p) => (
            <li key={placeKey(p)}>
              <div>
                <Link to={`/place/${placeKey(p)}`}>
                  <b>{p.name}</b>
                </Link>{' '}
                <span className="muted">{describe(p)}</span>
                <div className="small muted">{formatKm(haversineKm(home, p))} от дома</div>
              </div>
              <div className="actions">
                <button onClick={() => dispatch({ type: 'SET_HOME', place: p })} disabled={placeKey(home) === placeKey(p)}>
                  Сделать домом
                </button>
                <button className="danger" onClick={() => dispatch({ type: 'REMOVE', key: placeKey(p) })}>
                  Убрать
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
