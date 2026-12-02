import { layoutPoints } from '../lib/game.js'
import { countryName } from '../lib/borders.js'

const W = 640
const H = 320

/**
 * Схема пути на SVG по координатам latlng (центр страны).
 * routes: [{ path: ['KAZ', ...], kind: 'mine' | 'best', label }]
 */
export default function PathMap({ routes, byCode, title = 'Схема пути' }) {
  const codes = [...new Set(routes.flatMap((r) => r.path))]
  const points = layoutPoints(new Map(codes.map((c) => [c, byCode.get(c)?.latlng])), W, H, 36)
  if (points.size === 0) return null
  const start = routes[0]?.path[0]
  const finish = routes[0]?.path.at(-1)

  return (
    <figure className="pathmap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        <title>{title}</title>
        <rect width={W} height={H} rx="12" className="map-bg" />
        {routes.map((r) => (
          <polyline
            key={r.kind}
            className={`route route-${r.kind}`}
            points={r.path
              .map((c) => points.get(c))
              .filter(Boolean)
              .map((p) => `${p.x},${p.y}`)
              .join(' ')}
          />
        ))}
        {codes.map((c) => {
          const p = points.get(c)
          if (!p) return null
          const end = c === start || c === finish
          return (
            <g key={c} className={end ? 'node node-end' : 'node'}>
              <circle cx={p.x} cy={p.y} r={end ? 7 : 5}>
                <title>{countryName(byCode.get(c))}</title>
              </circle>
              <text x={p.x + 9} y={p.y - 8}>
                {c}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption>
        {routes.map((r) => (
          <span key={r.kind} className={`legend legend-${r.kind}`}>
            {r.label}
          </span>
        ))}
        <span className="muted small">Точки — центры стран по latlng, проекция «широта/долгота».</span>
      </figcaption>
    </figure>
  )
}
