import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getLastYear } from '../api/meteo.js'
import { formatDayLong, forecastRange, lastYearISO, todayLocal, weekendDates } from '../lib/dates.js'
import { fmt, formatKm } from '../lib/format.js'
import { activeProfile, PART_NAMES, PROFILE_NAMES, profileRange, validateProfile } from '../lib/profile.js'
import { allDays } from '../lib/rating.js'
import { dayScore, formatSun, haversineKm, placeKey, scoreParts, toDays, verdict, weekendScore } from '../lib/weekend.js'
import { useApp } from '../state/AppContext.jsx'
import { useForecast } from '../state/useForecast.js'
import TempChart from '../components/TempChart.jsx'
import { ErrorBox, Loading, NotFound, ProfilePicker, Score, Verdict } from '../components/ui.jsx'

const KEY_RE = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/

/** Прошлый год для тех же дат (Historical API). Один запрос на место, ответ кешируется. */
function useLastYear(place, dates) {
  const url = place ? `${place.lat},${place.lon}|${dates.join(',')}` : null
  const [state, setState] = useState({ url: null, data: null, error: null })
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    getLastYear(place, dates, { signal: controller.signal }).then(
      (data) => setState({ url, data, error: null }),
      (error) => error?.name !== 'AbortError' && setState({ url, data: null, error }),
    )
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])
  return state.url === url ? state : { url, data: null, error: null }
}

export default function PlacePage() {
  const { key } = useParams()
  const [params] = useSearchParams()
  const { home, places, settings, setSettings, weeksAhead } = useApp()

  const m = KEY_RE.exec(key)
  const inList = places.find((p) => placeKey(p) === key)
  const isHome = placeKey(home) === key
  // место из моего списка, дом или просто точка по координатам из адреса (например, по чужой ссылке)
  const place = inList ?? (isHome ? home : m ? { name: params.get('name') || `Точка ${m[1]}, ${m[2]}`, lat: Number(m[1]), lon: Number(m[2]) } : null)

  const today = todayLocal()
  const weekend = weekendDates(today, weeksAhead)
  // своё место берём из того же запроса, что и рейтинг (тот же ключ кеша — 0 новых запросов)
  const forecast = useForecast(inList ? places : place ? [place] : [], forecastRange(today, weekend))
  const lastYear = useLastYear(place, weekend)

  if (!place || Math.abs(place.lat) > 90 || Math.abs(place.lon) > 180) return <NotFound text={`Неверный адрес места: «${key}»`} />

  const profile = activeProfile(settings.profile, settings.custom)
  const range = profileRange(settings.profile, settings.custom)
  const location = forecast.data?.[inList ? places.indexOf(inList) : 0]
  const days = toDays(location, weekend)
  const series = allDays(location)
  const score = weekendScore(days, profile)
  const km = haversineKm(home, place)

  return (
    <section>
      <p className="small">
        <Link to="/">← К рейтингу</Link>
      </p>
      <h1>{place.name}</h1>
      <p className="muted">
        {[place.region, place.country].filter(Boolean).join(', ')} · {placeKey(place)} · {isHome ? 'это ваш дом' : `${formatKm(km)} от дома (${home.name})`}
        {!inList && !isHome && ' · места нет в вашем списке'}
      </p>

      <div className="controls">
        <div>
          <p className="label">Тип отдыха</p>
          <ProfilePicker value={settings.profile} onChange={(id) => setSettings((s) => ({ ...s, profile: id }))} customOk={validateProfile(settings.custom).ok} />
        </div>
        {forecast.data && (
          <div className="summary">
            <Score value={score} /> <Verdict text={verdict(score, isHome ? 0 : km)} />
            <p className="small muted">
              {PROFILE_NAMES[settings.profile]}: среднее по {weekend.length === 1 ? 'дню' : 'дням'} выходных
            </p>
          </div>
        )}
      </div>

      {forecast.loading && <Loading />}
      {forecast.error && <ErrorBox error={forecast.error} onRetry={forecast.retry} />}
      {forecast.data && (
        <>
          <h2>Температура по дням</h2>
          <TempChart days={series} weekend={weekend} range={range} />

          <h2>Выходные: показатели и разбор оценки</h2>
          {days.length === 0 && <p className="muted">На эти даты в ответе нет дней.</p>}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>День</th>
                  <th className="num">Темп.</th>
                  <th className="num">Осадки</th>
                  <th className="num">Солнце</th>
                  <th className="num">Ветер</th>
                  {Object.values(PART_NAMES).map((n) => (
                    <th key={n} className="num part">
                      {n}
                    </th>
                  ))}
                  <th className="num">Итог</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => {
                  const parts = scoreParts(d, profile)
                  return (
                    <tr key={d.date}>
                      <td>{formatDayLong(d.date)}</td>
                      <td className="num">{fmt(d.tmax, ' °C', 1)}</td>
                      <td className="num">{fmt(d.rainProb, ' %')}</td>
                      <td className="num">{formatSun(d.sunSec)}</td>
                      <td className="num">{fmt(d.windMax, ' км/ч', 1)}</td>
                      {Object.keys(PART_NAMES).map((k) => (
                        <td key={k} className="num part">
                          {parts[k].toFixed(1)}
                        </td>
                      ))}
                      <td className="num">
                        <b>{dayScore(d, profile)}</b>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="small muted">
            Баллы: температура до {typeof profile === 'string' ? 40 : profile.weights.temp} (в диапазоне {range.min}…{range.max} °C, минус за каждый градус вне), осадки до{' '}
            {typeof profile === 'string' ? 30 : profile.weights.rain}, солнце до {typeof profile === 'string' ? 20 : profile.weights.sun} (2 балла за час), ветер до{' '}
            {typeof profile === 'string' ? 10 : profile.weights.wind} (до 20 км/ч — полностью, от 50 — ноль). Итог округляется.
          </p>

          <h2>Сравнение с прошлым годом</h2>
          <LastYear state={lastYear} days={days} />
        </>
      )}
    </section>
  )
}

function LastYear({ state, days }) {
  if (state.error) return <p className="muted">Архив прошлого года не загрузился: {state.error.message}</p>
  if (!state.data) return <Loading text="Загружаем архив прошлого года…" />
  const d = state.data.daily
  const delta = (a, b, digits = 1) => (a === null || typeof b !== 'number' ? '' : ` (${a - b >= 0 ? '+' : ''}${(a - b).toFixed(digits)})`)
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>День</th>
              <th className="num">Темп. сейчас / год назад</th>
              <th className="num">Солнце год назад</th>
              <th className="num">Осадки год назад</th>
              <th className="num">Ветер год назад</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => {
              const i = d.time.indexOf(lastYearISO(day.date))
              const t = d.temperature_2m_max?.[i]
              return (
                <tr key={day.date}>
                  <td>{formatDayLong(day.date)}</td>
                  <td className="num">
                    {fmt(day.tmax, '°', 1)} / {fmt(t, '°', 1)}
                    <span className="muted">{delta(day.tmax, t)}</span>
                  </td>
                  <td className="num">{formatSun(d.sunshine_duration?.[i])}</td>
                  <td className="num">{fmt(d.precipitation_sum?.[i], ' мм', 1)}</td>
                  <td className="num">{fmt(d.wind_speed_10m_max?.[i], ' км/ч', 1)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted">
        Фактическая погода тех же дат год назад (Open-Meteo Historical API). Вероятности осадков в архиве нет — показана сумма осадков в мм.
      </p>
    </>
  )
}
