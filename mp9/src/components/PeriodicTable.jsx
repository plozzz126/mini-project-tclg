import { useNavigate } from 'react-router-dom'

const LEGEND = [
  ['k-alkali', 'Щелочные металлы'],
  ['k-alkaline', 'Щелочноземельные металлы'],
  ['k-transition', 'Переходные металлы'],
  ['k-post', 'Постпереходные металлы'],
  ['k-metalloid', 'Полуметаллы'],
  ['k-nonmetal', 'Неметаллы'],
  ['k-noble', 'Благородные газы'],
  ['k-lanthanide', 'Лантаноиды'],
  ['k-actinide', 'Актиниды'],
  ['k-unknown', 'Неизвестные / предсказанные'],
]

/**
 * Периодическая таблица: 18 колонок по xpos, 10 строк по ypos.
 * Лантаноиды (ypos 9) и актиноиды (ypos 10) — отдельными строками снизу.
 * highlight — множество символов текущей формулы.
 */
export function PeriodicTable({ elements, highlight = new Set(), onPick }) {
  const navigate = useNavigate()
  return (
    <div className="ptable-wrap">
      <div className="ptable" role="grid" aria-label="Периодическая таблица">
        {elements.map((e) => (
          <button
            key={e.symbol}
            type="button"
            role="gridcell"
            className={`cell ${e.class}${highlight.has(e.symbol) ? ' on' : ''}${e.number === 119 ? ' unknown' : ''}`}
            style={{ gridColumnStart: e.xpos, gridRowStart: e.ypos }}
            title={e.number === 119 ? `${e.name} — элемент ещё не открыт` : `${e.name} · ${e.category}`}
            onClick={() => {
              if (onPick) onPick(e)
              else navigate(`/element/${e.symbol}`)
            }}
          >
            <span className="z">{e.number}</span>
            <span className="sym">{e.symbol}</span>
            <span className="m">{typeof e.mass === 'number' ? e.mass : '—'}</span>
          </button>
        ))}
      </div>
      <div className="cat-legend" aria-label="Легенда категорий">
        {LEGEND.map(([cls, label]) => (
          <span key={cls}>
            <i className={cls} aria-hidden="true" /> {label}
          </span>
        ))}
      </div>
    </div>
  )
}