import { useEffect, useRef, useState } from "react";
import { Search, MapPin, LoaderCircle, ArrowUpRight, X } from "lucide-react";
import { searchCities } from "../api/geocoding";
import { cityKey, cityLocation } from "../lib/cities";

export default function CitySearch({ onSelect, compact = false }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState({ status: "idle", cities: [] });
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setState({ status: "idle", cities: [] });
      return;
    }
    const controller = new AbortController();
    setState({ status: "loading", cities: [] });
    const timer = setTimeout(async () => {
      try {
        const cities = await searchCities(query, { signal: controller.signal });
        if (!controller.signal.aborted) setState({ status: "success", cities });
      } catch (error) {
        if (!controller.signal.aborted)
          setState({ status: "error", cities: [], error: error.message });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const select = (city) => {
    onSelect(city);
    setQuery("");
    setOpen(false);
    input.current?.focus();
  };
  return (
    <div className={`city-search ${compact ? "compact" : ""}`} ref={root}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (state.status === "success" && state.cities.length)
            select(state.cities[0]);
          else setOpen(true);
        }}
        role="search"
      >
        <Search size={19} aria-hidden="true" />
        <input
          ref={input}
          aria-label={
            compact ? "Найти город для сравнения" : "Найти город мира"
          }
          placeholder={compact ? "Найти другой город…" : "Найти город мира…"}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          aria-expanded={open && query.trim().length >= 2}
          aria-controls={compact ? "compare-results" : "city-results"}
        />
        {query && (
          <button
            type="button"
            className="icon-button"
            aria-label="Очистить поиск"
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
        <button
          className="search-submit"
          type="submit"
          aria-label="Выбрать первый найденный город"
        >
          <ArrowUpRight size={18} />
        </button>
      </form>
      {open && query.trim().length >= 2 && (
        <div
          className="search-results"
          id={compact ? "compare-results" : "city-results"}
        >
          {state.status === "loading" && (
            <p role="status">
              <LoaderCircle className="spin" size={16} /> Ищем город…
            </p>
          )}
          {state.status === "error" && (
            <p role="alert">{state.error} Измените запрос, чтобы повторить.</p>
          )}
          {state.status === "success" && !state.cities.length && (
            <p role="status">
              Город не найден. Попробуйте другое название или добавьте код
              страны через запятую, например «Paris, FR».
            </p>
          )}
          {state.cities.map((city) => (
            <button
              key={city.id ?? cityKey(city)}
              type="button"
              onClick={() => select(city)}
            >
              <MapPin size={17} />
              <span>
                <strong>{city.name}</strong>
                <small>{cityLocation(city)}</small>
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
