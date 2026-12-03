import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { formatDay, formatDayLong, forecastRange, todayLocal, weekendDates } from '../lib/dates.js'
import { fmt, formatClock, formatKm, plural, PLACES_WORDS } from '../lib/format.js'
import { activeProfile, profileRange, validateProfile } from '../lib/profile.js'
import { buildRating } from '../lib/rating.js'
import { decodeSelection, encodeSelection } from '../lib/share.js'
import { formatSun, placeKey } from '../lib/weekend.js'
import { EXAMPLE_PLACES } from '../lib/examples.js'
import { useApp } from '../state/AppContext.jsx'
import { useForecast } from '../state/useForecast.js'
import { ErrorBox, Loading, ProfilePicker, Score, Verdict } from '../components/ui.jsx'

const WEEK_OPTIONS = ['Эти выходные', 'Через неделю', 'Через 2 недели']

export default function RatingPage() {
  const app = useApp()
  const { home, places, dispatch, settings, setSettings, weeksAhead, setWeeksAhead } = app
  const location = useLocation()
  const navigate = useNavigate()
  const shared = useMemo(() => decodeSelection(location.search), [location.search])
  const [copied, setCopied] = useState(null)

  // по ссылке ?places=… показываем чужую подборку, иначе — свои места
  const viewPlaces = shared ? shared.places : places
  const viewHome = shared?.home ?? home
  const sharedCustom = shared && typeof shared.profile === 'object' && shared.profile ? shared.profile : null
  const choice = shared ? (sharedCustom ? 'custom' : (shared.profile ?? settings.profile)) : settings.profile
  const profile = sharedCustom ?? activeProfile(choice, settings.custom)
  const range = sharedCustom ? { min: sharedCustom.min, max: sharedCustom.max } : profileRange(choice, settings.custom)

  const today = todayLocal()
  const weekend = weekendDates(today, weeksAhead)
  const forecast = useForecast(viewPlaces, forecastRange(today, weekend))
  // смена профиля — только пересчёт, без запроса: данные те же
  const rows = forecast.data ? buildRating({ places: viewPlaces, home: viewHome, data: forecast.data, weekend, profile }) : []

  const setChoice = (id) => {
    if (shared) {
      const p = id === 'custom' ? settings.custom : id
      navigate({ search: '?' + encodeSelection({ home: viewHome, places: viewPlaces, profile: p }) }, { replace: true })
    } else setSettings((s) => ({ ...s, profile: id }))
  }

  const shareLink = `${window.location.origin}${import.meta.env.BASE_URL}?${encodeSelection({
    home: viewHome,
    places: viewPlaces,
    profile: choice === 'custom' ? profile : choice,
  })}`

  const share = async () => {
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied('ok')
    } catch {
      setCopied('manual')
    }
  }

  const saveShared = () => {
    for (const p of places) dispatch({ type: 'REMOVE', key: placeKey(p) })
    for (const p of shared.places) dispatch({ type: 'ADD', place: p })
    if (shared.home) dispatch({ type: 'SET_HOME', place: shared.home })
    setSettings((s) => (sharedCustom ? { ...s, profile: 'custom', custom: sharedCustom } : { ...s, profile: choice }))
    navigate('/', { replace: true })
  }

  return (
    <section>
      <h1>Куда поехать на выходные</h1>
      {shared && (
        <div className="banner">
          <b>Подборка по ссылке:</b> {plural(shared.places.length, PLACES_WORDS)}, дом — {viewHome.name}.{' '}
          <button onClick={saveShared}>Сохранить как мои места</button> <Link to="/">Мои места</Link>
        </div>
      )}

      <div className="controls">
        <div>
          <p className="label">Выходные</p>
          <div className="seg" role="group" aria-label="Какие выходные">
            {WEEK_OPTIONS.map((label, i) => (
              <button key={label} className={weeksAhead === i ? 'on' : undefined} aria-pressed={weeksAhead === i} onClick={() => setWeeksAhead(i)}>
                {label}
              </button>
            ))}
          </div>
          <p className="dates">{weekend.map(formatDayLong).join(' и ')}</p>
        </div>
        <div>
          <p className="label">Тип отдыха</p>
          <ProfilePicker value={choice} onChange={setChoice} customOk={validateProfile(settings.custom).ok} />
          <p className="small muted">
            Комфорт: {range.min}…{range.max} °C · <Link to="/profile">настроить свой</Link>
          </p>
        </div>
      </div>

      <p className="muted">
        Дом: <b>{viewHome.name}</b> — расстояние считается от него. <Link to="/places">Изменить места и дом</Link>
      </p>

      {viewPlaces.length === 0 ? (
        <div className="panel empty">
          <h2>Добавьте места</h2>
          <p>Выберите до 10 мест, куда можно поехать, — приложение сравнит прогноз для всех сразу.</p>
          <div className="toolbar">
            <Link className="button primary" to="/places">
              Найти места
            </Link>
            <button onClick={() => EXAMPLE_PLACES.forEach((place) => dispatch({ type: 'ADD', place }))}>Добавить примеры рядом с Алматы</button>
          </div>
        </div>
      ) : (
        <>
          {forecast.loading && <Loading />}
          {forecast.error && <ErrorBox error={forecast.error} onRetry={forecast.retry} />}
          {forecast.data && (
            <>
              <div className="table-wrap">
                <table className="rating">
                  <thead>
                    <tr>
                      <th className="num">#</th>
                      <th>Место</th>
                      <th>Оценка</th>
                      <th className="num">От дома</th>
                      <th>Вердикт</th>
                      {weekend.map((d) => (
                        <th key={d}>{formatDay(d)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.key}>
                        <td className="num">{i + 1}</td>
                        <td>
                          <Link to={`/place/${r.key}?name=${encodeURIComponent(r.name)}`}>{r.name}</Link>
                          {r.place.region && <div className="small muted">{r.place.region}</div>}
                        </td>
                        <td>
                          <Score value={r.score} />
                        </td>
                        <td className="num">{formatKm(r.km)}</td>
                        <td>
                          <Verdict text={r.verdict} />
                        </td>
                        {weekend.map((date) => (
                          <td key={date}>
                            <DayCell day={r.days.find((d) => d.date === date)} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="small muted">
                Прогноз Open-Meteo получен в {formatClock(forecast.savedAt)}
                {forecast.fromCache ? ' — из кеша, без нового запроса' : ''}. Обновляется не чаще раза в 30 минут.
              </p>
            </>
          )}
          <div className="toolbar">
            <button onClick={share}>🔗 Ссылка на эту подборку</button>
            {copied === 'ok' && <span className="ok-text">Ссылка скопирована</span>}
            {copied === 'manual' && <input readOnly value={shareLink} onFocus={(e) => e.target.select()} aria-label="Ссылка на подборку" />}
          </div>
        </>
      )}
    </section>
  )
}

function DayCell({ day }) {
  if (!day) return <span className="muted">нет данных</span>
  return (
    <span className="daycell">
      <b>{fmt(day.tmax, ' °C', 1)}</b>
      <span>💧 {fmt(day.rainProb, ' %')}</span>
      <span>☀ {formatSun(day.sunSec)}</span>
      <span>💨 {fmt(day.windMax, ' км/ч')}</span>
    </span>
  )
}
