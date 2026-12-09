// Web Worker: BFS из каждой страны мира в отдельном потоке — интерфейс не зависает.
import { worldStats } from '../lib/game.js'

self.onmessage = (event) => {
  const graph = new Map(event.data.entries) // Map нельзя переслать как есть — приходит массив пар
  const started = performance.now()
  let lastReport = 0
  const { best, histogram } = worldStats(graph, (done, total) => {
    const now = performance.now()
    if (now - lastReport > 30 || done === total) {
      lastReport = now
      self.postMessage({ type: 'progress', done, total })
    }
  })
  self.postMessage({ type: 'done', best, histogram, ms: Math.round(performance.now() - started) })
}
