import { describe, expect, it } from 'vitest'
import {
  parseFormula,
  parseErrorAt,
  unknownElements,
  molarMass,
  massFractions,
  hillFormula,
  sameComposition,
  gramsToMoles,
  molesToGrams,
  percentDiff,
  solutionMass,
  savedReducer,
  initialSaved,
  MAX_SAVED,
} from './chem.js'
import { MASSES } from './fixtures/masses.js'

describe('parseFormula', () => {
  it('пример из контракта: K4[Fe(CN)6] → {K:4, Fe:1, C:6, N:6}', () => {
    expect(parseFormula('K4[Fe(CN)6]')).toEqual({ K: 4, Fe: 1, C: 6, N: 6 })
  })

  it('пример из контракта: CuSO4·5H2O → {Cu:1, S:1, O:9, H:10}', () => {
    expect(parseFormula('CuSO4·5H2O')).toEqual({ Cu: 1, S: 1, O: 9, H: 10 })
  })

  it('пример из контракта: H2O) → null', () => {
    expect(parseFormula('H2O)')).toBeNull()
  })

  it('простая формула без скобок: H2O → {H:2, O:1}', () => {
    expect(parseFormula('H2O')).toEqual({ H: 2, O: 1 })
  })

  it('элемент без индекса считается за 1: NaCl → {Na:1, Cl:1}', () => {
    expect(parseFormula('NaCl')).toEqual({ Na: 1, Cl: 1 })
  })

  it('повторяющийся элемент суммируется: CH3COOH → {C:2, H:4, O:2}', () => {
    expect(parseFormula('CH3COOH')).toEqual({ C: 2, H: 4, O: 2 })
  })

  it('скобки с множителем: Ca(OH)2 → {Ca:1, O:2, H:2}', () => {
    expect(parseFormula('Ca(OH)2')).toEqual({ Ca: 1, O: 2, H: 2 })
  })

  it('вложенные скобки: Mg(NO3)2 → {Mg:1, N:2, O:6}', () => {
    expect(parseFormula('Mg(NO3)2')).toEqual({ Mg: 1, N: 2, O: 6 })
  })

  it('глубокая вложенность круглых и квадратных скобок', () => {
    expect(parseFormula('Zn([Fe(CN)6])3')).toEqual({ Zn: 1, Fe: 3, C: 18, N: 18 })
  })

  it('гидрат с *, . и · даёт один и тот же результат', () => {
    const expected = { Cu: 1, S: 1, O: 9, H: 10 }
    expect(parseFormula('CuSO4*5H2O')).toEqual(expected)
    expect(parseFormula('CuSO4.5H2O')).toEqual(expected)
  })

  it('коэффициент в начале формулы: 2H2O → {H:4, O:2}', () => {
    expect(parseFormula('2H2O')).toEqual({ H: 4, O: 2 })
  })

  it('пробелы игнорируются: " CuSO4 · 5 H2O " разбирается', () => {
    expect(parseFormula(' CuSO4 · 5 H2O ')).toEqual({ Cu: 1, S: 1, O: 9, H: 10 })
  })

  it('многоразрядные индексы: C12H22O11 → {C:12, H:22, O:11}', () => {
    expect(parseFormula('C12H22O11')).toEqual({ C: 12, H: 22, O: 11 })
  })

  it('неизвестный символ разбирается (масса считается позже): Xx2 → {Xx:2}', () => {
    expect(parseFormula('Xx2')).toEqual({ Xx: 2 })
  })

  it('пустая строка, пробелы и не-строка → null', () => {
    expect(parseFormula('')).toBeNull()
    expect(parseFormula('   ')).toBeNull()
    expect(parseFormula(null)).toBeNull()
    expect(parseFormula(42)).toBeNull()
    expect(parseFormula(undefined)).toBeNull()
  })

  it('строчная первая буква — не элемент: h2o → null', () => {
    expect(parseFormula('h2o')).toBeNull()
  })

  it('несбалансированные и несовпадающие скобки → null', () => {
    expect(parseFormula('(H2O')).toBeNull()
    expect(parseFormula('(H2O]')).toBeNull()
    expect(parseFormula('H2O)')).toBeNull()
  })

  it('пустые скобки → null', () => {
    expect(parseFormula('()')).toBeNull()
    expect(parseFormula('H2O()')).toBeNull()
    expect(parseFormula('[]')).toBeNull()
  })

  it('точка в конце или после последней буквы → null', () => {
    expect(parseFormula('H2O.')).toBeNull()
    expect(parseFormula('H2O·')).toBeNull()
  })

  it('лишние символы → null', () => {
    expect(parseFormula('H2-O')).toBeNull()
    expect(parseFormula('Fe2+')).toBeNull()
    expect(parseFormula('C6H12O6?')).toBeNull()
  })

  it('индекс 0 и коэффициент 0 → null', () => {
    expect(parseFormula('H0')).toBeNull()
    expect(parseFormula('0H2O')).toBeNull()
    expect(parseFormula('2')).toBeNull()
  })
})

