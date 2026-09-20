# myworkspace-v2

Рабочее место кабинета на Electron + React: поиск пациентов, журналы, напоминания.
Все данные лежат в локальном SQLite (Prisma ORM), в каталоге userData приложения.

**Stack:** Electron · React · Node · Vite (electron-vite) · TypeScript · Prisma ORM (SQLite) · Tailwind CSS v4

## Scripts

| Command                   | Description                                             |
| ------------------------- | ------------------------------------------------------- |
| `npm run dev`             | Start Electron app in development (HMR)                 |
| `npm run build`           | Type-check + production build into `out/`               |
| `npm run build:win`       | Build + package Windows installer (electron-builder)    |
| `npm run typecheck`       | TypeScript checks for main/preload and renderer         |
| `npm run lint`            | ESLint + Prettier checks                                |
| `npm run format`          | Format with Prettier                                    |
| `npm run prisma:generate` | Generate Prisma Client into `src/main/generated/prisma` |
| `npm run prisma:migrate`  | Create/apply dev migration (`prisma migrate dev`)       |
| `npm run prisma:studio`   | Open Prisma Studio                                      |
| `npm run db:import`       | Перенести пациентов из базы v1 в базу приложения        |

`postinstall` выполняет `prisma generate` (сгенерированный клиент в git не хранится)
и `electron-builder install-app-deps` (пересборка `better-sqlite3` под Electron).

## Первый запуск на новой машине

1. `Copy-Item .env.example .env` — Prisma CLI читает `DATABASE_URL` из `.env`.
2. `npm install` — сгенерирует Prisma Client и пересоберёт native-модули.
3. `npm run dev` — приложение создаст рантайм-базу и таблицы.
4. `npm run db:import -- "C:\path\to\v1.db"` — перенос пациентов (см. ниже).

## Project layout

```
src/
  main/       Electron main process (Node)
    index.ts            окно, IPC, single-instance lock
    db.ts               Prisma Client singleton (SQLite via better-sqlite3 adapter)
    patients.ts         поиск по таблице xray_patients (данные перенесены из v1)
    reminders.ts        напоминания: CRUD + планировщик уведомлений
    smoke.ts            headless-проверка Prisma/SQLite (SMOKE_TEST=1)
    generated/prisma/   Generated Prisma Client (do not edit)
  preload/    Preload scripts (contextBridge) + типы контракта с renderer
  renderer/   React renderer (Tailwind CSS)
scripts/
  import-v1-db.mjs      разовый перенос xray_patients из базы v1
prisma/
  schema.prisma
  migrations/
prisma7.config.ts       Prisma 7 config (datasource URL is read from .env)
```

## Prisma / SQLite notes

- The Prisma Client is generated **into the source tree** and bundled by electron-vite.
- The runtime SQLite file is created in the Electron `userData` directory (`myworkspace.db`),
  so the app stays writable both in dev and packaged mode.
- Рантайм-схема создаётся кодом (`ensureDatabaseSchema` в `src/main/db.ts`), а не миграциями:
  приложение не запускает `prisma migrate`. Поэтому изменяя `prisma/schema.prisma`,
  продублируйте DDL в `ensureDatabaseSchema` и создайте миграцию для `dev.db`.
- `better-sqlite3` is a native module: after changing the Electron version run
  `npx electron-builder install-app-deps` to rebuild it against Electron.
- Local dev database: `dev.db` (created by `npm run prisma:migrate`), gitignored.

## Данные пациентов (перенос из v1)

- Таблица `xray_patients` — зеркало базы v1: приложение её только читает (поиск),
  своих строк туда не пишет.
- Схему таблицы задаёт миграция `prisma/migrations/*_add_xray_patients`, и скрипт импорта
  берёт DDL оттуда же — импортированная база устроена так же, как созданная «с нуля».
- Импорт: `npm run db:import -- "<путь к базе v1>"` (пути можно и флагами `--src`/`--dst`).
  Путь к источнику можно положить в `.env` переменной `V1_DB_PATH`. Целевая база по
  умолчанию — userData приложения; повторный запуск скрипта перезаписывает таблицу целиком.
- Скрипт требует Node.js 22.13+ (встроенный `node:sqlite`) и предварительно
  хотя бы один запуск приложения (чтобы существовала рантайм-база).
- Реальные данные пациентов в репозиторий не попадают: `*.db` в `.gitignore`.

## Headless verification

```powershell
npm run build
$env:SMOKE_TEST = '1'; npx electron .   # prints "[smoke] prisma/sqlite ok" and exits 0
```

Поиск по пациентам проверяется отдельно — ему нужны данные, перенесённые из v1:

```powershell
$env:SMOKE_TEST = '1'; $env:SMOKE_TEST_PATIENTS = '1'; npx electron .
```
