import { PeriodicTable } from '../components/PeriodicTable.jsx'
import { ErrorBox, Loading } from '../components/ui.jsx'
import { loadElements } from '../api/data.js'
import { useRequest } from '../state/useRequest.js'

export default function TablePage() {
  const { data: elements, loading, error, retry } = useRequest('elements', loadElements)

  if (loading) return <Loading text="Загружаем таблицу элементов…" />
  if (error) return <ErrorBox error={error} onRetry={retry} />

  return (
    <section className="panel">
      <h1>Периодическая таблица</h1>
      <p className="muted">
        118 элементов и временный символ 119-го — он ещё не открыт. Лантаноиды и актиноиды вынесены отдельными
        строками снизу. Клик по элементу открывает его карточку.
      </p>
      <PeriodicTable elements={elements} />
    </section>
  )
}