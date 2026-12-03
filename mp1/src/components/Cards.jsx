import {
  AlertCircle,
  ArrowUpRight,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Leaf,
  Moon,
  RefreshCw,
  Sun,
  Wind,
  Footprints,
  PanelsTopLeft,
  Info,
} from "lucide-react";
import { airLevel, getAdvice, LEVELS, pollutantLevel } from "../lib/air";
import {
  localDay,
  localTime,
  number,
  temperature,
  weatherDescription,
} from "../lib/format";

export function Loading({ text = "Получаем свежие данные" }) {
  return (
    <div className="loading-state" role="status">
      <div className="skeleton wide" />
      <div className="skeleton short" />
      <div className="skeleton" />
      <span>{text}…</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state" role="alert">
      <AlertCircle size={24} />
      <strong>Не удалось получить данные</strong>
      <p>{message}</p>
      <button className="text-button" onClick={onRetry}>
        <RefreshCw size={15} /> Повторить
      </button>
    </div>
  );
}

export function Badge({ level }) {
  return (
    <span
      className={`badge ${level === null ? "unknown" : LEVELS[level].tone}`}
    >
      <i />
      {level === null ? "Нет данных" : LEVELS[level].label}
    </span>
  );
}

export function WeatherIcon({ code, isDay = 1, size = 64 }) {
  const Icon =
    code === 0
      ? isDay
        ? Sun
        : Moon
      : [1, 2].includes(code)
        ? CloudSun
        : [71, 73, 75, 77, 85, 86].includes(code)
          ? CloudSnow
          : [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)
            ? CloudRain
            : Cloud;
  return <Icon size={size} strokeWidth={1.3} aria-hidden="true" />;
}

export function WeatherCard({ resource, city, onRetry }) {
  const current = resource.data?.current;
  return (
    <section className="card weather-card" aria-label="Текущая погода">
      <div className="card-heading">
        <span>Погода сейчас</span>
        <span className="eyebrow">
          {current
            ? localTime(current.time, resource.data.timezone)
            : "В вашем городе"}
        </span>
      </div>
      {resource.status === "loading" || resource.status === "idle" ? (
        <Loading text="Узнаём погоду" />
      ) : resource.status === "error" ? (
        <ErrorState message={resource.error} onRetry={onRetry} />
      ) : (
        <>
          <div className="weather-main">
            <div>
              <div className="temperature">
                {temperature(current.temperature_2m)}
                <span>C</span>
              </div>
              <p>{weatherDescription(current.weather_code)}</p>
            </div>
            <div className="weather-symbol">
              <WeatherIcon code={current.weather_code} isDay={current.is_day} />
            </div>
          </div>
          <div className="feels-like">
            Ощущается как {temperature(current.apparent_temperature)}
          </div>
          <svg
            className="mountains"
            viewBox="0 0 500 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 75 65 50 120 67 210 8 280 70 345 30 425 73 470 45 500 62V100H0Z"
              fill="var(--mountain-back)"
            />
            <path
              d="m178 29 32-21 32 29-19-7-12 7-12-11Z"
              fill="var(--mountain-snow)"
            />
            <path
              d="M0 84 75 64 145 90 270 42 340 90 420 63 500 87V100H0Z"
              fill="var(--mountain-front)"
            />
          </svg>
          <div className="weather-details">
            <span>
              <Wind size={16} /> {number(current.wind_speed_10m)}{" "}
              <small>м/с</small>
            </span>
            <span>
              <Droplets size={16} /> {number(current.relative_humidity_2m, 0)}
              <small>%</small>
            </span>
            <span className="city-coordinate">
              {Math.abs(city.latitude).toFixed(2)}°{" "}
              {city.latitude < 0 ? "ю. ш." : "с. ш."}
            </span>
          </div>
        </>
      )}
    </section>
  );
}

export function Pollutant({ value, type, compact = false }) {
  const level = pollutantLevel(value, type);
  return (
    <div className={`pollutant ${compact ? "small" : ""}`}>
      <div className="pollutant-label">
        <span>{type === "pm2_5" ? "PM2.5" : "PM10"}</span>
        <span>{type === "pm2_5" ? "Мелкие частицы" : "Крупные частицы"}</span>
      </div>
      <div className="pollutant-value">
        {number(value)} <small>мкг/м³</small>
      </div>
      <div className="level-track" aria-hidden="true">
        {LEVELS.map((l, i) => (
          <span
            key={l.tone}
            style={{
              background: l.color,
              opacity: level === null || i > level ? 0.18 : 1,
            }}
          />
        ))}
      </div>
      <span
        className={`pollutant-status ${level === null ? "" : LEVELS[level].tone}`}
      >
        {level === null ? "Нет данных" : LEVELS[level].label}
      </span>
    </div>
  );
}

export function AirCard({ resource, onRetry, onMethod }) {
  const current = resource.data?.current;
  const level = airLevel(current?.pm2_5, current?.pm10);
  return (
    <section className="card air-card" aria-label="Качество воздуха">
      <div className="card-heading">
        <span>Качество воздуха</span>
        <button
          className="icon-button"
          aria-label="Как оценивается качество воздуха"
          onClick={onMethod}
        >
          <Info size={17} />
        </button>
      </div>
      {resource.status === "loading" || resource.status === "idle" ? (
        <Loading text="Проверяем качество воздуха" />
      ) : resource.status === "error" ? (
        <ErrorState message={resource.error} onRetry={onRetry} />
      ) : (
        <>
          <div className="air-headline">
            <div
              className={`air-icon ${level === null ? "unknown" : LEVELS[level].tone}`}
            >
              <Leaf size={25} />
            </div>
            <div>
              <h3>
                {level === null ? "Неполные данные" : LEVELS[level].short}
              </h3>
              <p>Оценка по двум видам частиц</p>
            </div>
            <Badge level={level} />
          </div>
          <div className="pollutant-grid">
            <Pollutant value={current.pm2_5} type="pm2_5" />
            <Pollutant value={current.pm10} type="pm10" />
          </div>
          <p className="card-note">
            Модель на {localDay(current.time, resource.data.timezone)},{" "}
            {localTime(current.time, resource.data.timezone)}. Чем меньше
            значение, тем меньше частиц в воздухе.
          </p>
        </>
      )}
    </section>
  );
}

export function AdviceCard({ resource }) {
  const current = resource.data?.current;
  const level = airLevel(current?.pm2_5, current?.pm10);
  const advice = getAdvice(level);
  const loading = ["idle", "loading"].includes(resource.status);
  return (
    <section
      className={`advice-card ${level !== null && level >= 2 ? "caution" : ""}`}
      aria-label="Рекомендации"
    >
      <div className="advice-title">
        <span className="advice-icon">
          <Leaf size={20} />
        </span>
        <div>
          <span className="eyebrow">ВАШ ПЛАН НА СЕГОДНЯ</span>
          <h3>
            {loading ? "Скоро подскажем, как спланировать день" : advice.title}
          </h3>
        </div>
        <ArrowUpRight size={21} aria-hidden="true" />
      </div>
      {loading ? (
        <p className="advice-loading">
          Проверяем уровень частиц в вашем городе…
        </p>
      ) : (
        <div className="advice-grid">
          <div>
            <Footprints size={20} />
            <div>
              <strong>На прогулку</strong>
              <p>{advice.walk}</p>
            </div>
          </div>
          <div>
            <PanelsTopLeft size={20} />
            <div>
              <strong>Открыть окно</strong>
              <p>{advice.window}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
