import { createContext, useContext, useEffect, useReducer } from 'react'
import { MAX_SAVED, initialSaved, savedReducer } from '../lib/chem.js'
import { readJSON, restoreSaved, writeJSON } from '../lib/storage.js'

const SAVED_KEY = 'chem.saved'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  // избранное меняется только через действия savedReducer
  const [saved, dispatch] = useReducer(savedReducer, undefined, () => restoreSaved(readJSON(SAVED_KEY), MAX_SAVED))

  useEffect(() => writeJSON(SAVED_KEY, saved), [saved])

  const value = { saved, dispatch, initialSaved }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useApp() {
  return useContext(AppContext)
}