import { useNavigate } from 'react-router-dom'
import { plural } from '../lib/format.js'
import { useApp } from '../state/AppContext.jsx'

export default function SavedPage() {
  const { saved, dispatch } = useApp()
  const navigate = useNavigate()

  return (
    <section className="panel">
      <h1>Избранное</h1>
      <p className="muted">
        {saved.length === 0
          ? 'Пока ничего не сохранено'
          : `${plural(saved.length, ['сохранённая формула', 'сохранённые формулы', 'сохранённых формул'])} · максимум 20`}
      </p>

      {saved.length > 0 && (
        <>
          <ul className="saved-list">
            {saved.map((item) => (
              <li key={item.hill}>
                <div>
                  <div className="formula">{item.formula}</div>
                  <div className="muted small">формула Хилла: {item.hill}</div>
                </div>
                <div className="actions">
                  <button type="button" onClick={() => navigate(`/?formula=${encodeURIComponent(item.formula)}`)}>
                    Открыть
                  </button>
                  <button type="button" onClick={() => dispatch({ type: 'REMOVE', hill: item.hill })}>
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => dispatch({ type: 'CLEAR' })}>
            Очистить всё
          </button>
        </>
      )}
    </section>
  )
}