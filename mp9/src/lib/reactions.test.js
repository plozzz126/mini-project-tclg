import { describe, expect, it } from 'vitest'
import { balanceReaction } from './reactions.js'

describe('balanceReaction', () => {
  it('пример из задания: H2 + O2 → H2O даёт [2, 1] и [2]', () => {
    expect(balanceReaction('H2 + O2', 'H2O')).toEqual({ left: [2, 1], right: [2] })
  })

  it('горение метана: CH4 + O2 → CO2 + H2O', () => {
    expect(balanceReaction('CH4 + O2', 'CO2 + H2O')).toEqual({ left: [1, 2], right: [1, 2] })
  })

  it('синтез аммиака: N2 + H2 → NH3', () => {
    expect(balanceReaction('N2 + H2', 'NH3')).toEqual({ left: [1, 3], right: [2] })
  })

  it('горение пропана: C3H8 + O2 → CO2 + H2O', () => {
    expect(balanceReaction('C3H8 + O2', 'CO2 + H2O')).toEqual({ left: [1, 5], right: [3, 4] })
  })

  it('горение железа: Fe + O2 → Fe3O4', () => {
    expect(balanceReaction('Fe + O2', 'Fe3O4')).toEqual({ left: [3, 2], right: [1] })
  })

  it('горение этана: C2H6 + O2 → CO2 + H2O', () => {
    expect(balanceReaction('C2H6 + O2', 'CO2 + H2O')).toEqual({ left: [2, 7], right: [4, 6] })
  })

  it('уже сбалансированное уравнение остаётся как есть: H2 + O2 → H2O2', () => {
    expect(balanceReaction('H2 + O2', 'H2O2')).toEqual({ left: [1, 1], right: [1] })
  })

  it('один элемент с обеих сторон: H2O + CO2 → H2CO3', () => {
    expect(balanceReaction('H2O + CO2', 'H2CO3')).toEqual({ left: [1, 1], right: [1] })
  })

  it('лишний пробел и + вокруг не мешают', () => {
    expect(balanceReaction(' H2+O2 ', ' H2O ')).toEqual({ left: [2, 1], right: [2] })
  })

  it('не уравнивается в пределах коэффициентов 1–10 → null', () => {
    expect(balanceReaction('H2O', 'H2O2')).toBeNull()
  })

  it('ошибка разбора любой стороны → null', () => {
    expect(balanceReaction('H2-O', 'H2O')).toBeNull()
    expect(balanceReaction('', 'H2O')).toBeNull()
    expect(balanceReaction('H2O', '')).toBeNull()
    expect(balanceReaction(null, 'H2O')).toBeNull()
  })
})