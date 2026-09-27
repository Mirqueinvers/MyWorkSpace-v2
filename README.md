# myworkspace-v2

Рабочее место кабинета на Electron + React: поиск пациентов, журналы, напоминания.
Все данные лежат в локальном SQLite (Prisma ORM), в каталоге userData приложения.

**Stack:** Electron · React · Node · Vite (electron-vite) · TypeScript · Prisma ORM (SQLite) · Tailwind CSS v4

## Scripts

| Command                   | Description                                               |
| ------------------------- | --------------------------------------------------------- |
| `npm run dev`             | Start Electron app in development (HMR)                   |
| `npm run build`           | Type-check + production build into `out/`                 |
| `npm run build:win`       | Build + package Windows installer (electron-builder)      |
| `npm run typecheck`       | TypeScript checks for main/preload and renderer           |
| `npm run lint`            | ESLint + Prettier checks                                  |
| `npm run format`          | Format with Prettier                                      |
| `npm run prisma:generate` | Generate Prisma Client into `src/main/generated/prisma`   |
| `npm run prisma:migrate`  | Create/apply dev migration (`prisma migrate dev`)         |
| `npm run prisma:studio`   | Open Prisma Studio                                        |
| `npm run db:import`       | Перенести пациентов из базы v1 в базу приложения          |
| `npm run db:inspect`      | Показать состав базы: таблицы, число строк, схему         |
| `npm run db:rmis-links`   | Собрать константы ссылок РМИС из значений `rmis_url`      |
| `npm run db:inspect-rmis` | Сверить ссылки, которые строит код, с базой (байт в байт) |
| `npm run db:rmis-id`      | Перенести id РМИС из ссылок и удалить колонку `rmis_url`  |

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
  shared/     Контракт обмена между процессами
    ipc.ts              типы IPC + общие значения (время по умолчанию, варианты повтора)
    rmis.ts             ссылки РМИС: сборка трёх ссылок из id пациента и разбор id из ссылки
    rmis-links.json     адрес РМИС и слепок состояния списка услуг (генерируется скриптом)
  main/       Electron main process (Node)
    index.ts            окно, IPC, single-instance lock
    db.ts               Prisma Client singleton (SQLite via better-sqlite3 adapter)
    patients.ts         поиск и правка таблицы xray_patients (кэш данных v1)
    reminders.ts        напоминания: CRUD + планировщик уведомлений
    smoke.ts            headless-проверка Prisma/SQLite (SMOKE_TEST=1)
    generated/prisma/   Generated Prisma Client (do not edit)
  preload/    Preload scripts (contextBridge); типы берёт из @shared/ipc
  renderer/   React renderer (Tailwind CSS)
    src/App.tsx         оболочка окна: титлбар, навигатор, активный раздел, правая панель
    src/components/     компоненты, разложенные по ролям и фичам:
      layout/             оболочка окна: TitleBar, Navigator, ClockBlock (часы, календарь, напоминания)
      views/              страницы-разделы верхнего уровня: HomeView, JournalsView
      patients/           фича «Пациенты»: PatientsView (поиск), PatientCard, PatientEditModal
      reminders/          фича «Напоминания»: Reminders и его части (пикеры даты/времени/повтора, поле текста)
      ui/                 переиспользуемые примитивы: Toast (всплывающая плашка)
    src/lib/            утилиты и хуки: calendar.ts, toast.ts
scripts/
  import-v1-db.mjs      разовый перенос xray_patients из базы v1
  inspect-db.mjs        диагностика SQLite-базы (таблицы, строки, DDL)
  build-rmis-links.mjs  константы ссылок РМИС из значений rmis_url (разово)
  inspect-rmis-urls.mjs сверка ссылок, которые строит код, с сохранёнными (байт в байт)
  drop-rmis-url.mjs     разовый перенос id РМИС из ссылок и удаление колонки rmis_url
  stop-app.ps1          остановить запущенный экземпляр приложения
  lib/app-paths.mjs     путь к рантайм-базе приложения для скриптов
  lib/rmis-url.mjs      разбор и сборка ссылок РМИС для скриптов
prisma/
  schema.prisma
  migrations/
