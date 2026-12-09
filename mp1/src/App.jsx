import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronRight,
  Heart,
  LayoutDashboard,
  Leaf,
  LocateFixed,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Scale,
  ShieldCheck,
  Wind,
  X,
} from "lucide-react";
import {
  CITIES,
  QUICK_CITIES,
  cityKey,
  isCity,
  countryCode,
  countryName,
  cityLocation,
} from "./lib/cities";
import { LEVELS, THRESHOLDS } from "./lib/air";
import { localDay, localTime } from "./lib/format";
import { readStored, writeStored } from "./lib/storage";
import { useCityData } from "./hooks/useCityData";
import CitySearch from "./components/CitySearch";
import { AdviceCard, AirCard, WeatherCard } from "./components/Cards";
import Forecast from "./components/Forecast";
import Comparison from "./components/Comparison";

const NAV = [
  { id: "overview", label: "Обзор города", icon: LayoutDashboard },
  { id: "compare", label: "Сравнение городов", icon: Scale },
  { id: "favorites", label: "Избранное", icon: Heart },
];

export default function App() {
  const [city, setCity] = useState(() => {
    const saved = readStored("last-city");
    return isCity(saved) ? saved : CITIES[0];
  });
  const [favorites, setFavorites] = useState(() => {
    const saved = readStored("favorites", [CITIES[0], CITIES[1], CITIES[3]]);
    return Array.isArray(saved) ? saved.filter(isCity).slice(0, 20) : [];
  });
  const [view, setView] = useState("overview");
  const [comparisonCity, setComparisonCity] = useState(() =>
    CITIES.find((candidate) => cityKey(candidate) !== cityKey(city)),
  );
  const [refreshToken, setRefreshToken] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [geo, setGeo] = useState({ status: "idle", error: "" });
  const data = useCityData(city, refreshToken);
  const dialog = useRef(null);
  const mounted = useRef(true);
  const geoRequest = useRef(0);
  const isFavorite = favorites.some(
    (favorite) => cityKey(favorite) === cityKey(city),
  );
  const loading =
    data.weather.status === "loading" || data.air.status === "loading";
  const timezone =
    data.weather.data?.timezone ||
    data.air.data?.timezone ||
    city.timezone ||
    "UTC";
  const refresh = () => {
    setNow(Date.now());
    setRefreshToken((token) => token + 1);
  };

  useEffect(() => {
    writeStored("favorites", favorites);
  }, [favorites]);
  useEffect(() => {
    writeStored("last-city", city);
  }, [city]);
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 60_000);
    const update = setInterval(
      () => setRefreshToken((token) => token + 1),
      15 * 60_000,
    );
    return () => {
      clearInterval(clock);
      clearInterval(update);
    };
  }, []);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const selectCity = (selected) => {
    geoRequest.current += 1;
    setGeo({ status: "idle", error: "" });
    setCity(selected);
    setNow(Date.now());
    setView("overview");
    if (cityKey(selected) === cityKey(comparisonCity))
      setComparisonCity(
        CITIES.find((candidate) => cityKey(candidate) !== cityKey(selected)),
      );
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setGeo({
        status: "error",
        error: "Браузер не поддерживает геолокацию. Выберите город в поиске.",
      });
      return;
    }
    const requestId = ++geoRequest.current;
    setGeo({ status: "loading", error: "" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!mounted.current || requestId !== geoRequest.current) return;
        // Open-Meteo has no reverse geocoder: keep the actual position and label it honestly.
        selectCity({
          name: "Моё местоположение",
          admin1: "Текущие координаты",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        if (!mounted.current || requestId !== geoRequest.current) return;
        setGeo({
          status: "error",
          error:
            error.code === 1
              ? "Доступ к местоположению запрещён. Разрешите его в настройках браузера или выберите город вручную."
              : error.code === 3
                ? "Не удалось определить местоположение за 10 секунд. Попробуйте ещё раз."
                : "Местоположение недоступно. Выберите город вручную.",
        });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const toggleFavorite = () =>
    setFavorites((previous) =>
      isFavorite
        ? previous.filter((favorite) => cityKey(favorite) !== cityKey(city))
        : [...previous.slice(-19), city],
    );
  const showMethod = () => dialog.current?.showModal();
  const acquiredTimes = [data.weather.savedAt, data.air.savedAt].filter(
    Number.isFinite,
  );
  const allCached = data.weather.fromCache && data.air.fromCache;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        К содержимому
      </a>
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            setView("overview");
          }}
          aria-label="Чем дышим — на главную"
        >
          <span className="brand-mark">
            <Wind size={27} />
          </span>
          <span>
            чем дышим<span className="brand-dot">.</span>
            <small>ПОГОДА И ВОЗДУХ</small>
          </span>
        </a>
        <div className="sidebar-content">
          <div className="nav-caption">ВАШ КАЖДЫЙ ДЕНЬ</div>
          <nav aria-label="Главная навигация">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={view === id ? "active" : ""}
                onClick={() => setView(id)}
                aria-current={view === id ? "page" : undefined}
              >
                <Icon size={19} />
                <span>{label}</span>
                {id === "favorites" && <small>{favorites.length}</small>}
                {view === id && <span className="nav-active-dot" />}
              </button>
            ))}
          </nav>
          <div className="sidebar-cities">
            <div className="nav-caption">
              БЫСТРЫЙ ВЫБОР <MapPin size={13} />
            </div>
            {QUICK_CITIES.map((candidate) => (
              <button
                key={candidate.id}
                className={
                  cityKey(candidate) === cityKey(city) ? "selected" : ""
                }
                onClick={() => selectCity(candidate)}
                title={cityLocation(candidate)}
              >
                <span className="city-bullet" />
                {candidate.name}
                <small>{countryCode(candidate)}</small>
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
          <div className="sidebar-bottom">
            <div className="sidebar-tip">
              <span className="tip-leaf">
                <Leaf size={23} />
              </span>
              <strong>Вдохните спокойнее</strong>
              <p>Маленькие решения сегодня — забота о себе каждый день.</p>
              <button onClick={showMethod}>
                Как читать показатели <ArrowUpRight size={14} />
              </button>
            </div>
            <div className="sidebar-credit">
              <span className="tiny-dot" /> Сделано для жизни в городе
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Города мира
            <ChevronRight size={14} />
            <span>
              {view === "overview"
                ? "Обзор города"
                : view === "compare"
                  ? "Сравнение"
                  : "Избранное"}
            </span>
          </div>
          <div className="topbar-right">
            <span className="live-label">
              <i /> Данные Open-Meteo
            </span>
            <span
              className="country-tag"
              title={countryName(city) || "Текущие координаты"}
            >
              {countryCode(city) || "МИР"}
            </span>
          </div>
        </header>
        <main id="main">
          <section className="page-intro">
            <div>
              <div className="intro-eyebrow">
                <span /> ПОГОДА И КАЧЕСТВО ВОЗДУХА
              </div>
              <h1>
                Знайте, чем вы дышите<span>.</span>
              </h1>
              <p>Планируйте прогулки и открывайте окна в подходящее время.</p>
            </div>
            <div className="today">
              <span>{localDay(now / 1000, timezone)}</span>
              <small>Время в городе · {localTime(now / 1000, timezone)}</small>
            </div>
          </section>
          <div className="search-row">
            <CitySearch onSelect={selectCity} />
            <button
              className="button button-secondary location-button"
              onClick={locate}
              disabled={geo.status === "loading"}
            >
              {geo.status === "loading" ? (
                <LoaderCircle className="spin" size={17} />
              ) : (
                <LocateFixed size={17} />
              )}
              {geo.status === "loading" ? "Определяем…" : "Мой город"}
            </button>
          </div>
          {geo.error && (
            <div className="inline-alert" role="alert">
              {geo.error}
              <button
                className="icon-button"
                aria-label="Закрыть сообщение"
                onClick={() => setGeo({ status: "idle", error: "" })}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {favorites.length > 0 && (
            <div className="favorites-strip">
              <span>
                <Bookmark size={14} /> Избранное
              </span>
              {favorites.map((favorite) => (
                <button
                  key={cityKey(favorite)}
                  className={
                    cityKey(favorite) === cityKey(city) ? "selected" : ""
                  }
                  onClick={() => selectCity(favorite)}
                  title={cityLocation(favorite)}
                >
                  {favorite.name}
                </button>
              ))}
            </div>
          )}
          {view === "overview" ? (
            <>
              <div className="city-heading">
                <div>
                  <div className="city-title">
                    <MapPin size={23} />
                    <h2>{city.name}</h2>
                    <span className="city-country">
                      {city.name === "Моё местоположение"
                        ? `${city.latitude.toFixed(2)}°, ${city.longitude.toFixed(2)}°`
                        : countryName(city)}
                    </span>
                  </div>
                  <p className="update-status" role="status">
                    {loading
                      ? "Получаем актуальные данные…"
                      : acquiredTimes.length
                        ? `${allCached ? "Из кеша" : "Получено"} в ${localTime(Math.min(...acquiredTimes) / 1000, timezone)} · обновление каждые 15 минут`
                        : "Данные временно недоступны"}
                  </p>
                </div>
                <div className="city-actions">
                  <button
                    className={`button favorite-button ${isFavorite ? "saved" : ""}`}
                    onClick={toggleFavorite}
                    aria-pressed={isFavorite}
                  >
                    {isFavorite ? <Check size={16} /> : <Heart size={16} />}
                    {isFavorite ? "В избранном" : "В избранное"}
                  </button>
                  <button
                    className="button refresh-button"
                    onClick={refresh}
                    disabled={loading}
                    aria-label="Обновить данные"
                  >
                    <RefreshCw size={17} className={loading ? "spin" : ""} />
                  </button>
                </div>
              </div>
              <div className="overview-grid">
                <WeatherCard
                  resource={data.weather}
                  city={city}
                  onRetry={refresh}
                />
                <AirCard
                  resource={data.air}
                  onRetry={refresh}
                  onMethod={showMethod}
                />
              </div>
              <AdviceCard resource={data.air} />
              <Forecast resource={data.air} now={now} onRetry={refresh} />
              <div className="compare-banner">
                <span className="compare-banner-icon">
                  <Scale size={24} />
                </span>
                <div>
                  <strong>А что с воздухом в другом городе?</strong>
                  <p>Сравните показатели и найдите разницу.</p>
                </div>
                <button onClick={() => setView("compare")}>
                  Сравнить города <ArrowRight size={17} />
                </button>
              </div>
            </>
          ) : view === "compare" ? (
            <Comparison
              city={city}
              primaryData={data}
              comparisonCity={comparisonCity}
              onComparisonCity={setComparisonCity}
              refreshToken={refreshToken}
              onRetry={refresh}
            />
          ) : (
            <section className="favorites-page">
              <div className="section-intro">
                <div>
                  <span className="eyebrow">ВАШИ МЕСТА</span>
                  <h2>Города под рукой</h2>
                  <p>Избранное сохраняется в этом браузере.</p>
                </div>
                <Heart size={25} />
              </div>
              {favorites.length ? (
                <div className="favorite-cards">
                  {favorites.map((favorite) => (
                    <div className="card favorite-city" key={cityKey(favorite)}>
                      <MapPin size={23} />
                      <button
                        className="favorite-city-link"
                        onClick={() => selectCity(favorite)}
                      >
                        <strong>{favorite.name}</strong>
                        <span>{cityLocation(favorite)}</span>
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Удалить ${favorite.name} из избранного`}
                        onClick={() =>
                          setFavorites((previous) =>
                            previous.filter(
                              (item) => cityKey(item) !== cityKey(favorite),
                            ),
                          )
                        }
                      >
                        <X size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card empty-favorites">
                  <Heart size={35} />
                  <h3>Здесь будут ваши города</h3>
                  <p>Найдите город и нажмите «В избранное» в его обзоре.</p>
                  <button
                    className="button button-primary"
                    onClick={() => setView("overview")}
                  >
                    Открыть обзор <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </section>
          )}
          <footer>
            <div>
              <Wind size={17} />
              <span>чем дышим.</span>
              <small>Забота о себе начинается с воздуха.</small>
            </div>
            <p>
              Данные:{" "}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
              >
                Open-Meteo
              </a>{" "}
              ·{" "}
              <a
                href="https://atmosphere.copernicus.eu/"
                target="_blank"
                rel="noreferrer"
              >
                CAMS
              </a>
              <button onClick={showMethod}>
                О показателях <ArrowUpRight size={12} />
              </button>
            </p>
          </footer>
        </main>
      </div>
      <dialog
        ref={dialog}
        className="method-dialog"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="dialog-heading">
          <span className="eyebrow">ПОНЯТНО О ВОЗДУХЕ</span>
          <button
            className="icon-button"
            aria-label="Закрыть описание показателей"
            onClick={() => dialog.current.close()}
          >
            <X size={20} />
          </button>
        </div>
        <h2>Что означают цифры?</h2>
        <p>
          PM2.5 и PM10 — взвешенные частицы диаметром до 2,5 и 10 микрометров.
          Концентрация указана в мкг/м³. Чем ниже значение, тем меньше частиц.
        </p>
        <p>
          Цвета соответствуют часовым диапазонам EEA (редакция 2024) из
          документации Open-Meteo. Общая оценка выбирается по худшему из двух
          показателей. Это оценка частиц, а не полный AQI: газы здесь не
          учитываются.
        </p>
        <div className="method-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Уровень</th>
                <th>PM2.5</th>
                <th>PM10</th>
              </tr>
            </thead>
            <tbody>
              {LEVELS.map((level, i) => (
                <tr key={level.tone}>
                  <td>
                    <i style={{ background: level.color }} />
                    {level.label}
                  </td>
                  <td>
                    {i === 5
                      ? "> 140"
                      : `${i ? "> " + THRESHOLDS.pm2_5[i - 1] : "0"} – ${THRESHOLDS.pm2_5[i]}`}
                  </td>
                  <td>
                    {i === 5
                      ? "> 270"
                      : `${i ? "> " + THRESHOLDS.pm10[i - 1] : "0"} – ${THRESHOLDS.pm10[i]}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>Проветривание:</strong> выбираем до трёх будущих часов с
          наименьшим относительным загрязнением по обоим показателям. Зелёная
          отметка — PM2.5 ≤ 15 и PM10 ≤ 45. Если подходящих часов нет,
          показываем относительный минимум с предупреждением.
        </p>
        <p>
          <ShieldCheck size={16} /> Это модельный прогноз для района, а не
          измерение у вашего окна. Рекомендации ориентировочные; учитывайте
          самочувствие и указания врача.
        </p>
        <a
          className="text-button"
          href="https://open-meteo.com/en/docs/air-quality-api"
          target="_blank"
          rel="noreferrer"
        >
          Источники и методика <ArrowUpRight size={15} />
        </a>
      </dialog>
    </div>
  );
}
