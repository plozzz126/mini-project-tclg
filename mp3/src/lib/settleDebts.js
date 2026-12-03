// Exact search over balances in tiyn. Every expense is split equally;
// indivisible tiyn go to participants in their saved order. UI limits groups to 8.
export function settleDebts(participants, expenses) {
  if (participants.length < 2) return [];
  const balances = participants.map(() => 0);
  for (const expense of expenses) {
    const payer = participants.findIndex((p) => p.id === expense.paidBy);
    if (payer < 0) throw new Error("Неизвестный плательщик");
    const total = Math.round(expense.amountKzt * 100);
    const share = Math.floor(total / participants.length);
    balances[payer] += total;
    participants.forEach((_, i) => {
      balances[i] -= share + (i < total % participants.length ? 1 : 0);
    });
  }
  const memo = new Map();
  function search(values) {
    const first = values.findIndex((v) => v !== 0);
    if (first < 0) return [];
    const key = values.join(",");
    if (memo.has(key)) return memo.get(key);
    let best = null;
    const seen = new Set();
    for (let j = first + 1; j < values.length; j++) {
      if (values[first] * values[j] >= 0 || seen.has(values[j])) continue;
      seen.add(values[j]);
      const next = [...values];
      const amount = Math.min(Math.abs(values[first]), Math.abs(values[j]));
      const from = values[first] < 0 ? first : j;
      const to = values[first] > 0 ? first : j;
      next[from] += amount;
      next[to] -= amount;
      const tail = search(next);
      const result = [
        {
          from: participants[from].id,
          to: participants[to].id,
          amount: amount / 100,
        },
        ...tail,
      ];
      if (!best || result.length < best.length) best = result;
    }
    memo.set(key, best || []);
    return best || [];
  }
  return search(balances);
}
