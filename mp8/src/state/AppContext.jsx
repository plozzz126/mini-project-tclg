import { createContext, useContext, useEffect, useReducer, useState } from 'react'
import { placesReducer } from '../lib/weekend.js'
import { readJSON, restorePlaces, restoreSettings, writeJSON } from '../lib/storage.js'

const PLACES_KEY = 'weekend.places'
const SETTINGS_KEY = 'weekend.settings'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  // места и дом меняются только через действия placesReducer
  const [placesState, dispatch] = useReducer(placesReducer, undefined, () => restorePlaces(readJSON(PLACES_KEY)))
  const [settings, setSettings] = useState(() => restoreSettings(readJSON(SETTINGS_KEY)))
  const [weeksAhead, setWeeksAhead] = useState(0) // какие выходные смотрим; не сохраняется

  useEffect(() => writeJSON(PLACES_KEY, placesState), [placesState])
  useEffect(() => writeJSON(SETTINGS_KEY, settings), [settings])

  const value = { ...placesState, dispatch, settings, setSettings, weeksAhead, setWeeksAhead }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useApp() {
  return useContext(AppContext)
}
