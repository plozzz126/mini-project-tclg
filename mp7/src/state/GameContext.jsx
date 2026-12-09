import { createContext, useCallback, useContext, useEffect, useReducer } from 'react'
import { useData } from './DataContext.jsx'
import { appReducer, initialSession, isHistoryEntry, isSession, loadJSON, saveJSON } from '../lib/game.js'

const GAME_KEY = 'borders.game'
const HISTORY_KEY = 'borders.history'

const GameContext = createContext(null)

function init() {
  return {
    session: loadJSON(GAME_KEY, initialSession, isSession),
    history: loadJSON(HISTORY_KEY, [], Array.isArray).filter(isHistoryEntry),
  }
}

export function GameProvider({ children }) {
  const { data } = useData()
  const graph = data?.graph ?? null

  // gameReducer по контракту принимает graph третьим аргументом — передаём его через замыкание
  const reducer = useCallback((state, action) => appReducer(state, action, graph), [graph])
  const [state, dispatch] = useReducer(reducer, undefined, init)

  // игра сохраняется после каждого действия: после F5 можно продолжить
  useEffect(() => saveJSON(GAME_KEY, state.session), [state.session])
  useEffect(() => saveJSON(HISTORY_KEY, state.history), [state.history])

  // время действия добавляется здесь, чтобы редьюсер оставался чистым
  const act = useCallback((action) => dispatch({ ...action, now: Date.now() }), [])

  return <GameContext.Provider value={{ session: state.session, history: state.history, act }}>{children}</GameContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useGame() {
  return useContext(GameContext)
}
