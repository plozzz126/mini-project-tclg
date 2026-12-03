import { describe, it, expect } from "vitest";
import {
  roundMoney,
  convertToKzt,
  convertFromKzt,
  formatKzt,
  tripSummary,
  byCategory,
  todayComparison,
} from "./money";
import { tripsReducer } from "./tripsReducer";
import { loadTrips, saveTrips, STORAGE_KEY } from "./storage";
import { settleDebts } from "./settleDebts";
import { localDate, validDate, spendingForecast } from "./dates";
import { csvCell, expensesCsv } from "./csv";
const people = ["a", "b", "c"].map((id) => ({ id, name: id }));
const expense = (id, amountKzt, paidBy = "a") => ({
  id,
  amount: amountKzt,
  currency: "kzt",
  amountKzt,
  category: "food",
  date: "2026-10-01",
  rateDate: "2026-10-01",
  comment: "",
  paidBy,
});
const trip = {
  id: "one",
  name: "Стамбул",
  country: "TR",
  budget: 500000,
  startDate: "2026-10-01",
  endDate: "2026-10-10",
  participants: people,
  expenses: [],
};
const store = (raw) => ({
  getItem: () => raw,
  setItem(key, value) {
    this.key = key;
    this.value = value;
  },
});
describe("Деньги", () => {
  it("переводит 100 USD в 50000 KZT", () =>
    expect(convertToKzt(100, "usd", { usd: 0.002 })).toBe(50000));
  it("не пересчитывает тенге", () =>
    expect(convertToKzt(1500, "kzt")).toBe(1500));
  it("неизвестная валюта даёт null", () =>
    expect(convertToKzt(100, "xyz", { usd: 0.002 })).toBeNull());
  it.each([0, -1, NaN, Infinity])("отклоняет невалидный курс %s", (rate) =>
    expect(convertToKzt(100, "usd", { usd: rate })).toBeNull(),
  );
  it("округляет float", () => expect(roundMoney(0.1 + 0.2)).toBe(0.3));
  it("округляет половины копейки", () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(-1.005)).toBe(-1.01);
  });
  it("форматирует сумму в тенге", () =>
    expect(formatKzt(1234567.5).replace(/[\u00a0\u202f]/g, " ")).toBe(
      "1 234 567,50 ₸",
    ));
  it("считает бюджет", () =>
    expect(
      tripSummary({
        ...trip,
        expenses: [expense("1", 100000), expense("2", 25000)],
      }),
    ).toEqual({ spent: 125000, left: 375000, percent: 25 }));
  it("не скрывает перерасход", () =>
    expect(
      tripSummary({
        ...trip,
        budget: 100000,
        expenses: [expense("1", 120000)],
      }),
    ).toEqual({ spent: 120000, left: -20000, percent: 120 }));
  it("группирует категории", () =>
    expect(
      byCategory([
        expense("1", 3000),
        { ...expense("2", 1200), category: "transport" },
        expense("3", 2000),
      ]),
    ).toEqual({ food: 5000, transport: 1200 }));
  it("считает обратную конверсию", () =>
    expect(convertFromKzt(50000, "usd", { usd: 0.002 })).toBe(100));
  it("отклоняет отрицательные суммы", () =>
    expect(convertToKzt(-1, "usd", { usd: 0.002 })).toBeNull());
  it("сравнивает с сегодняшним курсом", () =>
    expect(
      todayComparison(
        [{ ...expense("1", 40000), amount: 100, currency: "usd" }],
        { usd: 0.002 },
      ),
    ).toEqual({ today: 50000, difference: 10000 }));
  it("не считает неполное сравнение", () =>
    expect(
      todayComparison([{ ...expense("1", 1), currency: "xxx" }], {}),
    ).toBeNull());
});
describe("Reducer", () => {
  it("добавляет расход только в нужную поездку без мутаций", () => {
    const state = [
      Object.freeze({ ...trip, expenses: Object.freeze([]) }),
      { ...trip, id: "two" },
    ];
    const next = tripsReducer(state, {
      type: "ADD_EXPENSE",
      tripId: "one",
      expense: expense("1", 10),
    });
    expect(next[0].expenses).toHaveLength(1);
    expect(state[0].expenses).toHaveLength(0);
    expect(next[1]).toBe(state[1]);
  });
  it("удаляет поездку с расходами", () =>
    expect(
      tripsReducer([{ ...trip, expenses: [expense("1", 10)] }], {
        type: "DELETE_TRIP",
        tripId: "one",
      }),
    ).toEqual([]));
  it("редактирует расход", () => {
    const state = [{ ...trip, expenses: [expense("1", 10)] }];
    expect(
      tripsReducer(state, {
        type: "UPDATE_EXPENSE",
        tripId: "one",
        expense: expense("1", 20),
      })[0].expenses[0].amountKzt,
    ).toBe(20);
    expect(state[0].expenses[0].amountKzt).toBe(10);
  });
  it("удаляет расход", () =>
    expect(
      tripsReducer([{ ...trip, expenses: [expense("1", 10)] }], {
        type: "DELETE_EXPENSE",
        tripId: "one",
        expenseId: "1",
      })[0].expenses,
    ).toEqual([]));
});
describe("Хранилище", () => {
  it("переживает abc", () => expect(loadTrips(store("abc"))).toEqual([]));
  it.each(["null", "{}", '[{"id":"x"}]'])(
    "переживает неверную структуру %s",
    (raw) => expect(loadTrips(store(raw))).toEqual([]),
  );
  it("загружает валидную поездку", () =>
    expect(loadTrips(store(JSON.stringify([trip])))).toEqual([trip]));
  it("отбрасывает отрицательный бюджет", () =>
    expect(loadTrips(store(JSON.stringify([{ ...trip, budget: -1 }])))).toEqual(
      [],
    ));
  it("сохраняет и читает", () => {
    const storage = store("");
    expect(saveTrips([trip], storage)).toBe(true);
    expect(storage.key).toBe(STORAGE_KEY);
    expect(JSON.parse(storage.value)).toEqual([trip]);
  });
  it("обрабатывает запрет записи", () =>
    expect(
      saveTrips([trip], {
        setItem() {
          throw new Error("quota");
        },
      }),
    ).toBe(false));
});
describe("Даты и CSV", () => {
  it("использует локальную дату", () => {
    const d = new Date(2026, 9, 1, 1);
    expect(localDate(d)).toBe("2026-10-01");
  });
  it("проверяет реальный календарь", () => {
    expect(validDate("2026-02-30")).toBe(false);
    expect(validDate("2024-02-29")).toBe(true);
  });
  it("считает дневной расход и прогноз", () =>
    expect(
      spendingForecast(
        { ...trip, budget: 1000, expenses: [expense("1", 200)] },
        "2026-10-02",
      ),
    ).toEqual({ daily: 100, until: "2026-10-10" }));
  it("экранирует CSV и формулы", () => {
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(csvCell("=1+1")).toBe('"\'=1+1"');
    expect(expensesCsv(trip).startsWith("\ufeff")).toBe(true);
  });
});
describe("Минимальные переводы", () => {
  it("делит поровну", () =>
    expect(
      settleDebts(people, [expense("1", 90)]).sort((a, b) =>
        a.from.localeCompare(b.from),
      ),
    ).toEqual([
      { from: "b", to: "a", amount: 30 },
      { from: "c", to: "a", amount: 30 },
    ]));
  it("сбалансированной группе переводы не нужны", () =>
    expect(
      settleDebts(
        people,
        people.map((p, i) => expense(String(i), 30, p.id)),
      ),
    ).toEqual([]));
  it("сохраняет каждую копейку", () => {
    const result = settleDebts(people, [expense("1", 0.01, "c")]);
    expect(result).toEqual([{ from: "a", to: "c", amount: 0.01 }]);
  });
  it("находит минимум в случае, где жадный алгоритм даёт лишний перевод", () => {
    const p = ["a", "b", "c", "d", "e"].map((id) => ({ id, name: id }));
    // Net balances +8,+7,-5,-4,-6: four transfers are unavoidable.
    const e = [
      expense("1", 14, "a"),
      expense("2", 13, "b"),
      expense("3", 1, "c"),
      expense("4", 2, "d"),
    ];
    expect(settleDebts(p, e)).toHaveLength(4);
  });
  it("выбирает независимые пары вместо трёх переводов", () => {
    const p = ["a", "b", "c", "d"].map((id) => ({ id, name: id }));
    expect(
      settleDebts(p, [
        expense("1", 20, "a"),
        expense("2", 16, "b"),
        expense("3", 4, "c"),
      ]),
    ).toHaveLength(2);
  });
});
