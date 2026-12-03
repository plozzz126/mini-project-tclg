import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Загрузка по ключу. Сменился ключ — старый запрос отменяется (AbortController), уходит новый.
 * Тот же ключ — запрос переиспользуется: в режиме разработки React (StrictMode) запускает эффект
 * дважды, и без этого в Network было бы 2 запроса вместо 1 (первый — отменённый).
 * При уходе со страницы запрос не отменяется: он доработает и попадёт в кеш.
 */
export function useRequest(key, run) {
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [attempt, setAttempt] = useState(0)
  const jobRef = useRef(null)

  useEffect(() => {
    if (!key) return
    let job = jobRef.current
    if (!job || job.key !== key || job.attempt !== attempt) {
      job?.controller.abort() // ключ другой — старый запрос устарел
      const controller = new AbortController()
      job = { key, attempt, controller, promise: run(controller.signal) }
      jobRef.current = job
    }
    let alive = true
    job.promise.then(
      (data) => alive && setState({ key, data, error: null }),
      (error) => alive && error?.name !== 'AbortError' && setState({ key, data: null, error }),
    )
    return () => {
      alive = false
    }
    // run описывается ключом key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  const retry = useCallback(() => {
    setState({ key: null, data: null, error: null })
    setAttempt((a) => a + 1)
  }, [])

  const current = state.key === key ? state : { key, data: null, error: null }
  return { ...current, loading: Boolean(key) && !current.data && !current.error, retry }
}
