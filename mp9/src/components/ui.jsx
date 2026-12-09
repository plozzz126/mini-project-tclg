import { Link } from 'react-router-dom'

export function Loading({ text = 'Загружаем…' }) {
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
      {onRetry && <button onClick={onRetry}>Повторить</button>}
    </div>
  )
}

export function NotFound({ text = 'Такой страницы нет' }) {
  return (
    <section className="status">
      <h1>404</h1>
      <p>{text}</p>
      <Link to="/">К калькулятору</Link>
    </section>
  )
}