import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { getQuakes, loadInitialQuakes, searchCity } from "./api/index.js";
import {
  CITIES,
  defaultFilters,
  filtersSearch,
  readFilters,
  today,
  validateFilters,
} from "./lib/filters.js";
import {
  formatAlmaty,
  magClass,
  MAG_CLASSES,
  quakesCsv,
  sortQuakes,
  yearlyCounts,
} from "./lib/quakes.js";
import Icon from "./components/Icon.jsx";

const QuakeMap = lazy(() => import("./components/QuakeMap.jsx"));
const number = (value, digits = 0) =>
  value == null
    ? "—"
    : value.toLocaleString("ru-RU", { maximumFractionDigits: digits });
const dateLabel = (date) => date.split("-").reverse().join(".");

export default function App() {
  const [filters, setFilters] = useState(() =>
    readFilters(window.location.search),
  );
  const [cityQuery, setCityQuery] = useState(filters.city.name);
  const [cities, setCities] = useState([]);
  const [cityStatus, setCityStatus] = useState("");
  const [cityBusy, setCityBusy] = useState(false);
  const [loadedResult, setResult] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [sort, setSort] = useState("time");
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState("");
  const requestRef = useRef(null);
  const cityRequestRef = useRef(null);
  const cityTimerRef = useRef(null);
  const lastSearchRef = useRef(null);
  const noticeTimer = useRef(null);
  const result =
    loadedResult &&
    filtersSearch(loadedResult.filters) === filtersSearch(filters)
      ? loadedResult
      : null;

  function flash(message) {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), 4000);
  }

  async function runSearch(next) {
    requestRef.current?.abort();
    const validation = validateFilters(next);
    if (validation) {
      setError(validation);
      setStatus("error");
      return;
    }
    lastSearchRef.current = filtersSearch(next);
    const controller = new AbortController();
    requestRef.current = controller;
    setStatus("loading");
    setError("");
    setResult(null);
    setSelectedId(null);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${filtersSearch(next)}`,
    );
    try {
      const page = await loadInitialQuakes(next, controller.signal);
      if (controller.signal.aborted) return;
      setResult({
        ...page,
        nextOffset: page.received + 1,
        hasMore: page.received > 0 && page.received < page.total,
      });
      setStatus("success");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof TypeError
          ? "Не удалось связаться с USGS. Проверьте интернет и повторите поиск."
          : err.message,
      );
      setStatus("error");
    }
  }

  useEffect(() => {
    const key = filtersSearch(filters);
    if (lastSearchRef.current === key && !requestRef.current?.signal.aborted)
      return;
    const validation = validateFilters(filters);
    requestRef.current?.abort();
    if (validation) {
      setError(validation);
      setStatus("error");
      return;
    }
    setStatus("loading");
    setError("");
    const timer = setTimeout(() => {
      if (lastSearchRef.current !== key || requestRef.current?.signal.aborted)
        runSearch(filters);
    }, 350);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      cityRequestRef.current?.abort();
      clearTimeout(cityTimerRef.current);
      clearTimeout(noticeTimer.current);
    };
  }, []);

  async function lookupCities(query, selectFirst = false) {
    if (selectFirst) clearTimeout(cityTimerRef.current);
    cityRequestRef.current?.abort();
    if (query.trim().length < 2) {
      setCityStatus("Введите хотя бы 2 буквы.");
      setCities([]);
      setCityBusy(false);
      return;
    }
    const controller = new AbortController();
    cityRequestRef.current = controller;
    setCityBusy(true);
    setCityStatus("");
    setCities([]);
    try {
      const found = await searchCity(query, controller.signal);
      if (controller.signal.aborted) return;
      if (selectFirst && found.length) {
        selectCity(found[0]);
        return;
      }
      setCities(found);
      if (!found.length)
        setCityStatus("Город не найден. Попробуйте другое название.");
    } catch (err) {
      if (!controller.signal.aborted)
        setCityStatus("Не удалось найти город. Попробуйте ещё раз.");
    } finally {
      if (!controller.signal.aborted) setCityBusy(false);
    }
  }

  useEffect(() => {
    if (
      cityQuery.trim().length < 2 ||
      cityQuery.trim().toLowerCase() === filters.city.name.toLowerCase()
    )
      return;
    cityTimerRef.current = setTimeout(() => lookupCities(cityQuery), 350);
    return () => clearTimeout(cityTimerRef.current);
  }, [cityQuery, filters.city.name]);

  function findCities(event) {
    event.preventDefault();
    lookupCities(cityQuery, true);
  }

  function submitSearch(event) {
    event.preventDefault();
    if (cityQuery.trim().toLowerCase() !== filters.city.name.toLowerCase()) {
      lookupCities(cityQuery, true);
    } else {
      runSearch(filters);
    }
  }

  function selectCity(city, nextFilters) {
    clearTimeout(cityTimerRef.current);
    cityRequestRef.current?.abort();
    setCityBusy(false);
    setFilters((current) => nextFilters ?? { ...current, city });
    setCityQuery(city.name);
    setCities([]);
    setCityStatus("");
  }

  function update(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function period(days) {
    const endDate = today();
    const start = new Date(`${endDate}T00:00:00Z`);
    start.setUTCDate(start.getUTCDate() - days + 1);
    setFilters((current) => ({
      ...current,
      startDate: start.toISOString().slice(0, 10),
      endDate,
    }));
  }

  function historicExample() {
    const next = {
      city: CITIES[0],
      radius: 500,
      minMagnitude: 5,
      startDate: "2024-01-01",
      endDate: "2024-01-31",
    };
    selectCity(next.city, next);
  }

  async function loadMore() {
    if (!result || !result.hasMore || status === "more") return;
    const controller = new AbortController();
    requestRef.current?.abort();
    requestRef.current = controller;
    setStatus("more");
    setError("");
    try {
      const page = await getQuakes(result.filters, {
        signal: controller.signal,
        offset: result.nextOffset,
      });
      if (controller.signal.aborted) return;
      const combined = [
        ...new Map(
          [...result.quakes, ...page.quakes].map((q) => [q.id, q]),
        ).values(),
      ];
      const nextOffset = result.nextOffset + page.received;
      setResult({
        ...result,
        quakes: combined,
        nextOffset,
        hasMore: page.received > 0 && nextOffset <= result.total,
      });
      setStatus("success");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError("Не удалось загрузить следующую порцию. Попробуйте ещё раз.");
      setStatus("success");
    }
  }

  async function share() {
    if (!result) return;
    const url = `${window.location.origin}${window.location.pathname}?${filtersSearch(result.filters)}`;
    try {
      await navigator.clipboard.writeText(url);
      flash("Ссылка на эту выборку скопирована");
    } catch {
      flash("Скопируйте ссылку из адресной строки браузера");
    }
  }

  function downloadCsv() {
    const blob = new Blob([quakesCsv(sorted)], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `quakes-${result.filters.city.name}-${result.filters.startDate}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash(`CSV: экспортировано ${sorted.length} событий`);
  }

  const quakes = result?.quakes ?? [];
  const sorted = useMemo(
    () => sortQuakes(result?.quakes ?? [], sort),
    [result, sort],
  );
  const strongest = quakes.length
    ? quakes.reduce((a, b) =>
        (a.mag ?? -Infinity) >= (b.mag ?? -Infinity) ? a : b,
      )
    : null;
  const nearest = quakes.length
    ? quakes.reduce((a, b) => (a.distanceKm <= b.distanceKm ? a : b))
    : null;
  const active = filters;
  const years = result
    ? yearlyCounts(
        quakes,
        Number(active.startDate.slice(0, 4)),
        Number(active.endDate.slice(0, 4)),
      )
    : [];
  const maxYear = Math.max(1, ...years.map((y) => y.count));
  const isBusy = status === "loading";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="./" aria-label="Трясёт? На главную">
          <span className="brand-symbol">
            <Icon name="pulse" size={27} />
          </span>
          <span>
            трясёт<span className="brand-question">?</span>
          </span>
        </a>
        <div className="sidebar-intro">
          <span className="eyebrow">СЕЙСМИЧЕСКИЙ ОБОЗРЕВАТЕЛЬ</span>
          <p>
            Что происходит
            <br />
            рядом с вашим городом.
          </p>
        </div>

        <section className="filter-section">
          <div className="section-label">
            <span className="step">01</span>
            <h2>Выберите город</h2>
          </div>
          <form onSubmit={findCities} className="city-search">
            <label className="sr-only" htmlFor="city">
              Название города
            </label>
            <input
              id="city"
              value={cityQuery}
              onChange={(e) => {
                cityRequestRef.current?.abort();
                setCityBusy(false);
                setCityQuery(e.target.value);
                setCities([]);
                setCityStatus("");
              }}
              placeholder="Название города"
              autoComplete="off"
            />
            <button type="submit" aria-label="Найти город">
              {cityBusy ? (
                <span className="spinner" />
              ) : (
                <Icon name="search" size={18} />
              )}
            </button>
          </form>
          <p className="input-hint">
            Введите город и нажмите Enter или выберите подсказку.
          </p>
          {cities.length > 0 && (
            <ul className="city-results" aria-label="Найденные города">
              {cities.map((city) => (
                <li key={city.id}>
                  <button onClick={() => selectCity(city)}>
                    <strong>{city.name}</strong>
                    <span>{city.region}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {cityStatus && (
            <p className="field-message" role="status">
              {cityStatus}
            </p>
          )}
          <div className="quick-cities">
            {CITIES.map((city) => (
              <button
                key={city.name}
                className={filters.city.name === city.name ? "active" : ""}
                onClick={() => selectCity(city)}
              >
                {city.name}
              </button>
            ))}
          </div>
          <div className="selected-city">
            <Icon name="pin" size={15} />
            <span>{filters.city.name}</span>
            <small>
              {Math.abs(filters.city.lat).toFixed(2)}°{" "}
              {filters.city.lat >= 0 ? "N" : "S"},{" "}
              {Math.abs(filters.city.lon).toFixed(2)}°{" "}
              {filters.city.lon >= 0 ? "E" : "W"}
            </small>
          </div>
        </section>

        <form onSubmit={submitSearch}>
          <section className="filter-section">
            <div className="section-label">
              <span className="step">02</span>
              <h2>Настройте поиск</h2>
            </div>
            <label className="field-top" htmlFor="radius">
              <span>Радиус поиска</span>
              <strong>
                {filters.radius} <small>км</small>
              </strong>
            </label>
            <input
              id="radius"
              type="range"
              min="10"
              max="2000"
              step="10"
              value={filters.radius}
              onChange={(e) => update("radius", Number(e.target.value))}
              style={{
                "--progress": `${((filters.radius - 10) / 1990) * 100}%`,
              }}
            />
            <div className="range-labels">
              <span>10 км</span>
              <span>2 000 км</span>
            </div>
            <label className="field-top magnitude-label" htmlFor="magnitude">
              <span>Минимальная магнитуда</span>
              <strong>M {Number(filters.minMagnitude).toFixed(1)}</strong>
            </label>
            <select
              id="magnitude"
              value={filters.minMagnitude}
              onChange={(e) => update("minMagnitude", Number(e.target.value))}
            >
              {!Array.from({ length: 10 }, (_, i) => i).includes(
                Number(filters.minMagnitude),
              ) && (
                <option value={filters.minMagnitude}>
                  От M {filters.minMagnitude}
                </option>
              )}
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i} value={i}>
                  От M {i.toFixed(1)}
                  {i === 4 ? " · лёгкие и сильнее" : ""}
                </option>
              ))}
            </select>
            <label className="field-top period-label" htmlFor="start-date">
              Период
            </label>
            <div className="period-presets">
              <button type="button" onClick={() => period(30)}>
                Месяц
              </button>
              <button type="button" onClick={() => period(365)}>
                Год
              </button>
              <button
                type="button"
                onClick={() => update("startDate", "2024-01-01")}
              >
                С 2024
              </button>
            </div>
            <div className="date-fields">
              <label>
                С
                <input
                  id="start-date"
                  aria-label="Начало периода"
                  type="date"
                  min="1900-01-01"
                  max={today()}
                  required
                  value={filters.startDate}
                  onChange={(e) => update("startDate", e.target.value)}
                />
              </label>
              <label>
                По
                <input
                  aria-label="Конец периода"
                  type="date"
                  min="1900-01-01"
                  max={today()}
                  required
                  value={filters.endDate}
                  onChange={(e) => update("endDate", e.target.value)}
                />
              </label>
            </div>
            <p className="input-hint">
              Границы дат — UTC. Время событий — Алматы.
            </p>
            <button className="primary-button" type="submit">
              {isBusy ? (
                <>
                  <span className="spinner" /> Ищем события…
                </>
              ) : (
                <>
                  Показать землетрясения <Icon name="arrow" size={18} />
                </>
              )}
            </button>
            <button
              type="button"
              className="reset-button"
              onClick={() => {
                const next = defaultFilters();
                selectCity(next.city, next);
              }}
            >
              <Icon name="reset" size={14} /> Сбросить фильтры
            </button>
          </section>
        </form>
        <div className="sidebar-note">
          <Icon name="globe" size={19} />
          <div>
            <strong>Открытые данные</strong>
            <p>
              Каталог USGS ComCat.
              <br />
              Наблюдайте, изучайте, делитесь.
            </p>
          </div>
        </div>
        <div className="sidebar-bottom">
          <span className="tiny-pulse" /> Сделано для любопытных
        </div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <span className="live-dot" /> КАТАЛОГ ЗЕМЛЕТРЯСЕНИЙ
          </div>
          <a
            href="https://earthquake.usgs.gov/"
            target="_blank"
            rel="noreferrer"
          >
            Данные USGS <Icon name="external" size={13} />
          </a>
        </header>
        <div className="main-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">ЗЕМЛЕТРЯСЕНИЯ ПО ВСЕМУ МИРУ</div>
              <h1>
                Земля в движении<span>.</span>
              </h1>
              <p>Землетрясения рядом. Факты, которые помогают понять.</p>
            </div>
            <div className="heading-mark" aria-hidden="true">
              <Icon name="pulse" size={62} />
            </div>
          </section>
          <div className="context-row">
            <div className="context-title">
              <Icon name="pin" size={18} />
              <strong>{active.city.name}</strong>
              <span className="separator">/</span>
              <span>{active.radius} км</span>
              <span className="separator">/</span>
              <span>M ≥ {Number(active.minMagnitude).toFixed(1)}</span>
            </div>
            <span className="context-period">
              {dateLabel(active.startDate)} — {dateLabel(active.endDate)}
            </span>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <Icon name="info" />
              <span>{error}</span>
              <button onClick={() => runSearch(filters)}>Повторить</button>
            </div>
          )}
          <section className="stats-grid" aria-label="Сводка по землетрясениям">
            <article className="stat-card">
              <div className="stat-label">
                Найдено событий <Icon name="pulse" size={17} />
              </div>
              <div className="stat-value">
                {isBusy ? "…" : result ? number(result.total) : "—"}
                <span className="stat-unit">в каталоге</span>
              </div>
              <p>Загружено {number(quakes.length)} · в выбранном радиусе</p>
            </article>
            <article className="stat-card">
              <div className="stat-label">
                Самое сильное <Icon name="layers" size={17} />
              </div>
              <div className="stat-value">
                {strongest?.mag != null ? strongest.mag.toFixed(1) : "—"}
                <span className="stat-unit">магнитуда</span>
                {strongest && (
                  <span className={`mini-mag ${magClass(strongest.mag)}`}>
                    M
                  </span>
                )}
              </div>
              <p>
                {strongest
                  ? `${formatAlmaty(strongest.time).split(", ")[0]} · из загруженных`
                  : "В загруженной выборке"}
              </p>
            </article>
            <article className="stat-card">
              <div className="stat-label">
                Ближайшее к городу <Icon name="pin" size={17} />
              </div>
              <div className="stat-value">
                {nearest ? number(nearest.distanceKm) : "—"}
                <span className="stat-unit">км</span>
              </div>
              <p>
                {nearest
                  ? `M ${nearest.mag?.toFixed(1) ?? "—"} · из загруженных`
                  : "Расстояние до эпицентра"}
              </p>
            </article>
          </section>

          <section className="map-panel panel">
            <div className="panel-heading">
              <div>
                <h2>Карта эпицентров</h2>
                <span>Размер круга соответствует магнитуде</span>
              </div>
              <span className="soft-tag">
                <span className="dot" /> USGS ComCat
              </span>
            </div>
            <Suspense
              fallback={
                <div className="map-placeholder">
                  <span className="spinner" /> Загружаем карту…
                </div>
              }
            >
              <QuakeMap
                city={active.city}
                radius={active.radius}
                quakes={quakes}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </Suspense>
            <div className="map-legend">
              <span className="legend-title">МАГНИТУДА</span>
              {MAG_CLASSES.map((item) => (
                <span key={item.key} title={item.label}>
                  <i style={{ background: item.color }} />
                  {item.range}
                </span>
              ))}
              <span className="legend-hint">Нажмите на эпицентр</span>
            </div>
          </section>

          <div className="lower-grid">
            <section
              className="events-panel panel"
              aria-busy={isBusy || status === "more"}
            >
              <div className="panel-heading events-heading">
                <div>
                  <h2>
                    События{" "}
                    <span className="count-pill">{number(quakes.length)}</span>
                  </h2>
                  <span>Время — Asia/Almaty</span>
                </div>
                <div className="event-actions">
                  <button
                    className="icon-button"
                    onClick={share}
                    disabled={!result}
                    title="Скопировать ссылку"
                    aria-label="Скопировать ссылку на выборку"
                  >
                    <Icon name="link" size={17} />
                  </button>
                  <button
                    className="csv-button"
                    onClick={downloadCsv}
                    disabled={!quakes.length}
                    title="Экспорт загруженных событий"
                  >
                    <Icon name="download" size={16} /> CSV
                  </button>
                </div>
              </div>
              <div className="list-toolbar">
                <span>
                  {result
                    ? `${number(quakes.length)} из ${number(result.total)} событий`
                    : "Каталог USGS"}
                </span>
                <label>
                  Сначала
                  <select
                    aria-label="Сортировка событий"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="time">новые</option>
                    <option value="mag">сильные</option>
                    <option value="distance">ближайшие</option>
                  </select>
                </label>
              </div>
              {isBusy ? (
                <div className="empty-state" role="status">
                  <span className="spinner large" />
                  <strong>Проверяем каталог</strong>
                  <p>Сначала считаем события, затем загружаем список.</p>
                </div>
              ) : !quakes.length ? (
                <div className="empty-state">
                  <Icon name="pulse" size={35} />
                  <strong>
                    {error
                      ? "Не удалось получить события"
                      : "За период землетрясений не найдено"}
                  </strong>
                  <p>
                    {error
                      ? "Повторите поиск после проверки фильтров и соединения."
                      : "Попробуйте увеличить радиус или выбрать другой период."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Магнитуда / место</th>
                          <th>Дата и время</th>
                          <th>Глубина</th>
                          <th>До города</th>
                          <th>
                            <span className="sr-only">Подробнее</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sorted.map((q) => (
                          <tr
                            key={q.id}
                            className={
                              selectedId === q.id ? "selected-row" : ""
                            }
                          >
                            <td>
                              <div className="event-place">
                                <button
                                  className={`mag-badge ${magClass(q.mag)}`}
                                  onClick={() => setSelectedId(q.id)}
                                  aria-label={`Показать на карте: ${q.place}, M ${q.mag}`}
                                >
                                  {q.mag?.toFixed(1) ?? "—"}
                                </button>
                                <div>
                                  <button
                                    className="place-button"
                                    onClick={() => setSelectedId(q.id)}
                                    title={q.place}
                                  >
                                    {q.place}
                                  </button>
                                  <span>
                                    {
                                      MAG_CLASSES.find(
                                        (c) => c.key === magClass(q.mag),
                                      ).label
                                    }
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="date-cell">
                              {formatAlmaty(q.time).split(", ")[0]}
                              <span>{formatAlmaty(q.time).split(", ")[1]}</span>
                            </td>
                            <td>
                              {number(q.depthKm, 1)} <small>км</small>
                            </td>
                            <td>
                              {number(q.distanceKm)} <small>км</small>
                            </td>
                            <td>
                              {q.url && (
                                <a
                                  className="event-external"
                                  href={q.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Открыть событие ${q.id} на USGS`}
                                >
                                  <Icon name="external" size={14} />
                                </a>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {result.hasMore && (
                    <div className="load-more-wrap">
                      <button
                        className="load-more"
                        onClick={loadMore}
                        disabled={status === "more"}
                      >
                        {status === "more" ? (
                          <>
                            <span className="spinner" /> Загружаем…
                          </>
                        ) : (
                          <>
                            Загрузить ещё <Icon name="arrow" size={15} />
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
            <aside className="insights-column">
              <section className="panel years-panel">
                <div className="panel-heading">
                  <div>
                    <h2>По годам</h2>
                    <span>В загруженной выборке</span>
                  </div>
                  <Icon name="layers" size={18} />
                </div>
                <div className="year-chart">
                  {years.length ? (
                    years.map(({ year, count }) => (
                      <div className="year-row" key={year}>
                        <span>{year}</span>
                        <div className="year-track">
                          <div
                            className="year-bar"
                            style={{ width: `${(count / maxYear) * 100}%` }}
                          />
                        </div>
                        <strong>{count}</strong>
                      </div>
                    ))
                  ) : (
                    <p className="muted">Статистика появится после поиска.</p>
                  )}
                </div>
                <div className="chart-note">Число событий, а не их сила</div>
              </section>
              <section className="story-card">
                <span className="story-kicker">
                  <Icon name="info" size={15} /> ИЗ ИСТОРИИ НАБЛЮДЕНИЙ
                </span>
                <h2>
                  Помните ночь
                  <br />
                  23 января?
                </h2>
                <p>
                  Посмотрите события января 2024 года рядом с Алматы и найдите
                  знакомое землетрясение.
                </p>
                <button onClick={historicExample}>
                  Открыть январь 2024 <Icon name="arrow" size={17} />
                </button>
                <div className="story-rings" aria-hidden="true" />
              </section>
            </aside>
          </div>
          <footer>
            <span>
              <Icon name="pulse" size={16} /> трясёт?{" "}
              <span className="footer-divider">·</span> Наблюдаем за Землёй
            </span>
            <div>
              <a
                href="https://earthquake.usgs.gov/fdsnws/event/1/"
                target="_blank"
                rel="noreferrer"
              >
                USGS
              </a>
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
              >
                Open-Meteo
              </a>
              <span>Время: Алматы</span>
            </div>
          </footer>
        </div>
      </main>
      <div
        className={`toast ${notice ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {notice && (
          <>
            <Icon name="check" size={17} />
            {notice}
          </>
        )}
      </div>
    </div>
  );
}
