import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
export default function NotFound({ trip = false }) {
  return (
    <section className="not-found">
      <span className="eyebrow dark">404 · МАРШРУТ НЕ НАЙДЕН</span>
      <h1>{trip ? "Поездка не найдена" : "Кажется, мы сбились с пути"}</h1>
      <p className="muted">
        {trip
          ? "Возможно, поездка была удалена или создана в другом браузере."
          : "Такой страницы нет. Вернёмся к вашим планам?"}
      </p>
      <Link className="btn primary" to="/">
        Мои поездки <ArrowUpRight size={18} />
      </Link>
    </section>
  );
}
