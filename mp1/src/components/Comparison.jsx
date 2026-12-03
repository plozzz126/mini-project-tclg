import { ArrowRight, MapPin, RefreshCw } from "lucide-react";
import { useCityData } from "../hooks/useCityData";
import { CITIES, cityKey, countryName } from "../lib/cities";
import { airLevel } from "../lib/air";
import { temperature, weatherDescription } from "../lib/format";
import { Badge, ErrorState, Loading, Pollutant, WeatherIcon } from "./Cards";
import CitySearch from "./CitySearch";

function CompareCard({ city, data, onRetry }) {
  const current = data.air.data?.current;
  const weather = data.weather.data?.current;
  return (
    <section className="card compare-card">
      <div className="compare-location">
        <MapPin size={18} />
        <h3>{city.name}</h3>
        <span>{countryName(city) || "Текущие координаты"}</span>
      </div>
      {["idle", "loading"].includes(data.air.status) ? (
        <Loading />
      ) : data.air.status === "error" ? (
        <ErrorState message={data.air.error} onRetry={onRetry} />
      ) : (
        <>
          <Badge level={airLevel(current.pm2_5, current.pm10)} />
          <div className="pollutant-grid">
            <Pollutant value={current.pm2_5} type="pm2_5" compact />
            <Pollutant value={current.pm10} type="pm10" compact />
          </div>
        </>
      )}
      <div className="compare-weather">
        {data.weather.status === "success" ? (
          <>
            <WeatherIcon code={weather.weather_code} size={30} />
            <strong>{temperature(weather.temperature_2m)}</strong>
            <span>{weatherDescription(weather.weather_code)}</span>
          </>
        ) : data.weather.status === "error" ? (
          <ErrorState message={data.weather.error} onRetry={onRetry} />
        ) : (
          <span role="status">Загружаем погоду…</span>
        )}
      </div>
    </section>
  );
}

export default function Comparison({
  city,
  primaryData,
  comparisonCity,
  onComparisonCity,
  refreshToken,
  onRetry,
}) {
  const secondaryData = useCityData(comparisonCity, refreshToken);
  const primary = primaryData.air.data?.current;
  const secondary = secondaryData.air.data?.current;
  const hasValues = [primary?.pm2_5, secondary?.pm2_5].every(
    (v) => typeof v === "number" && Number.isFinite(v) && v >= 0,
  );
  const difference = hasValues
    ? Math.abs(primary.pm2_5 - secondary.pm2_5)
    : null;
  const cleaner = hasValues
    ? primary.pm2_5 < secondary.pm2_5
      ? city
      : comparisonCity
    : null;
  return (
    <section className="comparison-section">
      <div className="section-intro">
        <div>
          <span className="eyebrow">ДВА ГОРОДА, ОДИН ВЗГЛЯД</span>
          <h2>Где воздух чище?</h2>
          <p>Сравните текущие показатели двух городов.</p>
        </div>
        <button className="button button-secondary" onClick={onRetry}>
          <RefreshCw size={16} /> Обновить
        </button>
      </div>
      <div className="compare-picker">
        <span>
          {city.name}
          <ArrowRight size={18} />
        </span>
        <label>
          Сравнить с
          <select
            value={
              CITIES.some((c) => cityKey(c) === cityKey(comparisonCity))
                ? cityKey(comparisonCity)
                : "custom"
            }
            onChange={(event) =>
              onComparisonCity(
                CITIES.find((c) => cityKey(c) === event.target.value),
              )
            }
          >
            {CITIES.filter((c) => cityKey(c) !== cityKey(city)).map((c) => (
              <option key={c.id} value={cityKey(c)}>
                {c.name}
                {countryName(c) ? `, ${countryName(c)}` : ""}
              </option>
            ))}
            {!CITIES.some((c) => cityKey(c) === cityKey(comparisonCity)) && (
              <option value="custom">
                {comparisonCity.name}
                {countryName(comparisonCity)
                  ? `, ${countryName(comparisonCity)}`
                  : ""}
              </option>
            )}
          </select>
        </label>
        <CitySearch
          compact
          onSelect={(selected) => {
            if (cityKey(selected) !== cityKey(city)) onComparisonCity(selected);
          }}
        />
      </div>
      <div className="comparison-grid">
        <CompareCard city={city} data={primaryData} onRetry={onRetry} />
        <CompareCard
          city={comparisonCity}
          data={secondaryData}
          onRetry={onRetry}
        />
      </div>
      {hasValues && (
        <div className="comparison-insight">
          {difference < 0.05 ? (
            "Показатели PM2.5 в обоих городах практически одинаковы."
          ) : (
            <>
              В городе <strong>{cleaner.name}</strong> концентрация PM2.5 ниже
              на{" "}
              <strong>
                {difference.toLocaleString("ru-RU", {
                  maximumFractionDigits: 1,
                })}{" "}
                мкг/м³
              </strong>
              .
            </>
          )}{" "}
          <span>
            Это сравнение только мелких частиц; учитывайте также PM10 и погоду.
          </span>
        </div>
      )}
    </section>
  );
}