describe('parseErrorAt', () => {
  it('разбираемая формула и пустая строка → null', () => {
    expect(parseErrorAt('H2O')).toBeNull()
    expect(parseErrorAt('CuSO4·5H2O')).toBeNull()
    expect(parseErrorAt('')).toBeNull()
    expect(parseErrorAt(42)).toBeNull()
  })

  it('лишняя скобка → позиция самого скобочного символа', () => {
    expect(parseErrorAt('H2O)')).toBe(3)
  })

  it('незакрытая скобка → последний символ части', () => {
    expect(parseErrorAt('Ca(OH')).toBe(4)
  })

  it('строчная буква в начале → позиция 0', () => {
    expect(parseErrorAt('h2o')).toBe(0)
  })

  it('точка в конце → индекс после последней буквы', () => {
    expect(parseErrorAt('H2O.')).toBe(4)
  })

  it('нулевой индекс → позиция цифры', () => {
    expect(parseErrorAt('H0')).toBe(1)
  })
})

describe('molarMass и неизвестные элементы', () => {
  it('пример из контракта: Ca(OH)2 → 74.092', () => {
    expect(molarMass(parseFormula('Ca(OH)2'), MASSES)).toBe(74.092)
  })

  it('молярная масса воды: 18.015', () => {
    expect(molarMass(parseFormula('H2O'), MASSES)).toBe(18.015)
  })

  it('counts = null или пустой masses → null', () => {
    expect(molarMass(null, MASSES)).toBeNull()
    expect(molarMass(parseFormula('H2O'), {})).toBeNull()
    expect(molarMass(parseFormula('H2O'), null)).toBeNull()
  })

  it('неизвестный элемент → null, а unknownElements его находит', () => {
    expect(molarMass(parseFormula('Xx2'), MASSES)).toBeNull()
    expect(unknownElements(parseFormula('Xx2Yy'), MASSES)).toEqual(['Xx', 'Yy'])
    expect(unknownElements(parseFormula('H2O'), MASSES)).toEqual([])
    expect(unknownElements(null, MASSES)).toEqual([])
  })
})

describe('massFractions', () => {
  it('доли воды: H 11.19 %, O 88.81 %', () => {
    expect(massFractions(parseFormula('H2O'), MASSES)).toEqual({ H: 11.19, O: 88.81 })
  })

  it('ошибка или неизвестный элемент → null', () => {
    expect(massFractions(null, MASSES)).toBeNull()
    expect(massFractions(parseFormula('Xx2'), MASSES)).toBeNull()
  })
})

describe('hillFormula и sameComposition', () => {
  it('пример из контракта: C2H5OH → C2H6O', () => {
    expect(hillFormula(parseFormula('C2H5OH'))).toBe('C2H6O')
  })

  it('пример из контракта: NaCl → ClNa', () => {
    expect(hillFormula(parseFormula('NaCl'))).toBe('ClNa')
  })

  it('без углерода — все элементы по алфавиту: H2SO4 → H2O4S', () => {
    expect(hillFormula(parseFormula('H2SO4'))).toBe('H2O4S')
  })

  it('без углерода H не первым, а по алфавиту: CuSO4·5H2O → CuH10O9S', () => {
    expect(hillFormula(parseFormula('CuSO4·5H2O'))).toBe('CuH10O9S')
  })

  it('без углерода: Cu(OH)2 → CuH2O2', () => {
    expect(hillFormula(parseFormula('Cu(OH)2'))).toBe('CuH2O2')
  })

  it('индекс 1 не пишется: H2O → H2O', () => {
    expect(hillFormula(parseFormula('H2O'))).toBe('H2O')
  })

  it('counts = null → null', () => {
    expect(hillFormula(null)).toBeNull()
  })

  it('одинаковый состав: этанол и диметиловый эфир', () => {
    expect(sameComposition('C2H5OH', 'CH3OCH3')).toBe(true)
  })

  it('разный состав → false', () => {
    expect(sameComposition('H2O', 'H2O2')).toBe(false)
  })

  it('любая строка не разбирается → false', () => {
    expect(sameComposition('H2O', 'h2o')).toBe(false)
    expect(sameComposition('', '')).toBe(false)
    expect(sameComposition('H2O', null)).toBe(false)
  })
})

