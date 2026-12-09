import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Download,
  Pencil,
  Trash2,
  ReceiptText,
  Users,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
} from "lucide-react";
import { useTrips } from "../context/TripsContext";
import { getCountry, categories } from "../data/countries";
import { formatKzt, formatAmount, tripSummary, byCategory } from "../lib/money";
import { formatDate, localDate } from "../lib/dates";
import { downloadCsv } from "../lib/csv";
import { Flag, Progress, CategoryIcon } from "../components/UI";
import ExpenseForm from "../components/ExpenseForm";
import TripInsights from "../components/TripInsights";
import NotFound from "../components/NotFound";
export default function Trip() {
  const { id } = useParams();
  const { trips, dispatch } = useTrips();
  const trip = trips.find((t) => t.id === id);
  const [form, setForm] = useState(null),
    [deleting, setDeleting] = useState(null),
    [filter, setFilter] = useState("all"),
    [query, setQuery] = useState("");
  if (!trip) return <NotFound trip />;
  const country = getCountry(trip.country),
    summary = tripSummary(trip),
    grouped = byCategory(trip.expenses);
  const expenses = trip.expenses
    .filter(
      (e) =>
        (filter === "all" || e.category === filter) &&
        `${e.comment} ${categories[e.category].name} ${e.currency}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .toSorted((a, b) => b.date.localeCompare(a.date));
  const future = trip.startDate > localDate();
  return (
    <>
      <Link className="back-link" to="/">
        <ArrowLeft size={16} /> Все поездки
      </Link>
      <div className="trip-title-row">
        <div>
          <span className="eyebrow dark">
            <Flag code={country.code} /> {country.name} ·{" "}
            {country.currency.toUpperCase()}
          </span>
          <h1>{trip.name}</h1>
          <p className="muted trip-meta">
            {formatDate(trip.startDate)} — {formatDate(trip.endDate)}
            <span>·</span>
            <Users size={15} />
            {trip.participants.map((p) => p.name).join(", ")}
          </p>
        </div>
        <button
          className="btn primary"
          onClick={() => setForm("new")}
          disabled={future}
          title={
            future ? "Расходы можно добавлять с даты начала поездки" : undefined
          }
        >
          <Plus size={18} /> Добавить расход
        </button>
      </div>
      {future && (
        <p className="notice">
          Путешествие ещё впереди. Добавляйте расходы с{" "}
          {formatDate(trip.startDate)}.
        </p>
      )}
      <section className="trip-budget">
        <div className="budget-metrics">
          <div>
            <span>
              <Wallet size={16} /> Бюджет поездки
            </span>
            <strong>{formatKzt(trip.budget)}</strong>
          </div>
          <div>
            <span>
              <ArrowUpRight size={16} /> Потрачено
            </span>
            <strong>{formatKzt(summary.spent)}</strong>
          </div>
          <div>
            <span>
              <ArrowDownLeft size={16} />{" "}
              {summary.left < 0 ? "Перерасход" : "Осталось"}
            </span>
            <strong
              className={summary.left < 0 ? "negative-light" : "lime-text"}
            >
              {formatKzt(summary.left)}
            </strong>
          </div>
        </div>
        <div className="budget-progress-label">
          <span>
            {summary.left < 0 ? "Бюджет превышен" : "Бюджет под контролем"}
          </span>
          <b>{summary.percent}% использовано</b>
        </div>
        <Progress percent={summary.percent} />
      </section>
      <div className="detail-grid">
        <div className="expenses-column">
          <section className="panel expenses-panel">
            <div className="section-heading compact">
              <h2>
                Расходы <span className="count">{trip.expenses.length}</span>
              </h2>
              <button
                className="text-btn"
                onClick={() => downloadCsv(trip)}
                disabled={!trip.expenses.length}
              >
                <Download size={16} /> Экспорт CSV
              </button>
            </div>
            <div className="expense-filters">
              <label className="search-field">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Найти расход"
                  aria-label="Найти расход"
                />
              </label>
              <select
                aria-label="Категория расходов"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">Все категории</option>
                {Object.entries(categories).map(([key, c]) => (
                  <option key={key} value={key}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {expenses.length ? (
              <div className="expense-list">
                {expenses.map((expense) => (
                  <article className="expense-item" key={expense.id}>
                    <span
                      className="category-badge"
                      style={{
                        background: `${categories[expense.category].color}30`,
                        color: "#385345",
                      }}
                    >
                      <CategoryIcon category={expense.category} />
                    </span>
                    <div className="expense-description">
                      <strong>
                        {expense.comment || categories[expense.category].name}
                      </strong>
                      <span>
                        {formatDate(expense.date)} ·{" "}
                        {categories[expense.category].name}
                      </span>
                      <small>
                        {
                          trip.participants.find((p) => p.id === expense.paidBy)
                            ?.name
                        }{" "}
                        · курс на {formatDate(expense.rateDate)}
                      </small>
                    </div>
                    <div className="expense-amount">
                      <strong>{formatKzt(expense.amountKzt)}</strong>
                      <span>
                        {formatAmount(expense.amount, expense.currency)}
                      </span>
                    </div>
                    <div className="expense-actions">
                      <button
                        className="icon-btn subtle"
                        aria-label={`Редактировать ${expense.comment || categories[expense.category].name}`}
                        onClick={() => setForm(expense)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-btn subtle"
                        aria-label={`Удалить расход ${expense.comment || categories[expense.category].name}`}
                        onClick={() => setDeleting(expense.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    {deleting === expense.id && (
                      <div
                        className="inline-confirm expense-confirm"
                        role="alert"
                      >
                        <p>Удалить этот расход?</p>
                        <div>
                          <button
                            className="btn danger small-btn"
                            onClick={() => {
                              dispatch({
                                type: "DELETE_EXPENSE",
                                tripId: trip.id,
                                expenseId: expense.id,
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
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state small-empty">
                <div className="empty-icon">
                  <ReceiptText size={28} strokeWidth={1.5} />
                </div>
                <h3>
                  {trip.expenses.length
                    ? "Ничего не нашлось"
                    : "Первый кофе, первый расход"}
                </h3>
                <p>
                  {trip.expenses.length
                    ? "Попробуйте изменить поиск или категорию."
                    : "Добавляйте покупки по ходу поездки. Мы переведём их в тенге."}
                </p>
                {!trip.expenses.length && !future && (
                  <button className="text-btn" onClick={() => setForm("new")}>
                    Добавить расход <Plus size={16} />
                  </button>
                )}
              </div>
            )}
          </section>
          <section className="panel categories-panel">
            <h2>На что уходит бюджет</h2>
            {Object.keys(grouped).length ? (
              <div className="category-bars">
                {Object.entries(grouped)
                  .sort((a, b) => b[1] - a[1])
                  .map(([key, sum]) => (
                    <div key={key}>
                      <div className="category-bar-label">
                        <span>
                          <CategoryIcon category={key} size={15} />
                          {categories[key].name}
                        </span>
                        <b>{formatKzt(sum)}</b>
                      </div>
                      <div className="category-bar">
                        <span
                          style={{
                            width: `${summary.spent ? (sum / summary.spent) * 100 : 0}%`,
                            background: categories[key].color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="muted">
                Распределение по категориям появится после первого расхода.
              </p>
            )}
          </section>
        </div>
        <aside className="insights-column">
          <TripInsights trip={trip} />
        </aside>
      </div>
      {form && (
        <ExpenseForm
          trip={trip}
          expense={form === "new" ? null : form}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
