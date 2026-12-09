import { useState } from 'react'
import { Link } from 'react-router-dom'
import { flagUrl } from '../api/data.js'
import { countryName } from '../lib/borders.js'
import { useData } from '../state/DataContext.jsx'

/** Флаг картинкой с flagcdn: эмодзи флагов в Windows не отображаются. */
export function Flag({ country, size = 'sm' }) {
  const [broken, setBroken] = useState(false)
  if (!country?.cca2 || broken) return <span className={`flag flag-${size} flag-empty`} aria-hidden="true" />
  return (
    <img
      className={`flag flag-${size}`}
      src={flagUrl(country.cca2)}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
    />
  )
}

export function CountryLink({ country }) {
  return (
    <Link to={`/country/${country.cca3}`} className="country-link">
      <Flag country={country} />
      {countryName(country)}
    </Link>
  )
}

export function Loading({ text = 'Загрузка…' }) {
  return (
    <p className="status" role="status">
      <span className="spinner" /> {text}
    </p>
  )
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="status error" role="alert">
      <p>Не удалось загрузить данные. {error?.message}</p>
      {onRetry && <button onClick={onRetry}>Повторить</button>}
    </div>
  )
}

export function NotFound({ text = 'Такой страницы нет' }) {
  return (
    <section className="status">
      <h1>404</h1>
      <p>{text}</p>
      <Link to="/">На главную</Link>
    </section>
  )
}

/** Показывает загрузку/ошибку набора стран, а когда он готов — children(data). */
export function DataGate({ children }) {
  const { status, data, error, retry } = useData()
  if (status === 'loading') return <Loading text="Загружаем страны мира (1,4 МБ, один раз за сессию)…" />
  if (status === 'error') return <ErrorBox error={error} onRetry={retry} />
  return children(data)
}

/** Цепочка стран: флаг + код, через стрелки. */
export function PathChips({ path, byCode, highlight }) {
  return (
    <ol className="chips">
      {path.map((code, i) => (
        <li key={`${code}-${i}`} className={highlight?.has(code) ? 'chip on' : 'chip'} title={countryName(byCode.get(code))}>
          <Flag country={byCode.get(code)} />
          {code}
        </li>
      ))}
    </ol>
  )
}
