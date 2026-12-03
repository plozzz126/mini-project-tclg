import { useEffect, useState } from "react";
import {
  TrendingUp,
  ArrowRight,
  RefreshCw,
  Users,
  CalendarDays,
  ChevronDown,
} from "lucide-react";
import { getRates, getRateHistory } from "../api/rates";
import { todayComparison, formatKzt } from "../lib/money";
import { spendingForecast, formatDate, localDate, addDays } from "../lib/dates";
import { settleDebts } from "../lib/settleDebts";
import { getCountry } from "../data/countries";
import { Loading, ErrorMessage } from "./UI";
function CurrencyHistory({ currency }) {
  const [opened, setOpened] = useState(false),
    [points, setPoints] = useState(null),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!opened) return;
    let active = true;
    setBusy(true);
    getRateHistory(currency).then((data) => {
      if (active) {
        setPoints(data);
        setBusy(false);
      }
    });
    return () => {
      active = false;
    };
  }, [opened, currency, attempt]);
  const values = points?.map((p) => p.value) || [];
  const min = Math.min(...values),
    max = Math.max(...values),
    span = max - min || 1;
  const coordinates = points
    ?.map((p) => {
      const index =
        (Date.parse(p.date) - Date.parse(addDays(localDate(), -29))) / 86400000;
      return `${15 + (index / 29) * 530},${105 - ((p.value - min) / span) * 80}`;
    })
    .join(" ");
  return (
    <section className="panel history">
      <button
        className="disclosure"
        onClick={() => setOpened(!opened)}
        aria-expanded={opened}
      >
        <span>
          <TrendingUp size={18} /> Курс {currency.toUpperCase()} за 30 дней
        </span>
        <ChevronDown size={19} className={opened ? "rotated" : ""} />
      </button>
      {opened && (
        <div className="history-body">
          {busy ? (
            <Loading>Собираем историю за 30 дней…</Loading>
          ) : !points?.length ? (
            <>
              <p className="muted">
                История пока недоступна. Дни без данных пропускаются.
              </p>
              <button
                className="text-btn"
                onClick={() => setAttempt((x) => x + 1)}
              >
                Повторить <RefreshCw size={15} />
              </button>
            </>
          ) : (
            <>
              <div className="history-value">
                1 {currency.toUpperCase()} = {formatKzt(points.at(-1).value)}
                <small>на {formatDate(points.at(-1).date)}</small>
              </div>
              <svg
                viewBox="0 0 560 130"
                className="chart"
                role="img"
                aria-label={`Стоимость 1 ${currency.toUpperCase()} в тенге за 30 дней. ${points.length} из 30 дней с данными. Минимум ${formatKzt(min)}, максимум ${formatKzt(max)}.`}
              >
                <line x1="15" y1="110" x2="545" y2="110" stroke="#e1e6dd" />
                <line
                  x1="15"
                  y1="65"
                  x2="545"
                  y2="65"
                  stroke="#e1e6dd"
                  strokeDasharray="4 5"
                />
                <polyline
                  points={coordinates}
                  fill="none"
                  stroke="#316651"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {points.map((p, i) => (
                  <circle
                    key={p.date}
                    cx={coordinates.split(" ")[i].split(",")[0]}
                    cy={coordinates.split(" ")[i].split(",")[1]}
                    r="3"
                    fill="#316651"
                  >
                    <title>
                      {formatDate(p.date)}: {formatKzt(p.value)}
                    </title>
                  </circle>
                ))}
              </svg>
              <div className="chart-caption">
                <span>{formatDate(addDays(localDate(), -29))}</span>
                <span>
                  {points.length}/30 дней · пропуски без подмены курса
                </span>
                <span>{formatDate(localDate())}</span>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
export default function TripInsights({ trip }) {
  const [comparison, setComparison] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [rateDate, setRateDate] = useState("");
  const forecast = spendingForecast(trip);
  const debts = settleDebts(trip.participants, trip.expenses);
  useEffect(() => {
    setComparison(null);
    setError("");
  }, [trip.expenses]);
  async function compare() {
    setBusy(true);
    setError("");
    try {
      const data = await getRates();
      const result = todayComparison(trip.expenses, data.kzt);
      if (!result)
        throw new Error("В сегодняшних курсах есть не все валюты поездки.");
      setComparison(result);
      setRateDate(data.date);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="panel insight">
        <span className="panel-eyebrow">
          <CalendarDays size={16} /> ТЕМП ПУТЕШЕСТВИЯ
        </span>
        {forecast ? (
          <>
            <strong className="insight-number">
              {formatKzt(forecast.daily)}
              <small>в день</small>
            </strong>
            <p className="muted">
              При таком темпе бюджета хватит до{" "}
              <b>{formatDate(forecast.until)}</b>.
            </p>
            <small className="muted">
              Среднее с начала поездки по текущую дату, максимум по день
              возвращения. Прогноз ориентировочный.
            </small>
          </>
        ) : (
          <p className="muted">
            После первого расхода покажем средний расход за день и прогноз
            бюджета.
          </p>
        )}
      </section>
      <section className="panel insight">
        <span className="panel-eyebrow">
          <RefreshCw size={16} /> А ЕСЛИ БЫ СЕГОДНЯ
        </span>
        <p className="muted">
          Сколько стоили бы те же покупки по последнему доступному курсу?
        </p>
        {comparison && (
          <div className="comparison-result">
            <strong>{formatKzt(comparison.today)}</strong>
            <span
              className={comparison.difference > 0 ? "negative" : "positive"}
            >
              {comparison.difference > 0 ? "+" : ""}
              {formatKzt(comparison.difference)} к исходной сумме
            </span>
            <small className="muted">Курс на {formatDate(rateDate)}</small>
          </div>
        )}
        <ErrorMessage>{error}</ErrorMessage>
        <button
          className="text-btn"
          disabled={!trip.expenses.length || busy}
          onClick={compare}
        >
          {busy ? (
            <Loading />
          ) : (
            <>
              {comparison ? "Обновить сравнение" : "Посчитать разницу"}{" "}
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </section>
      {trip.participants.length > 1 && (
        <section className="panel insight">
          <span className="panel-eyebrow">
            <Users size={16} /> КТО КОМУ ДОЛЖЕН
          </span>
          <p className="muted small">
            Делим все расходы поровну между {trip.participants.length}{" "}
            участниками, до тиына. Минимальное число переводов.
          </p>
          {debts.length ? (
            <ul className="debts">
              {debts.map((d, i) => (
                <li key={i}>
                  <span>
                    {trip.participants.find((p) => p.id === d.from)?.name}{" "}
                    <ArrowRight size={13} />{" "}
                    {trip.participants.find((p) => p.id === d.to)?.name}
                  </span>
                  <b>{formatKzt(d.amount)}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Все в расчёте. Переводы не нужны.</p>
          )}
        </section>
      )}
      <CurrencyHistory currency={getCountry(trip.country).currency} />
    </>
  );
}
