import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  ArrowUpRight,
  ArrowRight,
  Wallet,
  Globe2,
  MapPin,
  Trash2,
  Plane,
  ShieldCheck,
  Check,
} from "lucide-react";
import { useTrips } from "../context/TripsContext";
import { getCountry } from "../data/countries";
import { tripSummary, formatKzt } from "../lib/money";
import { localDate, formatDate } from "../lib/dates";
import { Progress, Flag } from "../components/UI";
import TripForm from "../components/TripForm";
export default function Home() {
  const { trips, dispatch } = useTrips();
  const [creating, setCreating] = useState(false),
    [deleting, setDeleting] = useState(null),
    [filter, setFilter] = useState("all");
  const today = localDate();
  const shown = trips.filter(
    (t) =>
      filter === "all" ||
      (filter === "upcoming"
        ? t.startDate > today
        : filter === "active"
          ? t.startDate <= today && t.endDate >= today
          : t.endDate < today),
  );
  const budget = trips.reduce((s, t) => s + t.budget, 0),
    spent = trips.reduce((s, t) => s + tripSummary(t).spent, 0);
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">
            <span /> МЕНЬШЕ ПОДСЧЁТОВ. БОЛЬШЕ ВПЕЧАТЛЕНИЙ.
          </div>
          <h1>
            Путешествуйте легко.
            <br />
            <span>Бюджет под контролем.</span>
          </h1>
          <p>
            Платите в лирах, дирхамах или юанях.
            <br />
            Следите за расходами — в привычных тенге.
          </p>
          <button className="btn lime" onClick={() => setCreating(true)}>
            <Plus size={18} /> Новая поездка <ArrowUpRight size={18} />
          </button>
          <div className="hero-note">
            <ShieldCheck size={15} /> Ваши поездки хранятся только в этом
            браузере
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <Plane className="art-plane" size={43} strokeWidth={1.2} />
          <span className="art-coord">43°14′ N &nbsp; 76°53′ E</span>
          <div className="boarding">
            <div className="boarding-top">
              <span>ПУТЕШЕСТВУЙТЕ С УМОМ</span>
              <Globe2 size={19} />
            </div>
            <div className="boarding-route">
              <div>
                <strong>ALA</strong>
                <small>Алматы</small>
              </div>
              <div className="flight-line">
                <span />
                <Plane size={22} />
                <span />
              </div>
              <div>
                <strong>Мир</strong>
                <small>Ваше направление</small>
              </div>
            </div>
            <div className="boarding-dash" />
            <div className="boarding-bottom">
              <div>
                <small>БЮДЖЕТ В</small>
                <strong>Тенге ₸</strong>
              </div>
              <div>
                <small>ВПЕЧАТЛЕНИЙ</small>
                <strong>Без границ</strong>
              </div>
              <div className="barcode" />
            </div>
          </div>
          <div className="art-stamp">
            <Check size={15} /> Курс на дату покупки
          </div>
        </div>
      </section>
      <section className="stats-grid" aria-label="Общий бюджет">
        <div className="stat">
          <span className="stat-icon">
            <MapPin size={21} />
          </span>
          <div>
            <span className="stat-label">Ваши путешествия</span>
            <strong>
              {trips.length}{" "}
              <small>
                {trips.length === 1
                  ? "поездка"
                  : trips.length > 1 && trips.length < 5
                    ? "поездки"
                    : "поездок"}
              </small>
            </strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon">
            <Wallet size={21} />
          </span>
          <div>
            <span className="stat-label">Общий бюджет</span>
            <strong>{formatKzt(budget)}</strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon">
            <ArrowUpRight size={21} />
          </span>
          <div>
            <span className="stat-label">Потрачено в поездках</span>
            <strong>{formatKzt(spent)}</strong>
          </div>
        </div>
      </section>
      <section className="trips-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow dark">ВАШ ЛИЧНЫЙ МАРШРУТ</div>
            <h2>
              Мои поездки <span className="count">{trips.length}</span>
            </h2>
          </div>
          <button className="btn secondary" onClick={() => setCreating(true)}>
            <Plus size={17} /> Добавить поездку
          </button>
        </div>
        <div className="tabs" aria-label="Фильтр поездок">
          {[
            ["all", "Все поездки"],
            ["active", "Сейчас в пути"],
            ["upcoming", "Предстоящие"],
            ["past", "Завершённые"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={filter === key ? "selected" : ""}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {shown.length ? (
          <div className="trip-grid">
            {shown.map((trip) => {
              const country = getCountry(trip.country),
                summary = tripSummary(trip);
              return (
                <article className="trip-card" key={trip.id}>
                  <div
                    className="trip-cover"
                    style={{ "--cover-color": country.color }}
                  >
                    <span className="destination-code">{country.code}</span>
                    <div className="cover-lines" />
                    <span className="trip-status">
                      {trip.startDate > today
                        ? "Впереди приключение"
                        : trip.endDate < today
                          ? "Путешествие завершено"
                          : "Сейчас в пути"}
                    </span>
                    <Flag code={country.code} />
                  </div>
                  <div className="trip-card-body">
                    <div className="trip-card-heading">
                      <div>
                        <span className="muted small">{country.name}</span>
                        <h3>
                          <Link to={`/trip/${trip.id}`}>{trip.name}</Link>
                        </h3>
                      </div>
                      <button
                        className="icon-btn subtle"
                        aria-label={`Удалить поездку ${trip.name}`}
                        onClick={() => setDeleting(trip.id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <p className="trip-dates">
                      {formatDate(trip.startDate)} — {formatDate(trip.endDate)}
                    </p>
                    <div className="budget-row">
                      <span>
                        Потрачено <b>{formatKzt(summary.spent)}</b>
                      </span>
                      <span>{summary.percent}%</span>
                    </div>
                    <Progress percent={summary.percent} />
                    <div className="card-bottom">
                      <span>из {formatKzt(trip.budget)}</span>
                      <Link
                        to={`/trip/${trip.id}`}
                        aria-label={`Открыть ${trip.name}`}
                        className="round-link"
                      >
                        <ArrowUpRight size={19} />
                      </Link>
                    </div>
                    {deleting === trip.id && (
                      <div className="inline-confirm" role="alert">
                        <p>Удалить поездку и все её расходы?</p>
                        <div>
                          <button
                            className="btn danger small-btn"
                            onClick={() => {
                              dispatch({
                                type: "DELETE_TRIP",
                                tripId: trip.id,
                              });
                              setDeleting(null);
                            }}
                          >
                            Удалить
                          </button>
                          <button
                            className="btn secondary small-btn"
                            onClick={() => setDeleting(null)}
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <Plane size={31} strokeWidth={1.4} />
            </div>
            <h3>
              {trips.length
                ? "Здесь пока нет поездок"
                : "Большие впечатления начинаются с плана"}
            </h3>
            <p>
              {trips.length
                ? "Выберите другой фильтр или запланируйте новое путешествие."
                : "Выберите направление, задайте бюджет — и отправляйтесь навстречу миру."}
            </p>
            <button className="text-btn" onClick={() => setCreating(true)}>
              Создать {trips.length ? "новую" : "первую"} поездку{" "}
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </section>
      <aside className="bottom-tip">
        <span className="tip-icon">
          <Globe2 size={23} />
        </span>
        <div>
          <strong>Одна поездка. Сколько угодно валют.</strong>
          <p>
            Каждый расход пересчитывается по курсу на его дату. Никаких
            сюрпризов при подсчёте бюджета.
          </p>
        </div>
        <Link to="/rates">
          Посмотреть курсы <ArrowUpRight size={17} />
        </Link>
      </aside>
      {creating && <TripForm onClose={() => setCreating(false)} />}
    </>
  );
}
