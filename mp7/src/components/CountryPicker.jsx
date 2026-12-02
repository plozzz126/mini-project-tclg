import { useId, useState } from 'react'
import { countryName } from '../lib/borders.js'
import { Flag } from './ui.jsx'

const norm = (s) => s.toLowerCase().replaceAll('ё', 'е')

/** Выбор страны с поиском по русскому/английскому названию или коду. */
export default function CountryPicker({ label, value, onChange, list, byCode }) {
  const [query, setQuery] = useState('')
  const id = useId()
  const selected = value ? byCode.get(value) : null
  const q = norm(query.trim())
  const matches = q
    ? list
        .filter((c) => norm(countryName(c)).includes(q) || norm(c.name.common).includes(q) || c.cca3.toLowerCase() === q)
        .slice(0, 8)
    : []

  const pick = (code) => {
    onChange(code)
    setQuery('')
  }

  return (
    <div className="picker">
      <label htmlFor={id}>{label}</label>
      <div className="picked">
        {selected ? (
          <>
            <Flag country={selected} size="md" />
            <b>{countryName(selected)}</b> <span className="muted">{selected.cca3}</span>
          </>
        ) : (
          <span className="muted">не выбрана</span>
        )}
      </div>
      <input
        id={id}
        type="search"
        placeholder="Поиск: название или код"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && matches[0] && pick(matches[0].cca3)}
        autoComplete="off"
      />
      {matches.length > 0 && (
        <ul className="matches">
          {matches.map((c) => (
            <li key={c.cca3}>
              <button type="button" onClick={() => pick(c.cca3)}>
                <Flag country={c} />
                {countryName(c)} <span className="muted">{c.cca3}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q && matches.length === 0 && <p className="muted small">Ничего не найдено</p>}
    </div>
  )
}