prisma7.config.ts       Prisma 7 config (datasource URL is read from .env)
```

## Контракт процессов

Типы IPC и значения, нужные сразу нескольким процессам, лежат в `src/shared/ipc.ts`
(алиас `@shared`, настроен в `electron.vite.config.ts` и обоих tsconfig).
Копировать их по процессам не нужно: типы стираются при сборке, а общие константы
(например, время уведомления по умолчанию) попадают в бандл каждого процесса.
Preload типизирован как `Api`, поэтому расхождение реализации с контрактом не соберётся.

## Время и часовые пояса

- Напоминания живут в локальном времени машины: `date` — 'YYYY-MM-DD', `time` — 'HH:MM',
  `nextAt` — рассчитанный момент срабатывания.
- Часы и календарь в правой панели показывают московское время (Europe/Moscow).
  Если ПК настроен на другой часовой пояс, эти блоки и напоминания относятся к разным поясам.
- Одноразовое напоминание «на сегодня», у которого время уже прошло, срабатывает сразу
  после добавления — об этом пишет подсказка в форме.

## Prisma / SQLite notes

- The Prisma Client is generated **into the source tree** and bundled by electron-vite.
- The runtime SQLite file is created in the Electron `userData` directory (`myworkspace.db`),
  so the app stays writable both in dev and packaged mode.
- Рантайм-схема создаётся кодом (`ensureDatabaseSchema` в `src/main/db.ts`), а не миграциями:
  приложение не запускает `prisma migrate`. Поэтому изменяя `prisma/schema.prisma`,
  продублируйте DDL в `ensureDatabaseSchema` и создайте миграцию для `dev.db`.
- Смена колонки `rmis_url` на `rmis_patient_id` сделана так же: миграция
  `*_rmis_patient_id` (для `dev.db`) плюс `ensureRmisPatientIds` в `src/main/db.ts` —
  она добавляет колонку, если её нет, и переносит в неё id разбором ссылок. Приложение
  схему только дополняет; удаляет `rmis_url` и сжимает файл отдельный скрипт
  `npm run db:rmis-id` — разрушающий шаг вынесен из приложения.
- `better-sqlite3` is a native module: after changing the Electron version run
  `npx electron-builder install-app-deps` to rebuild it against Electron.
- Local dev database: `dev.db` (created by `npm run prisma:migrate`), gitignored.

## Данные пациентов (перенос из v1)

- Таблица `xray_patients` — зеркало базы v1: строки приносит разовый перенос,
  а приложение их читает (поиск) и правит (карточка пациента → иконка карандаша),
  новых строк не создаёт.
- Правки карточки пишутся прямо в эту таблицу и переживают перезапуск, но **не**
  переживают повторный `npm run db:import`: скрипт перезаписывает таблицу целиком.
- Дата рождения хранится восемью цифрами (`12101990`), в UI показывается как
  `12.10.1990`; конвертацию туда и обратно делают `formatBirthDate` и
  `toStorageBirthDate` в `src/main/patients.ts`. После правки кэш поиска сбрасывается.
- Пациент РМИС хранится числовым id (`rmis_patient_id`), а ссылки собирает код
  (`src/shared/rmis.ts`) — в карточке под адресом три кнопки: **«Услуга»**
  (`/cases/service/new`), **«Карта пациента»** (`/cases/tree`) и **«БЦА»**
  (`/cases/patient/<id>/service/new`). Клик перехватывает `setWindowOpenHandler`
  в `src/main/index.ts` и вызывает `shell.openExternal`; без id все три кнопки серые и
  не кликаются. id правят в модальном окне карточки: поле принимает цифры или ссылку из
  РМИС, и вставленная ссылка сразу превращается в id (в поле остаётся только число);
  та же проверка повторяется в `updatePatient`.
- Клик по ФИО или дате рождения в карточке копирует в буфер ключ поиска того же
  вида, каким его понимает поиск (`кдю12101990`) — по нему пациент находится за один
  запрос. Подтверждение показывает всплывающая плашка по центру рабочей области, чуть
  ниже навигатора (`components/ui/Toast.tsx` и хук `useToast` из `lib/toast.ts`).
- Так сделано потому, что v1 держала ссылку целиком (`rmis_url`): у 3039 пациентов это
  был один и тот же текст на ~1.8 КБ (состояние списка услуг — организация, период,
  колонки таблицы), отличавшийся только значением `value=<id>`. В базе это 4.66 МБ
  повторяющегося текста, а в кэше поиска — столько же в памяти.
- Адрес РМИС и слепок состояния списка услуг — константы в `src/shared/rmis-links.json`;
  собирает их `npm run db:rmis-links` разбором сохранённых ссылок, а `npm run db:inspect-rmis`
  проверяет, что код собирает те же адреса, что лежали в базе (0 расхождений на 3039
  строках; известные варианты РМИС — `label=<id>` в карте и hash формы услуги — в отчёт
  попадают отдельно, их код не повторяет).
- Разовый переход «ссылка → id»: `npm run db:rmis-id` — копирует базу рядом
  (`myworkspace.db.bak-before-rmis-id`), переносит id из ссылок, удаляет колонку
  `rmis_url` и сжимает файл (`VACUUM`: 10.0 → 3.1 МБ на реальных данных). Приложение
  переносит id и само (неразрушающе, при запуске), поэтому скрипт можно запускать в
  любой момент; строки, где id не разобрался (например, в поле был мусор), он без
  переменной `RMIS_DROP_UNRESOLVED=1` не трогает и останавливается.
- Схему таблицы задаёт миграция `prisma/migrations/*_add_xray_patients`, и скрипт импорта
  берёт DDL оттуда же — импортированная база устроена так же, как созданная «с нуля».
  Ссылки источник держит целиком: импорт разбирает из них id и пишет в `rmis_patient_id`.
- Импорт: `npm run db:import -- "<путь к базе v1>"` (пути можно и флагами `--src`/`--dst`).
  Путь к источнику можно положить в `.env` переменной `V1_DB_PATH`. Целевая база по
  умолчанию — userData приложения; повторный запуск скрипта перезаписывает таблицу целиком.
- Скрипт требует Node.js 22.13+ (встроенный `node:sqlite`) и предварительно
  хотя бы один запуск приложения (чтобы существовала рантайм-база).
- Поиск читает таблицу один раз и держит разобранные строки в памяти: свежесть кэша
  проверяется по числу строк и максимальному id, поэтому после импорта перезапуск
  приложения не нужен.
- Реальные данные пациентов в репозиторий не попадают: `*.db` в `.gitignore`.

## Упаковка

- `appId` в `electron-builder.yml` (`com.myworkspace.v2`) совпадает с `AppUserModelId`
  в `src/main/index.ts`: от него зависит привязка системных уведомлений и ярлыка в Windows.
- Автообновление не настроено — блока `publish` в конфиге нет.
- В пакет не попадают служебные каталоги (`.agents`, `.claude`, `.windsurf`, `.qwen`, `.kilo`),
  `scripts/`, `prisma/`, конфиги CLI и локальные `*.db` — только `out/` и production-зависимости.
- Упакованное приложение проверяется тем же smoke-тестом: задайте `SMOKE_TEST=1`
  (и `SMOKE_TEST_PATIENTS=1`) для `dist/win-unpacked/myworkspace-v2.exe` — при успехе
  процесс завершается кодом 0.

## Служебные скрипты

- `npm run db:inspect` — состав базы приложения (или указанной: `npm run db:inspect -- "<путь>"`):
  размер, таблицы с числом строк, DDL, `integrity_check`. Помогает проверять результат импорта.
- `scripts/stop-app.ps1` — гасит запущенный экземпляр приложения (перед `db:import`,
  чтобы не получить `SQLITE_BUSY` от открытой базы).
- Скрипты запускаются обычным Node.js и берут путь к userData из `scripts/lib/app-paths.mjs`,
  где повторена логика Electron `app.getPath('userData')`.

## Headless verification

```powershell
npm run build
$env:SMOKE_TEST = '1'; npx electron .   # prints "[smoke] prisma/sqlite ok" and exits 0
```

Поиск по пациентам проверяется отдельно — ему нужны данные, перенесённые из v1:

```powershell
$env:SMOKE_TEST = '1'; $env:SMOKE_TEST_PATIENTS = '1'; npx electron .
```