describe('граммы ↔ моли', () => {
  it('18 г воды при M = 18.015 → 0.9992 моль', () => {
    expect(gramsToMoles(18, 18.015)).toBe(0.9992)
  })

  it('2 моль воды при M = 18.015 → 36.03 г', () => {
    expect(molesToGrams(2, 18.015)).toBe(36.03)
  })

  it('M ≤ 0 или не число → null', () => {
    expect(gramsToMoles(18, 0)).toBeNull()
    expect(gramsToMoles(18, -1)).toBeNull()
    expect(molesToGrams(1, 0)).toBeNull()
    expect(molesToGrams(1, null)).toBeNull()
    expect(gramsToMoles('18', 18)).toBeNull()
  })
})

describe('percentDiff', () => {
  it('пример из контракта: 180.159 против "180.16" → 0.001', () => {
    expect(percentDiff(180.159, '180.16')).toBe(0.001)
  })

  it('совпадение → 0', () => {
    expect(percentDiff(100, 100)).toBe(0)
  })

  it('reference не число или ноль → null', () => {
    expect(percentDiff(100, 0)).toBeNull()
    expect(percentDiff(100, 'abc')).toBeNull()
    expect(percentDiff(100, null)).toBeNull()
  })
})

describe('задача варианта: m = C × V × M', () => {
  it('0.1 моль/л × 0.25 л × 180.159 г/моль → 4.504 г', () => {
    expect(solutionMass(0.1, 0.25, 180.159)).toBe(4.504)
  })

  it('молярная масса ≤ 0 или не число → null', () => {
    expect(solutionMass(0.1, 0.25, 0)).toBeNull()
    expect(solutionMass(0.1, 0.25, null)).toBeNull()
    expect(solutionMass(null, 0.25, 180)).toBeNull()
  })
})

describe('savedReducer', () => {
  it('MAX_SAVED равен 20, initialSaved пустой массив', () => {
    expect(MAX_SAVED).toBe(20)
    expect(initialSaved).toEqual([])
  })

  it('ADD кладёт запись сверху и не изменяет исходный массив', () => {
    const next = savedReducer(initialSaved, { type: 'ADD', formula: 'C2H5OH' })
    expect(next).toEqual([{ formula: 'C2H5OH', hill: 'C2H6O' }])
    expect(initialSaved).toEqual([])
    expect(next).not.toBe(initialSaved)
  })

  it('ADD с той же формулой Хилла заменяет запись и поднимает её наверх', () => {
    const state = [
      { formula: 'CH3OCH3', hill: 'C2H6O' },
      { formula: 'H2O', hill: 'H2O' },
    ]
    const next = savedReducer(state, { type: 'ADD', formula: 'C2H5OH' })
    expect(next).toEqual([{ formula: 'C2H5OH', hill: 'C2H6O' }, { formula: 'H2O', hill: 'H2O' }])
    expect(state).toHaveLength(2)
  })

  it('ADD неверной формулы игнорируется — тот же объект', () => {
    const state = [{ formula: 'H2O', hill: 'H2O' }]
    expect(savedReducer(state, { type: 'ADD', formula: 'H2O)' })).toBe(state)
    expect(savedReducer(state, { type: 'ADD', formula: '' })).toBe(state)
  })

  it('ADD при заполненном списке (20) игнорируется', () => {
    const state = Array.from({ length: 20 }, (_, i) => ({ formula: `H${i}O`, hill: `H${i}O` }))
    expect(savedReducer(state, { type: 'ADD', formula: 'CO2' })).toBe(state)
  })

  it('REMOVE удаляет по формуле Хилла; неизвестная — тот же объект', () => {
    const state = [
      { formula: 'C2H5OH', hill: 'C2H6O' },
      { formula: 'H2O', hill: 'H2O' },
    ]
    expect(savedReducer(state, { type: 'REMOVE', hill: 'C2H6O' })).toEqual([{ formula: 'H2O', hill: 'H2O' }])
    expect(savedReducer(state, { type: 'REMOVE', hill: 'NaCl' })).toBe(state)
  })

  it('CLEAR возвращает пустой массив; неизвестное действие — тот же объект', () => {
    const state = [{ formula: 'H2O', hill: 'H2O' }]
    expect(savedReducer(state, { type: 'CLEAR' })).toEqual([])
    expect(savedReducer(state, { type: 'UNKNOWN' })).toBe(state)
  })
})