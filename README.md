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

## Деплой

GitHub Action `.github/workflows/deploy.yml` при каждом пуше в `main` и раз в сутки (09:00 UTC) скачивает свежие составы, собирает сайт и публикует его на GitHub Pages: https://alehmazok.github.io/icestats/

Один раз нужно включить Pages: Settings → Pages → Source: **GitHub Actions**.
