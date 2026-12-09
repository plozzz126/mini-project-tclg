import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { NotFound } from './components/ui.jsx'
import CalcPage from './pages/CalcPage.jsx'
import ElementPage from './pages/ElementPage.jsx'
import SavedPage from './pages/SavedPage.jsx'
import TablePage from './pages/TablePage.jsx'
import { AppProvider, useApp } from './state/AppContext.jsx'

function Header() {
  const { saved } = useApp()
  return (
    <header className="header">
      <NavLink to="/" className="logo">
        🧪 Химический калькулятор
      </NavLink>
      <nav>
        <NavLink to="/" end>
          Калькулятор
        </NavLink>
        <NavLink to="/table">Таблица</NavLink>
        <NavLink to="/saved">Избранное ({saved.length})</NavLink>
      </nav>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer muted">
      Данные:{' '}
      <a href="https://github.com/Bowserinator/Periodic-Table-JSON">PeriodicTableJSON</a> (jsDelivr) ·{' '}
      <a href="https://pubchem.ncbi.nlm.nih.gov/">PubChem</a> · вариант 1: аспирин C9H8O4 и медный купорос CuSO4·5H2O
    </footer>
  )
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppProvider>
        <Header />
        <main className="container">
          <Routes>
            <Route path="/" element={<CalcPage />} />
            <Route path="/table" element={<TablePage />} />
            <Route path="/element/:symbol" element={<ElementPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </AppProvider>
    </BrowserRouter>
  )
}