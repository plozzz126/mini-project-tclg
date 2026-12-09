// Задача варианта 1: страница «Рядом» — ползунок 1–6 и список стран в пределах N границ (withinCrossings).
import { useSearchParams } from 'react-router-dom'
import { START_CODE } from '../config.js'
import { countryName, distancesFrom, withinCrossings } from '../lib/borders.js'
import { BORDERS, BORDERS_GEN, COUNTRIES, plural } from '../lib/format.js'
import CountryPicker from '../components/CountryPicker.jsx'
import { CountryLink, DataGate } from '../components/ui.jsx'

export default function NearPage() {
  return <DataGate>{(data) => <Near data={data} />}</DataGate>
}

function Near({ data }) {
  const { graph, byCode, list } = data
  const [params, setParams] = useSearchParams()
  // состояние в адресе: /near?from=KAZ&n=3 — ссылкой можно поделиться, F5 ничего не сбрасывает
  const from = graph.has(params.get('from')?.toUpperCase()) ? params.get('from').toUpperCase() : START_CODE
  const n = Math.min(6, Math.max(1, Number.parseInt(params.get('n'), 10) || 1))
  const update = (next) => setParams({ from, n: String(n), ...next }, { replace: true })

  const codes = withinCrossings(graph, from, n)
  const dist = distancesFrom(graph, from)
  // те же страны, разложенные по «кольцам»: 1 граница, 2 границы, …
  const rings = Array.from({ length: n }, (_, i) => codes.filter((c) => dist.get(c) === i + 1))

  return (
    <section>
      <h1>Рядом</h1>
      <p className="muted">Страны, до которых можно дойти, пересёкши не больше N сухопутных границ.</p>

      <div className="near-controls">
        <CountryPicker label="От страны" value={from} onChange={(code) => update({ from: code })} list={list} byCode={byCode} />
        <label className="slider">
          <span>
            Не больше <b>{plural(n, BORDERS_GEN)}</b>
          </span>
          <input type="range" min="1" max="6" step="1" value={n} onChange={(e) => update({ n: e.target.value })} />
          <span className="muted small">1 — только соседи, 6 — шесть границ</span>
        </label>
      </div>

      <h2>
        {countryName(byCode.get(from))}: {plural(codes.length, COUNTRIES)} не дальше {plural(n, BORDERS_GEN)}
      </h2>
      {codes.length === 0 && <p className="muted">По суше отсюда никуда не дойти.</p>}
      {rings.map((ring, i) =>
        ring.length ? (
          <div key={i} className="ring panel">
            <h3>
              {plural(i + 1, BORDERS)} · {plural(ring.length, COUNTRIES)}
            </h3>
            <ul className="links">
              {ring.map((c) => (
                <li key={c}>
                  <CountryLink country={byCode.get(c)} />
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </section>
  )
}
