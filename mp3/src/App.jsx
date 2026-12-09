import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { Wallet, Map, CircleDollarSign, LockKeyhole } from "lucide-react";
import { useTrips } from "./context/TripsContext";
import { ErrorMessage } from "./components/UI";
import NotFound from "./components/NotFound";
import Home from "./pages/Home";
import Trip from "./pages/Trip";
import Rates from "./pages/Rates";
export default function App() {
  const { storageError } = useTrips();
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <Link
            to="/"
            className="brand"
            aria-label="Кошелёк путешественника — главная"
          >
            <span className="brand-icon">
              <Wallet size={25} strokeWidth={1.7} />
            </span>
            <span>
              Кошелёк<small>путешественника</small>
            </span>
          </Link>
          <nav aria-label="Основная навигация">
            <NavLink to="/" end>
              <Map size={17} /> Мои поездки
            </NavLink>
            <NavLink to="/rates">
              <CircleDollarSign size={17} /> Курсы валют
            </NavLink>
          </nav>
          <span className="header-currency">
            Ваш бюджет в <b>₸ KZT</b>
          </span>
        </div>
      </header>
      <main className="main">
        {storageError && (
          <ErrorMessage>
            Браузер не разрешает сохранить данные. Изменения доступны до
            закрытия страницы; экспортируйте расходы в CSV.
          </ErrorMessage>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trip/:id" element={<Trip />} />
          <Route path="/rates" element={<Rates />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <span>
          <Wallet size={16} /> Кошелёк путешественника{" "}
          <span className="footer-dot">·</span> Считайте деньги.
          Коллекционируйте моменты.
        </span>
        <span>
          <LockKeyhole size={13} /> Данные остаются у вас
        </span>
      </footer>
    </div>
  );
}
