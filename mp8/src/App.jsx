import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './state/AppContext.jsx'
import RatingPage from './pages/RatingPage.jsx'
import PlacesPage from './pages/PlacesPage.jsx'
import PlacePage from './pages/PlacePage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import { NotFound } from './components/ui.jsx'

function Header() {
  const { places } = useApp()
  return (
    <header className="header">
      <NavLink to="/" className="logo">
        ⛰️ Куда поехать на выходные
      </NavLink>
      <nav>
        <NavLink to="/" end>
          Рейтинг
        </NavLink>
        <NavLink to="/places">Места ({places.length})</NavLink>
        <NavLink to="/profile">Свой профиль</NavLink>
      </nav>
    </header>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppProvider>
        <Header />
        <main className="container">
          <Routes>
            <Route path="/" element={<RatingPage />} />
            <Route path="/places" element={<PlacesPage />} />
            <Route path="/place/:key" element={<PlacePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <footer className="footer muted">
          Погода: <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0) · вариант 1: дом — Алматы, профиль — горы
        </footer>
      </AppProvider>
    </BrowserRouter>
  )
}
