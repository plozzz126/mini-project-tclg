import { Link } from 'react-router-dom'
import { countryName } from '../lib/borders.js'
import { bestResult, formatTime, HISTORY_LIMIT } from '../lib/game.js'
import { formatDate } from '../lib/format.js'
import { useGame } from '../state/GameContext.jsx'
import { DataGate, Flag } from '../components/ui.jsx'

export default function HistoryPage() {
  return <DataGate>{(data) => <History data={data} />}</DataGate>
}

function History({ data }) {
  const { byCode } = data
  const { history, act } = useGame()
  const best = bestResult(history)
  const name = (code) => countryName(byCode.get(code)) ?? code

  return (
    <section>
      <h1>История игр</h1>
      <p className="muted">Последние {HISTORY_LIMIT} игр хранятся в этом браузере (localStorage).</p>

      {best ? (
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>🏆 Лучший результат: {best.score} очков</h2>
          <p className="route-line">
            <Flag country={byCode.get(best.from)} /> {name(best.from)} → <Flag country={byCode.get(best.to)} /> {name(best.to)}
            <span className="muted small">
              · {best.steps} из {best.optimal} · {formatDate(best.date)}
            </span>
          </p>
        </div>
      ) : (
        history.length > 0 && <p className="muted">Побед пока нет.</p>
      )}

      {history.length === 0 ? (
        <p>
          Пока пусто. <Link to="/">Сыграйте первую игру</Link>.
        </p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Когда</th>
                  <th>Маршрут</th>
                  <th className="num">Ходы / оптимум</th>
                  <th className="num">Подсказки</th>
                  <th className="num">Время</th>
                  <th className="num">Очки</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className={best && h.id === best.id ? 'best-row' : undefined}>
                    <td>
                      {formatDate(h.date)}
                      {h.daily && <div className="muted small">задание дня</div>}
                    </td>
                    <td>
                      {name(h.from)} → {name(h.to)}
                      {h.status === 'gaveup' && <div className="error-text small">сдался</div>}
                    </td>
                    <td className="num">
                      {h.steps} / {h.optimal ?? '—'}
                    </td>
                    <td className="num">{h.hints}</td>
                    <td className="num">{h.timed && h.seconds != null ? formatTime(h.seconds) : '—'}</td>
                    <td className="num">
                      <b>{h.score}</b>
                    </td>
                    <td>
                      <Link to={`/?from=${h.from}&to=${h.to}`}>Ещё раз</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="toolbar">
            <button className="danger" onClick={() => act({ type: 'CLEAR_HISTORY' })}>
              Очистить историю
            </button>
          </div>
        </>
      )}
    </section>
  )
}
