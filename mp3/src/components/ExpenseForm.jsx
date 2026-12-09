import { useState } from "react";
import { Modal, ErrorMessage, Loading } from "./UI";
import { currencies, categories, getCountry } from "../data/countries";
import { useTrips } from "../context/TripsContext";
import { localDate, validDate } from "../lib/dates";
import { convertToKzt, roundMoney, MAX_MONEY } from "../lib/money";
import { getRates } from "../api/rates";
export default function ExpenseForm({ trip, expense, onClose }) {
  const { dispatch } = useTrips();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const today = localDate();
  const maxDate = today < trip.endDate ? today : trip.endDate;
  const defaultDate = today < trip.startDate ? trip.startDate : maxDate;
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const amount = Number(f.get("amount")),
      currency = f.get("currency"),
      date = f.get("date");
    if (
      !Number.isFinite(amount) ||
      roundMoney(amount) <= 0 ||
      amount > MAX_MONEY
    )
      return setError("Укажите положительную сумму до 1 000 000 000 000.");
    if (
      !validDate(date) ||
      date > today ||
      date < trip.startDate ||
      date > trip.endDate
    )
      return setError(
        "Выберите дату внутри поездки, не позднее сегодняшнего дня.",
      );
    setBusy(true);
    setError("");
    try {
      // Editing a comment/category must not change the historical valuation.
      const sameConversion =
        expense &&
        expense.amount === roundMoney(amount) &&
        expense.currency === currency &&
        expense.date === date;
      const data = sameConversion
        ? null
        : currency === "kzt"
          ? { date, kzt: { kzt: 1 } }
          : await getRates(date);
      const amountKzt = sameConversion
        ? expense.amountKzt
        : convertToKzt(roundMoney(amount), currency, data.kzt);
      if (amountKzt === null || amountKzt > MAX_MONEY)
        throw new Error(
          "Курс выбранной валюты недоступен или сумма слишком велика.",
        );
      dispatch({
        type: expense ? "UPDATE_EXPENSE" : "ADD_EXPENSE",
        tripId: trip.id,
        expense: {
          id: expense?.id || crypto.randomUUID(),
          amount: roundMoney(amount),
          currency,
          amountKzt,
          date,
          rateDate: sameConversion ? expense.rateDate : data.date,
          category: f.get("category"),
          comment: f.get("comment").trim(),
          paidBy: f.get("paidBy"),
        },
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={expense ? "Редактировать расход" : "Новый расход"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <p className="muted modal-intro">
        Сохраним сумму в тенге по курсу на дату покупки.
      </p>
      <form onSubmit={submit} className="form">
        <fieldset disabled={busy}>
          <div className="form-row amount-row">
            <label>
              Сумма
              <input
                name="amount"
                type="number"
                min="0.01"
                max={MAX_MONEY}
                step="0.01"
                inputMode="decimal"
                placeholder="0,00"
                defaultValue={expense?.amount}
                required
                autoFocus
              />
            </label>
            <label>
              Валюта
              <select
                name="currency"
                defaultValue={
                  expense?.currency || getCountry(trip.country).currency
                }
              >
                {currencies.map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Категория
              <select
                name="category"
                defaultValue={expense?.category || "food"}
              >
                {Object.entries(categories).map(([key, c]) => (
                  <option key={key} value={key}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Дата расхода
              <input
                name="date"
                type="date"
                min={trip.startDate}
                max={maxDate}
                defaultValue={expense?.date || defaultDate}
                required
              />
            </label>
          </div>
          <label>
            Кто оплатил
            <select
              name="paidBy"
              defaultValue={expense?.paidBy || trip.participants[0].id}
            >
              {trip.participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Комментарий
            <input
              name="comment"
              maxLength={240}
              placeholder="Например, кофе с видом на Босфор"
              defaultValue={expense?.comment || ""}
            />
          </label>
        </fieldset>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="form-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={onClose}
            disabled={busy}
          >
            Отмена
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? (
              <Loading>Получаем курс…</Loading>
            ) : expense ? (
              "Сохранить изменения"
            ) : (
              "Добавить расход"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
