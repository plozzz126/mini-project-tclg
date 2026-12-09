// Тесты на настоящих данных: полный набор world-countries@5.1.0 (250 стран).
import { describe, expect, it } from 'vitest'
import countries from './fixtures/countries.json'
import { buildGraph, crossings, doublyLandlocked, shortestPath, withinCrossings } from './borders.js'

const graph = buildGraph(countries)

describe('настоящие данные: примеры из ТЗ', () => {
  it('250 стран в графе', () => {
    expect(countries).toHaveLength(250)
    expect(graph.size).toBe(250)
  })

  it('KAZ → FRA: через Россию, Польшу и Германию', () => {
    expect(shortestPath(graph, 'KAZ', 'FRA')).toEqual(['KAZ', 'RUS', 'POL', 'DEU', 'FRA'])
  })

  it('KAZ → GBR: по суше не добраться', () => {
    expect(crossings(graph, 'KAZ', 'GBR')).toBeNull()
  })

  it('соседи Казахстана', () => {
    expect(withinCrossings(graph, 'KAZ', 1)).toEqual(['CHN', 'KGZ', 'RUS', 'TKM', 'UZB'])
  })

  it('дважды без выхода к морю — Лихтенштейн и Узбекистан', () => {
    expect(doublyLandlocked(countries)).toEqual(['LIE', 'UZB'])
  })

  it('единственная несимметричная граница в наборе (LKA → IND) исправлена', () => {
    expect(graph.get('IND')).toContain('LKA')
  })
})
