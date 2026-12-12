# IceStats

Откуда родом игроки НХЛ: карта мира и список команд. Выберите команду, и страны, где родились игроки её текущего состава, закрасятся по количеству игроков. Нажмите на страну, чтобы увидеть игроков с фото.

## Данные

Составы берутся из публичного NHL API (`api-web.nhle.com`): `/v1/standings/now` для списка команд и `/v1/roster/{TEAM}/current` для игроков. API не отдаёт CORS-заголовки, поэтому браузер не ходит в него напрямую: скрипт `scripts/fetch-data.mjs` заранее сохраняет всё в `public/data/nhl.json`, а сайт читает этот статический файл.

## Локальный запуск

```bash
npm install
npm run fetch-data   # скачать составы в public/data/nhl.json
npm run dev
```

## Тесты

```bash
npm test          # один прогон
npm run test:watch
```

Тесты на Vitest лежат в `tests/`: логика загрузки и склейки данных (`scripts/nhl-data.mjs`, NHL API подменяется фейком), шкала цветов, склонения и коды стран, а также интерфейс приложения в jsdom (выбор команды, страны, фильтр текущего состава, тема). Они запускаются в CI на каждом PR и перед каждым деплоем.

## Деплой

GitHub Action `.github/workflows/deploy.yml` при каждом пуше в `main` и раз в сутки (09:00 UTC) скачивает свежие составы, собирает сайт и публикует его на GitHub Pages: https://alehmazok.github.io/icestats/

Один раз нужно включить Pages: Settings → Pages → Source: **GitHub Actions**.
