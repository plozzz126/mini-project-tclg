import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PART_NAMES, validateProfile } from '../lib/profile.js'
import { plural } from '../lib/format.js'
import { dayScore, PROFILES } from '../lib/weekend.js'
import { useApp } from '../state/AppContext.jsx'

const POINTS = ['балл', 'балла', 'баллов']
const SAMPLE = { tmax: 20, rainProb: 30, sunSec: 6 * 3600, windMax: 25 }

/** Свой профиль: диапазон температуры и вес каждой части формулы (сумма — 100). */
export default function ProfilePage() {
  const { settings, setSettings } = useApp()
  const navigate = useNavigate()
  // в форме храним строки — чтобы можно было стереть поле и набрать заново
  const [form, setForm] = useState(() => ({
    min: String(settings.custom.min),
    max: String(settings.custom.max),
    ...Object.fromEntries(Object.entries(settings.custom.weights).map(([k, v]) => [k, String(v)])),
  }))
  const num = (s) => (s.trim() === '' ? Number.NaN : Number(s))
  const draft = {
    min: num(form.min),
    max: num(form.max),
    weights: Object.fromEntries(Object.keys(PART_NAMES).map((k) => [k, num(form[k])])),
  }
  const check = validateProfile(draft)
  const sum = Object.values(draft.weights).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0)
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  const preset = (id) => setForm((f) => ({ ...f, min: String(PROFILES[id].min), max: String(PROFILES[id].max) }))

  const save = () => {
    setSettings((s) => ({ ...s, custom: draft, profile: 'custom' }))
    navigate('/')
  }

  return (
    <section>
      <h1>Свой профиль отдыха</h1>
      <p className="muted">
        Задайте, какая температура для вас комфортна и насколько важна каждая часть оценки. Сумма весов — ровно 100: при весах 40 / 30 / 20 / 10 формула
        совпадает с готовыми профилями.
      </p>

      <fieldset className="panel">
        <legend>Комфортная температура, °C</legend>
        <div className="fields">
          <label>
            от <input type="number" inputMode="numeric" value={form.min} onChange={set('min')} />
          </label>
          <label>
            до <input type="number" inputMode="numeric" value={form.max} onChange={set('max')} />
          </label>
        </div>
        <p className="small">
          Взять диапазон:{' '}
          <button type="button" onClick={() => preset('city')}>
            город 18–26
          </button>{' '}
          <button type="button" onClick={() => preset('mountains')}>
            горы 12–22
          </button>{' '}
          <button type="button" onClick={() => preset('beach')}>
            пляж 26–34
          </button>
        </p>
      </fieldset>

      <fieldset className="panel">
        <legend>Веса частей оценки</legend>
        <div className="fields">
          {Object.entries(PART_NAMES).map(([k, label]) => (
            <label key={k}>
              {label} <input type="number" inputMode="numeric" min="0" max="100" step="1" value={form[k]} onChange={set(k)} />
            </label>
          ))}
        </div>
        <p className={sum === 100 ? 'ok-text' : 'error-text'}>Сумма: {sum} из 100</p>
      </fieldset>

      {!check.ok && (
        <ul className="error-text" role="alert">
          {check.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {check.ok && (
        <p className="panel">
          Пример: день 20 °C, осадки 30 %, 6 ч солнца, ветер 25 км/ч — <b>{plural(dayScore(SAMPLE, draft), POINTS)}</b> (город — {dayScore(SAMPLE, 'city')}, горы — {dayScore(SAMPLE, 'mountains')}).
        </p>
      )}

      <div className="toolbar">
        <button className="primary" onClick={save} disabled={!check.ok}>
          Сохранить и выбрать «Свой»
        </button>
      </div>
    </section>
  )
}
