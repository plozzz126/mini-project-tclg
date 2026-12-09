import { Link, useParams } from 'react-router-dom'
import { ErrorBox, Loading, NotFound } from '../components/ui.jsx'
import { loadElements } from '../api/data.js'
import { useRequest } from '../state/useRequest.js'

export default function ElementPage() {
  const { symbol } = useParams()
  const { data: elements, loading, error, retry } = useRequest('elements', loadElements)

  if (loading) return <Loading text="Загружаем таблицу элементов…" />
  if (error) return <ErrorBox error={error} onRetry={retry} />

  const el = elements.find((e) => e.symbol === symbol)
  if (!el) return <NotFound text={`Элемент с символом «${symbol}» не найден`} />

  return (
    <section className="panel">
      <div className="element-head">
        <div className={`element-symbol ${el.class}`} aria-hidden="true">
          {el.symbol}
        </div>
        <div>
          <h1>{el.name}</h1>
          <p className="muted">
            Номер {el.number} · {el.category}
          </p>
        </div>
      </div>

      <dl className="element-facts">
        <div>
          <dt>Символ</dt>
          <dd>{el.symbol}</dd>
        </div>
        <div>
          <dt>Порядковый номер</dt>
          <dd>{el.number}</dd>
        </div>
        <div>
          <dt>Атомная масса</dt>
          <dd>{el.mass}</dd>
        </div>
        <div>
          <dt>Категория</dt>
          <dd>{el.category}</dd>
        </div>
      </dl>

      {el.number >= 104 && (
        <p className="note-box">
          У элементов 104–119 в данных хранится не точная атомная масса, а массовое число самого стабильного изотопа,
          поэтому значения целые.
          {el.number === 119 && ' Элемент 119 (временный символ Uue) ещё не открыт — это зарезервированная позиция.'}
        </p>
      )}

      {el.summary && <p>{el.summary}</p>}

      <Link to="/table">← К таблице</Link>
    </section>
  )
}