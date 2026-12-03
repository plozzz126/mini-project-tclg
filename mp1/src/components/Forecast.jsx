import { useState } from "react";
import { ArrowDown, Clock3, PanelsTopLeft } from "lucide-react";
import {
  bestVentilationHours,
  nextHours,
  pollutantLevel,
  LEVELS,
  validValue,
} from "../lib/air";
import { localDay, localTime, number } from "../lib/format";
import { ErrorState, Loading } from "./Cards";

export default function Forecast({ resource, now, onRetry }) {
  const [type, setType] = useState("pm2_5");
  const hours = nextHours(resource.data?.hourly, now);
  const best = bestVentilationHours(hours, now);
  const timezone = resource.data?.timezone || "UTC";
  const field = type === "pm2_5" ? "pm25" : "pm10";
  const max = Math.max(
    20,
    ...hours.map((hour) => (validValue(hour[field]) ? hour[field] : 0)),
  );
  const suitable = best.filter((hour) => hour.suitable);
  return (
    <div className="forecast-layout">
      <section
        className="card forecast-card"
        aria-label="Почасовой прогноз частиц"
      >
        <div className="card-heading">
          <div>
            <h3>Воздух в ближайшие 24 часа</h3>
            <p>Концентрация частиц, мкг/м³ · время города</p>
          </div>
          <div className="segmented" aria-label="Тип частиц">
            {["pm2_5", "pm10"].map((item) => (
              <button
                key={item}
                aria-pressed={type === item}
                className={type === item ? "active" : ""}
                onClick={() => setType(item)}
              >
                {item === "pm2_5" ? "PM2.5" : "PM10"}
              </button>
            ))}
          </div>
        </div>
        {["idle", "loading"].includes(resource.status) ? (
          <Loading text="Загружаем прогноз" />
        ) : resource.status === "error" ? (
          <ErrorState message={resource.error} onRetry={onRetry} />
        ) : !hours.some((hour) => validValue(hour[field])) ? (
          <div className="empty-inline">
            Для этого показателя пока нет почасового прогноза.
          </div>
        ) : (
          <>
            <div className="chart-summary">
              <span className="chart-dot" />{" "}
              {type === "pm2_5" ? "PM2.5" : "PM10"}
              <span>Наведите на столбик, чтобы увидеть значение</span>
            </div>
            <div className="chart-scroll">
              <div
                className="bar-chart"
                role="group"
                aria-label={`Прогноз ${type === "pm2_5" ? "PM2.5" : "PM10"} на сутки`}
              >
                <div className="chart-grid" aria-hidden="true">
                  <span>{number(max, 0)}</span>
                  <span>{number(max / 2, 0)}</span>
                  <span>0</span>
                </div>
                <div className="bars">
                  {hours.map((hour, index) => {
                    const value = hour[field];
                    const level = pollutantLevel(value, type);
                    const time = localTime(hour.time, timezone);
                    const date = localDay(hour.time, timezone);
                    return (
                      <div className="bar-column" key={hour.time}>
                        <button
                          className={`bar ${level === null ? "missing" : ""}`}
                          style={{
                            height: validValue(value)
                              ? `${Math.max(3, (value / max) * 100)}%`
                              : "3px",
                            background:
                              level === null ? "#d7ddda" : LEVELS[level].color,
                          }}
                          aria-label={`${date}, ${time}: ${number(value)} мкг/м³`}
                        >
                          <span className="bar-tooltip">
                            {date}, {time}
                            <strong>{number(value)} мкг/м³</strong>
                          </span>
                        </button>
                        <span className="bar-label">
                          {index % 3 === 0 ? time : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="chart-legend">
              <span>
                <i style={{ background: LEVELS[0].color }} />
                Хороший
              </span>
              <span>
                <i style={{ background: LEVELS[1].color }} />
                Приемлемый
              </span>
              <span>
                <i style={{ background: LEVELS[2].color }} />
                Умеренный
              </span>
              <span>
                <i style={{ background: LEVELS[3].color }} />
                Плохой и выше
              </span>
            </div>
          </>
        )}
      </section>
      <section
        className="card ventilation-card"
        aria-label="Часы для проветривания"
      >
        <div className="card-heading">
          <span className="heading-with-icon">
            <PanelsTopLeft size={18} /> Когда проветривать
          </span>
          <Clock3 size={17} />
        </div>
        <p className="ventilation-description">
          Наиболее чистые часы в ближайшие сутки
        </p>
        {["idle", "loading"].includes(resource.status) ? (
          <Loading text="Ищем лучшие часы" />
        ) : !best.length ? (
          <div className="empty-inline">
            Пока недостаточно данных для выбора времени.
          </div>
        ) : (
          <>
            <div className="ventilation-hours">
              {best.map((hour) => (
                <div key={hour.time}>
                  <span
                    className={`window-dot ${hour.suitable ? "" : "caution"}`}
                  />
                  <div>
                    <strong>
                      {localTime(hour.time, timezone)} –{" "}
                      {localTime(hour.time + 3600, timezone)}
                    </strong>
                    <small>{localDay(hour.time, timezone)}</small>
                  </div>
                  <span className="window-value">
                    {number(hour.pm25)}
                    <small>PM2.5</small>
                  </span>
                </div>
              ))}
            </div>
            <p
              className={`ventilation-tip ${suitable.length ? "" : "caution"}`}
            >
              <ArrowDown size={16} />
              {suitable.length
                ? "В отмеченные зелёным часы оба показателя невысокие."
                : "Даже в эти часы загрязнение повышено. Лучше дождаться улучшения."}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
