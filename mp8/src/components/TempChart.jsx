// Задача варианта 1: график максимальной температуры по дням для выбранного места. Чистый SVG, без библиотек.
import { formatDay } from '../lib/dates.js'

const W = 640
const H = 260
const PAD = { top: 26, right: 18, bottom: 40, left: 40 }

/** Шаг сетки по температуре: 2, 5 или 10 градусов — чтобы линий было 4–8. */
function niceStep(span) {
  return span <= 12 ? 2 : span <= 30 ? 5 : 10
}

export default function TempChart({ days, weekend, range }) {
  const values = days.map((d) => d.tmax).filter((v) => v !== null)
  if (values.length === 0) return <p className="muted">Нет данных о температуре.</p>

  const lo = Math.floor(Math.min(...values, range.min) - 2)
  const hi = Math.ceil(Math.max(...values, range.max) + 2)
  const step = niceStep(hi - lo)
  const yMin = Math.floor(lo / step) * step
  const yMax = Math.ceil(hi / step) * step
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  const x = (i) => PAD.left + (days.length === 1 ? innerW / 2 : (i * innerW) / (days.length - 1))
  const y = (t) => PAD.top + ((yMax - t) / (yMax - yMin)) * innerH
  const colW = days.length > 1 ? innerW / (days.length - 1) : innerW

  // линия рвётся на днях без данных (null)
  const segments = []
  let current = []
  days.forEach((d, i) => {
    if (d.tmax === null) {
      if (current.length) segments.push(current)
      current = []
    } else current.push(`${x(i).toFixed(1)},${y(d.tmax).toFixed(1)}`)
  })
  if (current.length) segments.push(current)

  const ticks = []
  for (let t = yMin; t <= yMax; t += step) ticks.push(t)
  const weekendSet = new Set(weekend)
  const bandTop = y(Math.min(range.max, yMax))
  const bandBottom = y(Math.max(range.min, yMin))
  const summary = days.map((d) => `${formatDay(d.date)}: ${d.tmax === null ? 'нет данных' : `${d.tmax} °C`}`).join('; ')

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Максимальная температура по дням. ${summary}`}>
        {days.map((d, i) =>
          weekendSet.has(d.date) ? <rect key={`w${d.date}`} className="weekend-col" x={x(i) - colW / 2} y={PAD.top - 18} width={colW} height={innerH + 18} rx="6" /> : null,
        )}
        {bandBottom > bandTop && <rect className="comfort" x={PAD.left} y={bandTop} width={innerW} height={bandBottom - bandTop} />}
        {ticks.map((t) => (
          <g key={t} className={t === 0 ? 'tick zero' : 'tick'}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end">
              {t}°
            </text>
          </g>
        ))}
        {segments.map((pts, i) => (
          <polyline key={i} className="temp-line" points={pts.join(' ')} />
        ))}
        {days.map((d, i) => (
          <g key={d.date} className={weekendSet.has(d.date) ? 'pt pt-weekend' : 'pt'}>
            {d.tmax !== null && (
              <>
                <circle cx={x(i)} cy={y(d.tmax)} r={weekendSet.has(d.date) ? 5.5 : 4} />
                <text x={x(i)} y={y(d.tmax) - 10} textAnchor="middle">
                  {Math.round(d.tmax)}°
                </text>
              </>
            )}
            <text className="day" x={x(i)} y={H - PAD.bottom + 18} textAnchor="middle">
              {formatDay(d.date).split(',')[0]}
            </text>
            <text className="day muted-text" x={x(i)} y={H - PAD.bottom + 32} textAnchor="middle">
              {Number(d.date.slice(8))}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        <span className="legend legend-line">максимум температуры, °C</span>
        <span className="legend legend-band">
          комфорт профиля {range.min}…{range.max} °C
        </span>
        <span className="legend legend-weekend">выходные</span>
      </figcaption>
    </figure>
  )
}
