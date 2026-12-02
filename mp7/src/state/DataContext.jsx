import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { loadCountries } from '../api/data.js'
import { buildGraph, countryName } from '../lib/borders.js'

const DataContext = createContext(null)

function prepare(countries) {
  const graph = buildGraph(countries)
  const byCode = new Map(countries.map((c) => [c.cca3, c]))
  // список для выбора: по русскому названию
  const list = [...countries].sort((a, b) => countryName(a).localeCompare(countryName(b), 'ru'))
  return { countries, graph, byCode, list }
}

export function DataProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    loadCountries().then(
      (countries) => alive && setState({ status: 'ready', data: prepare(countries), error: null }),
      (error) => alive && setState({ status: 'error', data: null, error }),
    )
    return () => {
      alive = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading', data: null, error: null })
    setAttempt((a) => a + 1)
  }, [])

  return <DataContext.Provider value={{ ...state, retry }}>{children}</DataContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useData() {
  return useContext(DataContext)
}
