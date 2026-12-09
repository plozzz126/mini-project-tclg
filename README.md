# Мини-проекты · ПМ 2 «Frontend MVP Sprint»

Студент: Пан Роман Сергеевич, группа 242P. Все проекты — React + Vite + vitest, уровень **продвинутый**.

| Папка | Проект | Сайт |
|-------|--------|------|
| [`mp1/`](mp1) | Чем дышим: погода и качество воздуха (Open-Meteo) | https://mini-project-tclg.vercel.app/mp1/ |
| [`mp2/`](mp2) | Трясёт? Землетрясения рядом с городом (USGS + Leaflet) | https://mini-project-tclg.vercel.app/mp2/ |
| [`mp3/`](mp3) | Кошелёк путешественника: бюджет поездки с курсами валют | https://mini-project-tclg.vercel.app/mp3/ |
| [`mp4/`](mp4) | Своя турнирная таблица (openfootball + TheSportsDB) | https://mini-project-tclg.vercel.app/mp4/ |
| [`mp5/`](mp5) | Сериальный трекер (TVmaze) | https://mini-project-tclg.vercel.app/mp5/ |
| [`mp6/`](mp6) | Своя выставка (Art Institute of Chicago API) | https://mini-project-tclg.vercel.app/mp6/ |
| [`mp7/`](mp7) | Через границы: игра-маршрут по границам стран, BFS (world-countries + Википедия) | https://mini-project-tclg.vercel.app/mp7/ |
| [`mp8/`](mp8) | Куда поехать на выходные: рейтинг мест по прогнозу Open-Meteo | https://mini-project-tclg.vercel.app/mp8/ |
| [`mp9/`](mp9) | Химический калькулятор: разбор формул, молярная масса, сверка с PubChem | https://mini-project-tclg.vercel.app/mp9/ |

Подробности, журнал данных и проверки — в README каждой папки.

## Как устроен деплой

Один проект на Vercel, разные пути.

- **Пути приложений.** В `vite.config.js` каждого проекта задан `base: '/mpN/'`, а у роутера (в проектах, где он есть) `basename={import.meta.env.BASE_URL}`.
- **Сборка.** [`scripts/build.mjs`](scripts/build.mjs) собирает все проекты и складывает их в `dist/mp1` … `dist/mp9`. Туда же копируется главная страница из `site/`.
- **Обновление страниц.** [`vercel.json`](vercel.json) отдаёт `mpN/index.html` на любой адрес внутри `/mpN/`, поэтому F5 на внутренней странице не даёт 404.

## Запуск

```bash
cd mp1 && npm install && npm run dev   # так же для mp2 … mp9
npm test                               # из корня: тесты всех проектов
npm run build                          # из корня: общий сайт в dist/
```
