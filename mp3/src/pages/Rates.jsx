import { useEffect, useState } from "react";
import {
  ArrowRightLeft,
  ArrowUpRight,
  RefreshCw,
  CalendarDays,
  Info,
} from "lucide-react";
import { currencies, countries } from "../data/countries";
import { getRates } from "../api/rates";
import {
  convertToKzt,
  convertFromKzt,
  formatKzt,
  formatAmount,
  MAX_MONEY,
} from "../lib/money";
import { localDate, formatDate } from "../lib/dates";
import { ErrorMessage, Loading, Flag } from "../components/UI";
export default function Rates() {
  const [date, setDate] = useState("latest"),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(true),
    [attempt, setAttempt] = useState(0);
  const [currency, setCurrency] = useState("usd"),
    [amount, setAmount] = useState("100"),
    [reverse, setReverse] = useState(false);
  useEffect(() => {
    let active = true;
    setBusy(true);
    setError("");
    setData(null);
    getRates(date)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [date, attempt]);
  const validAmount =
    amount !== "" &&
    Number.isFinite(Number(amount)) &&
    Number(amount) >= 0 &&
    Number(amount) <= MAX_MONEY;
  const converted =
    data && validAmount
      ? reverse
        ? convertFromKzt(Number(amount), currency, data.kzt)
        : convertToKzt(Number(amount), currency, data.kzt)
      : null;
  const tableCurrencies = currencies.filter((c) => c !== "kzt");
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow dark">ДЕНЬГИ БЕЗ ГРАНИЦ</span>
        <h1>Курсы валют</h1>
        <p className="muted">
          Планируйте расходы в любой валюте. Считайте в тенге.
        </p>
      </div>
      <div className="rates-grid">
        <section className="panel converter">
          <div className="section-heading compact">
            <h2>Конвертер</h2>
            <span className="soft-badge">KZT</span>
          </div>
          <div className="form">
            <label>
              Дата курса
              <select
                aria-label="Режим даты курса"
                value={date === "latest" ? "latest" : "custom"}
                onChange={(e) =>
                  setDate(e.target.value === "latest" ? "latest" : localDate())
                }
              >
                <option value="latest">Последний доступный курс</option>
                <option value="custom">Выбрать дату</option>
              </select>
            </label>
            {date !== "latest" && (
              <label>
                Выберите дату
                <input
                  aria-label="Дата курса"
                  type="date"
                  value={date}
                  max={localDate()}
                  onChange={(e) => {
                    if (e.target.value) setDate(e.target.value);
                  }}
                />
              </label>
            )}
            <div className="converter-input">
              <label>
                Вы отдаёте, {reverse ? "KZT" : currency.toUpperCase()}
                <input
                  aria-label="Сумма для конвертации"
                  type="number"
                  min="0"
                  max={MAX_MONEY}
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <select
                aria-label="Валюта конвертера"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {currencies
                  .filter((c) => c !== "kzt")
                  .map((c) => (
                    <option key={c} value={c}>
                      {c.toUpperCase()}
                    </option>
                  ))}
              </select>
            </div>
            <div className="swap-line">
              <span />
              <button
                className="swap-button"
                aria-label="Поменять направление конвертации"
                onClick={() => setReverse(!reverse)}
              >
                <ArrowRightLeft size={19} />
              </button>
              <span />
            </div>
            <div className="converter-result">
              <span>
                Вы получаете, {reverse ? currency.toUpperCase() : "KZT"}
              </span>
              {busy ? (
                <Loading>Загружаем курс…</Loading>
              ) : (
                <strong>
                  {converted !== null
                    ? reverse
                      ? formatAmount(converted, currency)
                      : formatKzt(converted)
                    : "—"}
                </strong>
              )}
            </div>
            {!validAmount && (
              <ErrorMessage>
                Введите сумму от 0 до 1 000 000 000 000.
              </ErrorMessage>
            )}
            <ErrorMessage>{error}</ErrorMessage>
            {error && (
              <button
                className="btn secondary"
                onClick={() => setAttempt((x) => x + 1)}
              >
                <RefreshCw size={16} /> Повторить загрузку
              </button>
            )}
            {data && (
              <div className="rate-date">
                <CalendarDays size={15} /> Курс на {formatDate(data.date)}
                <span>
                  1 {currency.toUpperCase()} ={" "}
                  {data.kzt[currency]
                    ? formatKzt(1 / data.kzt[currency])
                    : "нет данных"}
                </span>
              </div>
            )}
          </div>
        </section>
        <div>
          <section className="panel rates-table-panel">
            <div className="section-heading compact">
              <h2>Валюты путешествий</h2>
              {data && <span className="live-dot">{data.date}</span>}
            </div>
            {busy ? (
              <div className="table-loading">
                <Loading>Загружаем курсы валют…</Loading>
              </div>
            ) : data ? (
              <div className="table-scroll">
                <table className="rates-table">
                  <thead>
                    <tr>
                      <th>Валюта</th>
                      <th>За 1 единицу</th>
                      <th>За 1 000 ₸</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableCurrencies.map((c) => {
                      const country = countries.find((x) => x.currency === c);
                      return (
                        <tr key={c}>
                          <td>
                            <div className="currency-cell">
                              <Flag code={country.code} />
                              <div>
                                <b>{c.toUpperCase()}</b>
                                <small>
                                  {country.name}
                                  {c === "eur" ? " и еврозона" : ""}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            {data.kzt[c] ? formatKzt(1 / data.kzt[c]) : "—"}
                          </td>
                          <td>
                            {data.kzt[c]
                              ? formatAmount(1000 * data.kzt[c], c)
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">
                Курсы недоступны. Повторите загрузку в конвертере.
              </p>
            )}
          </section>
          <aside className="rates-note">
            <Info size={19} />
            <p>
              Рыночные курсы Currency API обновляются раз в сутки и могут
              отличаться от курсов банков и обменников. Это не официальный курс
              Нацбанка РК.{" "}
              <a
                href="https://github.com/fawazahmed0/exchange-api"
                target="_blank"
                rel="noreferrer"
              >
                Об источнике <ArrowUpRight size={13} />
              </a>
            </p>
          </aside>
        </div>
      </div>
    </>
  );
}
