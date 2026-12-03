import { Link } from 'react-router-dom'
import { PROFILE_NAMES } from '../lib/profile.js'

export function Loading({ text = 'Загружаем прогноз…' }) {
  return (
    <p className="status" role="status">
      <span className="spinner" /> {text}
    </p>
  )
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="status error" role="alert">
      <p>{error?.message ?? 'Что-то пошло не так.'}</p>
      {error?.reason && <p className="small muted">Ответ Open-Meteo: {error.reason}</p>}
      {onRetry && <button onClick={onRetry}>Повторить</button>}
    </div>
  )
}

export function NotFound({ text = 'Такой страницы нет' }) {
  return (
    <section className="status">
      <h1>404</h1>
      <p>{text}</p>
      <Link to="/">К рейтингу</Link>
    </section>
  )
}

/** Переключатель профиля: Город / Горы / Пляж / Свой. */
export function ProfilePicker({ value, onChange, customOk = true }) {
  return (
    <div className="seg" role="group" aria-label="Тип отдыха">
      {Object.entries(PROFILE_NAMES).map(([id, label]) => (
        <button
          key={id}
          className={value === id ? 'on' : undefined}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          disabled={id === 'custom' && !customOk}
          title={id === 'custom' && !customOk ? 'Сначала настройте свой профиль' : undefined}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

const VERDICT_CLASS = { 'Едем!': 'go', Можно: 'ok', 'Лучше дома': 'home', 'Далеко ради такой погоды': 'far' }

export function Verdict({ text }) {
  return <span className={`verdict v-${VERDICT_CLASS[text] ?? 'home'}`}>{text}</span>
}

/** Оценка числом и полоской 0–100. */
export function Score({ value }) {
  return (
    <span className="score">
      <b>{value}</b>
      <span className="bar" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </span>
    </span>
  )
}
