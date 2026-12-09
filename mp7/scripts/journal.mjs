// Журнал данных: поиск особенностей на настоящих данных.
// Запуск: node scripts/journal.mjs [ГГГГ-ММ-ДД] [--local]
//   дата — день «задания дня» (по умолчанию сегодня), --local — взять src/lib/fixtures/countries.json вместо CDN.
import { readFile } from 'node:fs/promises'
import { buildGraph, countryName, shortestPath } from '../src/lib/borders.js'
import { dailyTask, todayLocal } from '../src/lib/game.js'
import { COUNTRIES_URL } from '../src/api/data.js'
import { START_CODE } from '../src/config.js'

const args = process.argv.slice(2)
const date = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) ?? todayLocal()
const countries = args.includes('--local')
  ? JSON.parse(await readFile(new URL('../src/lib/fixtures/countries.json', import.meta.url), 'utf8'))
  : await (await fetch(COUNTRIES_URL)).json()
const byCode = new Map(countries.map((c) => [c.cca3, c]))

// (а) несимметричные границы: у A сосед B записан, а у B соседа A нет; и коды, которых нет в наборе
console.log(`(а) Несимметричные границы (стран в наборе: ${countries.length})`)
for (const c of countries) {
  for (const b of c.borders ?? []) {
    if (!byCode.has(b)) console.log(`   ${c.cca3} → ${b}: кода ${b} нет в наборе`)
    else if (!(byCode.get(b).borders ?? []).includes(c.cca3)) console.log(`   ${c.cca3} → ${b}: у ${b} нет ${c.cca3} в borders`)
  }
}

// (б) страны, у которых в capital не одна столица (ни одной или несколько)
console.log('\n(б) В capital не одна столица')
for (const c of countries) {
  const caps = c.capital ?? []
  if (caps.length !== 1) console.log(`   ${c.cca3} ${countryName(c)}: ${caps.length ? caps.join(', ') : 'нет столицы (capital: [])'}`)
}

// (в) маршрут «задания дня» и что Википедия отвечает на русские названия стран
const graph = buildGraph(countries)
const task = dailyTask(graph, START_CODE, date)
const route = shortestPath(graph, task.from, task.to)
console.log(`\n(в) Задание дня ${date}: ${task.from} → ${task.to}, кратчайший путь: ${route.join(' → ')}`)
for (const code of route) {
  const name = countryName(byCode.get(code))
  const url = 'https://ru.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(name.replaceAll(' ', '_'))
  let res = { ok: false, status: 'нет сети' }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      res = await fetch(url, { headers: { 'User-Agent': 'borders-journal/1.0 (student project)' } })
      if (res.status !== 429) break
    } catch {
      // сеть моргнула (DNS, таймаут) — пробуем ещё раз
    }
    await new Promise((r) => setTimeout(r, 5_000)) // 429 или ошибка сети — ждём и повторяем
  }
  const j = res.ok ? await res.json() : {}
  let verdict = 'совпадает'
  if (res.status === 404) verdict = 'статьи нет (404)'
  else if (!res.ok) verdict = `ошибка ${res.status}`
  else if (j.type === 'disambiguation') verdict = `СТРАНИЦА НЕОДНОЗНАЧНОСТИ «${j.title}»`
  else if (j.title !== name) verdict = `ДРУГОЕ НАЗВАНИЕ: «${j.title}»`
  console.log(`   ${code} «${name}» → ${verdict}`)
  await new Promise((r) => setTimeout(r, 1000)) // бережно: не чаще раза в секунду
}
