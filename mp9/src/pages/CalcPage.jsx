import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  gramsToMoles,
  hillFormula,
  massFractions,
  molarMass,
  molesToGrams,
  parseErrorAt,
  parseFormula,
  percentDiff,
  solutionMass,
  unknownElements,
} from '../lib/chem.js'
import { balanceReaction } from '../lib/reactions.js'
import { MASSES } from '../lib/fixtures/masses.js'
import { VARIANT_SUBSTANCES } from '../config.js'
import { useRequest } from '../state/useRequest.js'
import { buildMasses, elementImageUrl, loadElements, lookupNames, lookupPubChemByFormula } from '../api/data.js'
import { useApp } from '../state/AppContext.jsx'
import { fmt } from '../lib/format.js'
import { ErrorBox } from '../components/ui.jsx'

export default function CalcPage() {
  const [searchParams] = useSearchParams()
  const { dispatch } = useApp()
  const { data: elements, error: tableError, retry: retryTable } = useRequest('elements', loadElements)

  // Ссылка на расчёт: /?f=CuSO4·5H2O (бланк) или ?formula=… (старые ссылки и избранное)
  const initialFormula = searchParams.get('f') ?? searchParams.get('formula') ?? 'C9H8O4'
  const [formula, setFormula] = useState(initialFormula)
  const [grams, setGrams] = useState('18')
  const [moles, setMoles] = useState('1')
  const [conc, setConc] = useState('0.1')
  const [volume, setVolume] = useState('0.25')
  const [mOverride, setMOverride] = useState(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [compare, setCompare] = useState({ state: 'idle', data: null, error: null })
  const [left, setLeft] = useState('H2 + O2')
  const [right, setRight] = useState('H2O')
  const [balanced, setBalanced] = useState(null)

  // таблица грузится один раз за сессию; без сети калькулятор работает на локальном наборе масс
  const masses = useMemo(() => (elements ? buildMasses(elements) : MASSES), [elements])
  const counts = useMemo(() => parseFormula(formula), [formula])
  const M = counts ? molarMass(counts, masses) : null
  const fractions = counts ? massFractions(counts, masses) : null
  const hill = counts ? hillFormula(counts) : null
  const unknown = counts ? unknownElements(counts, masses) : []
  // Позиция ошибки разбора для подсветки (средний уровень): индекс в строке без пробелов
  const parseErrAt = counts || !formula.trim() ? null : parseErrorAt(formula)
  const stripped = formula.replace(/\s+/g, '')
  const errPos = parseErrAt == null ? -1 : Math.min(parseErrAt, stripped.length - 1)

  function save() {
    dispatch({ type: 'ADD', formula })
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1500)
  }

  async function runCompare() {
    if (!hill) return
    setCompare({ state: 'loading', data: null, error: null })
    try {
      const data = await lookupPubChemByFormula(hill)
      if (!data) {
        setCompare({ state: 'notfound', data: null, error: null })
        return
      }
      // Список найденных веществ (продвинутый уровень): названия первых CID, всё кэшируется
      const names = await lookupNames(data.cids)
      setCompare({ state: 'done', data: { ...data, names }, error: null })
    } catch (err) {
      setCompare({ state: 'error', data: null, error: err })
    }
  }

  function runBalance() {
    setBalanced({ result: balanceReaction(left, right) })
  }

  return (
    <>
      <section className="panel">
        <h1>Химический калькулятор</h1>
        <p className="muted">
          Разбор формулы, молярная масса, доли элементов, формула Хилла, перевод граммы↔моли и раствор m = C × V × M.
        </p>

        <div className="formula-row">
          <input
            value={formula}
            onChange={(e) => setFormula(e.target.value)}
            placeholder="Например, CuSO4·5H2O"
            aria-label="Формула вещества"
          />
          <button onClick={save} disabled={!counts}>
            {savedFlash ? 'Сохранено ✓' : 'В избранное'}
          </button>
        </div>

        <div className="chips">
          {VARIANT_SUBSTANCES.map((s) => (
            <button key={s.name} onClick={() => setFormula(s.formula)}>
              {s.title} · {s.formula}
            </button>
          ))}
        </div>

        {!formula.trim() && <p className="muted">Введите формулу или выберите вещество выше.</p>}
        {formula.trim() && !counts && (
          <p className="parse-error">
            Не удалось разобрать формулу: <code>{formula}</code>. Ошибка на символе {errPos + 1}:{' '}
            <code>
              {stripped.slice(0, errPos)}
              <mark>{stripped[errPos]}</mark>
              {stripped.slice(errPos + 1)}
            </code>
          </p>
        )}

        {counts && (
          <>
            <div className="big-result">
              <div>
                <div className="muted">Молярная масса</div>
                <div className="value">{fmt(M, ' г/моль', 3)}</div>
              </div>
              <div>
                <div className="muted">Формула Хилла</div>
                <div className="hill-line">
                  <b>{hill}</b>
                </div>
              </div>
            </div>

            {unknown.length > 0 && (
              <p className="parse-error">
                Неизвестные элементы: {unknown.join(', ')}. Их нет в таблице — молярная масса не посчитана.
              </p>
            )}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Элемент</th>
                    <th>Атомов</th>
                    <th>Масса, г/моль</th>
                    <th>Доля, %</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(counts).map(([sym, n]) => (
                    <tr key={sym}>
                      <td>
                        <Link to={`/element/${sym}`}>{sym}</Link>
                      </td>
                      <td>{n}</td>
                      <td>{fmt(masses[sym] != null ? masses[sym] * n : null, '', 3)}</td>
                      <td>{fractions ? fmt(fractions[sym], '', 2) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {M != null && (
              <div className="conv">
                <label>
                  Граммы
                  <input type="number" value={grams} onChange={(e) => setGrams(e.target.value)} />
                </label>
                <span className="arrow">→</span>
                <div>
                  <div className="muted">Моли</div>
                  <b>{fmt(gramsToMoles(Number(grams), M), ' моль', 4)}</b>
                </div>
                <label>
                  Моли
                  <input type="number" value={moles} onChange={(e) => setMoles(e.target.value)} />
                </label>
                <span className="arrow">→</span>
                <div>
                  <div className="muted">Граммы</div>
                  <b>{fmt(molesToGrams(Number(moles), M), ' г', 3)}</b>
                </div>
              </div>
            )}

            <h2>Задача варианта: раствор</h2>
            <p className="muted small">m = C × V × M — масса вещества в растворе заданной концентрации.</p>
            <div className="solution">
              <label>
                Концентрация C, моль/л
                <input type="number" value={conc} onChange={(e) => setConc(e.target.value)} />
              </label>
              <label>
                Объём V, л
                <input type="number" value={volume} onChange={(e) => setVolume(e.target.value)} />
              </label>
              <label>
                Молярная масса M, г/моль
                <input
                  type="number"
                  value={mOverride ?? (M ?? '')}
                  onChange={(e) => setMOverride(e.target.value === '' ? null : Number(e.target.value))}
                />
              </label>
              <div className="result">m = {fmt(solutionMass(Number(conc), Number(volume), Number(mOverride ?? M)), ' г', 3)}</div>
            </div>
          </>
        )}

        {tableError && <ErrorBox error={tableError} onRetry={retryTable} />}
      </section>

      {counts && (
        <section className="panel">
          <h2>Сверка с PubChem</h2>
          <button onClick={runCompare} disabled={compare.state === 'loading'}>
            {compare.state === 'loading' ? 'Ищем…' : 'Сверить с PubChem'}
          </button>
          <p className="muted small">Запрос выполняется только по нажатию кнопки, результат кэшируется в памяти.</p>

          {compare.state === 'notfound' && (
            <p className="parse-error">Вещество не найдено в PubChem. Проверьте формулу или введите английское название.</p>
          )}
          {compare.state === 'error' && <ErrorBox error={compare.error} onRetry={runCompare} />}

          {compare.state === 'done' && compare.data && (
            <>
              <div className="compare">
                <div className="card">
                  <h3>По расчёту</h3>
                  <dl>
                    <dt>Формула</dt>
                    <dd>{formula}</dd>
                    <dt>Формула Хилла</dt>
                    <dd>{hill}</dd>
                    <dt>Молярная масса</dt>
                    <dd>{fmt(M, ' г/моль', 3)}</dd>
                  </dl>
                </div>
                <div className="card">
                  <h3>PubChem, CID {compare.data.cid}</h3>
                  <dl>
                    <dt>Формула</dt>
                    <dd>{compare.data.formula || '—'}</dd>
                    <dt>Молярная масса</dt>
                    <dd>{fmt(compare.data.weight, ' г/моль', 2)}</dd>
                    <dt>IUPAC</dt>
                    <dd>{compare.data.iupac || '—'}</dd>
                  </dl>
                  <img src={elementImageUrl(compare.data.cid)} alt={`Молекула ${compare.data.iupac || formula}`} loading="lazy" />
                </div>
              </div>
              {M != null && (
                <p>
                  Расхождение с PubChem: <b>{fmt(percentDiff(M, compare.data.weight), '', 3)} %</b>. PubChem отдаёт массу
                  строкой («180.16»), поэтому сравнение идёт после приведения к числу.
                </p>
              )}
              <p className="muted small">
                По формуле Хилла в PubChem найдено веществ: <b>{compare.data.count}</b>. Первые IUPAC-названия:
              </p>
              {compare.data.names.length > 0 ? (
                <ul className="found-list">
                  {compare.data.names.map((n) => (
                    <li key={n.cid}>
                      <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${n.cid}`} target="_blank" rel="noreferrer">
                        CID {n.cid}
                      </a>{' '}
                      — {n.iupac || 'название недоступно'}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">Названия для первых CID не получены.</p>
              )}
            </>
          )}
        </section>
      )}

      <section className="panel">
        <h2>Уравнивание реакции</h2>
        <div className="reaction">
          <input value={left} onChange={(e) => setLeft(e.target.value)} aria-label="Реагенты" />
          <span className="eq">→</span>
          <input value={right} onChange={(e) => setRight(e.target.value)} aria-label="Продукты" />
          <button onClick={runBalance}>Уравнять</button>
        </div>
        {balanced === null && (
          <p className="muted small">Коэффициенты целые от 1 до 10. Пример: H2 + O2 → H2O.</p>
        )}
        {balanced?.result && (
          <p className="equation">
            {balanced.result.left.join(' + ')} → {balanced.result.right.join(' + ')}
          </p>
        )}
        {balanced && balanced.result === null && (
          <p className="parse-error">Не удалось уравнять в пределах коэффициентов 1–10.</p>
        )}
      </section>
    </>
  )
}