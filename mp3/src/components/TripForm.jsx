import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { Modal, ErrorMessage } from "./UI";
import { countries, getCountry } from "../data/countries";
import { localDate, validDate, addDays } from "../lib/dates";
import { roundMoney, MAX_MONEY } from "../lib/money";
import { useTrips } from "../context/TripsContext";
export default function TripForm({ onClose }) {
  const { dispatch } = useTrips();
  const navigate = useNavigate();
  const [country, setCountry] = useState("TR");
  const [error, setError] = useState("");
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = form.get("name").trim() || getCountry(country).city;
    const budget = Number(form.get("budget"));
    const startDate = form.get("startDate");
    const endDate = form.get("endDate");
    const names = form
      .get("participants")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (
      !Number.isFinite(budget) ||
      roundMoney(budget) <= 0 ||
      budget > MAX_MONEY
    )
      return setError("Укажите бюджет от 0,01 до 1 000 000 000 000 ₸.");
    if (!validDate(startDate) || !validDate(endDate) || endDate < startDate)
      return setError("Дата возвращения должна быть не раньше даты отъезда.");
    if (
      !names.length ||
      names.length > 8 ||
      new Set(names.map((s) => s.toLowerCase())).size !== names.length
    )
      return setError(
        "Добавьте от 1 до 8 участников с разными именами через запятую.",
      );
    const id = crypto.randomUUID();
    dispatch({
      type: "ADD_TRIP",
      trip: {
        id,
        name,
        country,
        budget: roundMoney(budget),
        startDate,
        endDate,
        participants: names.map((name) => ({ id: crypto.randomUUID(), name })),
        expenses: [],
      },
    });
    onClose();
    navigate(`/trip/${id}`);
  }
  return (
    <Modal title="Куда отправимся?" onClose={onClose}>
      <p className="muted modal-intro">
        Задайте бюджет в тенге. Остальные валюты мы посчитаем.
      </p>
      <form onSubmit={submit} className="form">
        <label>
          Название поездки
          <input
            name="name"
            placeholder="Например, осень в Стамбуле"
            maxLength={80}
          />
        </label>
        <label>
          Страна
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} · {c.currency.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          Бюджет, ₸
          <input
            name="budget"
            type="number"
            inputMode="decimal"
            min="0.01"
            max={MAX_MONEY}
            step="0.01"
            placeholder="500 000"
            required
          />
        </label>
        <div className="form-row">
          <label>
            Дата отъезда
            <input
              name="startDate"
              type="date"
              defaultValue={localDate()}
              required
            />
          </label>
          <label>
            Дата возвращения
            <input
              name="endDate"
              type="date"
              defaultValue={addDays(localDate(), 7)}
              required
            />
          </label>
        </div>
        <label>
          <span className="label-icon">
            <Users size={16} /> Участники
          </span>
          <input
            name="participants"
            defaultValue="Я"
            maxLength={400}
            required
          />
          <small>
            Имена через запятую, до 8 человек. Расходы делятся поровну.
          </small>
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="btn primary" type="submit">
            Создать поездку <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
