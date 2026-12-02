import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSummary } from '../api/data.js'
import { START_CODE } from '../config.js'
import { countryName, crossings } from '../lib/borders.js'
import { BORDERS, formatArea, plural } from '../lib/format.js'
import { CountryLink, DataGate, ErrorBox, Flag, Loading, NotFound } from '../components/ui.jsx'

export default function CountryPage() {
  const { code } = useParams()
  return <DataGate>{(data) => <Country data={data} code={code.toUpperCase()} />}</DataGate>
}

/** Справка из Википедии. Запрос идёт только при открытии страницы страны, ответ кешируется в api/data.js. */
function useSummary(title) {
  const [state, setState] = useState({ title: null, result: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!title) return
    let alive = true
    getSummary(title).then(
      (result) => alive && setState({ title, result, error: null }),
      (error) => alive && setState({ title, result: null, error }),
    )
    return () => {
      alive = false
    }
  }, [title, attempt])

  const retry = useCallback(() => {
    setState({ title: null, result: null, error: null })
    setAttempt((a) => a + 1)
  }, [])

  const current = state.title === title ? state : { title, result: null, error: null }
  return { ...current, loading: !current.result && !current.error, retry }
}

function Country({ data, code }) {
  const { graph, byCode } = data
  const country = byCode.get(code)
  const name = country ? countryName(country) : null
  const summary = useSummary(name)

  if (!country) return <NotFound text={`Страны с кодом «${code}» нет в наборе`} />

  const neighbors = graph.get(code)
  const fromStart = code === START_CODE ? 0 : crossings(graph, START_CODE, code)
  const capitals = country.capital ?? []

  return (
    <section>
      <div className="country-head">
        <Flag country={country} size="lg" />
        <div>
          <h1>{name}</h1>
          <p className="muted">
            {country.name.official} · {code}
          </p>
        </div>
      </div>

      <dl className="facts">
        <dt>{capitals.length > 1 ? 'Столицы' : 'Столица'}</dt>
        <dd>{capitals.length ? capitals.join(', ') : 'нет'}</dd>
        <dt>Часть света</dt>
        <dd>
          {country.region}
          {country.subregion ? ` · ${country.subregion}` : ''}
        </dd>
        <dt>Площадь</dt>
        <dd>{formatArea(country.area)}</dd>
        <dt>Выход к морю</dt>
        <dd>{country.landlocked ? 'нет' : 'есть'}</dd>
        {code !== START_CODE && (
          <>
            <dt>От {countryName(byCode.get(START_CODE))}</dt>
            <dd>{fromStart === null ? 'по суше не добраться' : plural(fromStart, BORDERS)}</dd>
          </>
        )}
      </dl>

      <h2>Соседи по суше ({neighbors.length})</h2>
      {neighbors.length ? (
        <ul className="links">
          {neighbors.map((n) => (
            <li key={n}>
              <CountryLink country={byCode.get(n)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Сухопутных границ нет — сюда не дойти пешком.</p>
      )}

      <div className="toolbar">
        <Link to={`/?from=${code}`}>Играть отсюда</Link>
        {code !== START_CODE && fromStart !== null && <Link to={`/?from=${START_CODE}&to=${code}`}>Играть сюда из {START_CODE}</Link>}
        <Link to={`/near?from=${code}`}>Что рядом</Link>
      </div>

      <h2>Из Википедии</h2>
      <WikiSummary summary={summary} />
    </section>
  )
}

function WikiSummary({ summary }) {
  const { result, error, loading, retry, title } = summary
  if (loading) return <Loading text="Загружаем справку…" />
  if (error) return <ErrorBox error={error} onRetry={retry} />
  if (result.kind === 'missing') return <p className="muted">Статьи «{title}» в русской Википедии нет (ответ 404).</p>
  if (result.kind === 'disambiguation') {
    return (
      <p className="muted">
        «{title}» в Википедии — страница неоднозначности.{' '}
        {result.url && (
          <a href={result.url} target="_blank" rel="noreferrer">
            Выбрать статью на сайте
          </a>
        )}
      </p>
    )
  }
  return (
    <div className="wiki panel">
      {result.thumbnail && <img src={result.thumbnail} alt="" loading="lazy" />}
      <div>
        {result.title !== result.requested && <p className="muted small">Статья называется «{result.title}».</p>}
        <p>{result.extract}</p>
        {result.url && (
          <a href={result.url} target="_blank" rel="noreferrer">
            Читать в Википедии →
          </a>
        )}
      </div>
    </div>
  )
}
