import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { DataProvider } from './state/DataContext.jsx'
import { GameProvider, useGame } from './state/GameContext.jsx'
import NewGamePage from './pages/NewGamePage.jsx'
import PlayPage from './pages/PlayPage.jsx'
import CountryPage from './pages/CountryPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import NearPage from './pages/NearPage.jsx'
import WorldPage from './pages/WorldPage.jsx'
import { NotFound } from './components/ui.jsx'

function Header() {
  const { session } = useGame()
  const playing = session.game.status === 'playing'
  return (
    <header className="header">
      <NavLink to="/" className="logo">
        🌍 Через границы
      </NavLink>
      <nav>
        <NavLink to="/" end>
          Новая игра
        </NavLink>
        <NavLink to="/play">{playing ? 'Игра ●' : 'Игра'}</NavLink>
        <NavLink to="/near">Рядом</NavLink>
        <NavLink to="/world">Мир</NavLink>
        <NavLink to="/history">История</NavLink>
      </nav>
    </header>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <DataProvider>
        <GameProvider>
          <Header />
          <main className="container">
            <Routes>
              <Route path="/" element={<NewGamePage />} />
              <Route path="/play" element={<PlayPage />} />
              <Route path="/country/:code" element={<CountryPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/near" element={<NearPage />} />
              <Route path="/world" element={<WorldPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <footer className="footer muted">
            Данные: <a href="https://github.com/mledoze/countries">mledoze/countries</a> (ODbL) · справка:{' '}
            <a href="https://ru.wikipedia.org">Википедия</a> · флаги: <a href="https://flagcdn.com">flagcdn.com</a>
          </footer>
        </GameProvider>
      </DataProvider>
    </BrowserRouter>
  )
}
