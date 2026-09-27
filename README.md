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
    patients.ts         поиск, создание, правка и удаление строк patients (кэш строк в памяти)
    reminders.ts        напоминания: CRUD + планировщик уведомлений
    smoke.ts            headless-проверка Prisma/SQLite (SMOKE_TEST=1)
    generated/prisma/   Generated Prisma Client (do not edit)
  preload/    Preload scripts (contextBridge); типы берёт из @shared/ipc
  renderer/   React renderer (Tailwind CSS)
    src/App.tsx         оболочка окна: титлбар, навигатор, активный раздел, правая панель
    src/components/     компоненты, разложенные по ролям и фичам:
      layout/             оболочка окна: TitleBar, Navigator, ClockBlock (часы, календарь, напоминания)
      views/              страницы-разделы верхнего уровня: HomeView, JournalsView
      patients/           фича «Пациенты»: PatientsView (поиск + кнопка добавления), PatientCard, PatientTabs (разделы карты), PatientFormModal (создание, правка и удаление)
      reminders/          фича «Напоминания»: Reminders и его части (пикеры даты/времени/повтора, поле текста)
      ui/                 переиспользуемые примитивы: Toast (всплывающая плашка), ConfirmDialog (подтверждение необратимого действия)
    src/lib/            утилиты и хуки: calendar.ts, toast.ts
scripts/
  import-v1-db.mjs      разовый перенос пациентов из базы v1 в таблицу приложения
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
- Таблица пациентов заведена так же: миграция `*_add_patients` (создаёт `patients`
  в `dev.db`) плюс `ensurePatientsTable` в `src/main/db.ts` (создаёт её в рантайм-базе).
  Одноразовые переходы, которые были нужны базе v1 (`rmis_url` → `rmis_patient_id`),
  из кода убраны: новая база создаётся сразу нужной формы, а данные приносит перенос.
- `better-sqlite3` is a native module: after changing the Electron version run
  `npx electron-builder install-app-deps` to rebuild it against Electron.
- Local dev database: `dev.db` (created by `npm run prisma:migrate`), gitignored.

## Данные пациентов

- Таблица `patients` — собственная таблица v2: приложение ищет в ней пациентов, правит
  карточку и создаёт новые строки (`addPatient` в `src/main/patients.ts`). Единственная
  связь с прежней программой — разовый перенос данных из v1 (см. ниже).
- Одна модалка на оба действия — `components/patients/PatientFormModal.tsx`:
  `mode="edit"` открывается иконкой карандаша в карточке, `mode="create"` — кнопкой
  **«Добавить пациента»** в пустой выдаче поиска и в баннере о пустой базе. В создании
  обязательны фамилия, имя, отчество и дата рождения, адрес и id РМИС можно оставить
  пустыми; «Сохранить» оживает, когда обязательные поля заполнены (в правке — когда
  что-то изменено). Поля даты и РМИС общие: дата вводится маской `ДД.ММ.ГГГГ`, а в поле
  id РМИС вставленная из браузера ссылка сразу превращается в id.
- После создания пациент попадает в выдачу поиска, открывается его карточка, а счётчик
  пациентов обновляется — поэтому баннер «база пуста» исчезает.
- Удаление — оттуда же, из правки карточки: слева в футере красная кнопка
  **«Удалить пациента»**, она поднимает `components/ui/ConfirmDialog.tsx` с вопросом и
  ФИО (действие необратимое, поэтому без подтверждения не выполняется). Успешное
  удаление (`deletePatient` в `src/main/patients.ts`; кэш поиска сбрасывается сразу,
  как и у других своих записей) закрывает карточку, убирает строку из выдачи,
  уменьшает счётчик пациентов и показывает плашку **«Пациент удалён»**. Плашку рисует
  `PatientsView`: карточка со своим `Toast` к этому моменту уже размонтирована.
- Дата рождения хранится восемью цифрами (`12101990`), в UI показывается как
  `12.10.1990`; конвертацию туда и обратно делают `formatBirthDate` и
  `toStorageBirthDate` в `src/main/patients.ts`. `created_at` — ISO-строка, её пишет код
  при создании строки (поле нигде не читается).
- Пациент РМИС хранится числовым id (`rmis_patient_id`), а ссылки собирает код
  (`src/shared/rmis.ts`) — в карточке под адресом три кнопки: **«Услуга»**
  (`/cases/service/new`), **«Карта пациента»** (`/cases/tree`) и **«БЦА»**
  (`/cases/patient/<id>/service/new`). Клик перехватывает `setWindowOpenHandler`
  в `src/main/index.ts` и вызывает `shell.openExternal`; без id все три кнопки серые и
  не кликаются. Проверку «цифры или ссылка из РМИС» повторяет main в
  `preparePatientData`.
- Ниже кнопок РМИС идёт окно разделов (`components/patients/PatientTabs.tsx`): по верхнему
  краю переключаются вкладки **«Рентген»**, **«Флюорография»**, **«УЗИ»**, **«Дерматолог»**,
  **«Мед. осмотры»**, **«Больничные листы»** и **«Справки»**. Окно занимает остаток высоты
  карточки и прокручивается внутри себя, поэтому шапка с ФИО и кнопками не уезжает.
  Разделы пока пусты — это каркас под будущее хранение снимков, осмотров и документов:
  в панели видна подсказка, что здесь появится. Переключение сделано по правилам роли `tab`
  (одна точка входа в полосу фокуса, стрелки и Home/End двигают выбор вместе с фокусом).
- Клик по ФИО или дате рождения в карточке копирует в буфер ключ поиска того же
  вида, каким его понимает поиск (`кдю12101990`) — по нему пациент находится за один
  запрос. Подтверждение показывает всплывающая плашка по центру рабочей области, чуть
  ниже навигатора (`components/ui/Toast.tsx` и хук `useToast` из `lib/toast.ts`).
- Так сделано потому, что v1 держала ссылку целиком (`rmis_url`): у 3039 пациентов это
  был один и тот же текст на ~1.8 КБ (состояние списка услуг — организация, период,
  колонки таблицы), отличавшийся только значением `value=<id>`. В базе это 4.66 МБ
  повторяющегося текста, а в кэше поиска — столько же в памяти.
- Адрес РМИС и слепок состояния списка услуг — константы в `src/shared/rmis-links.json`;
  собирает их `npm run db:rmis-links` разбором сохранённых ссылок, а
  `npm run db:inspect-rmis` проверяет, что код собирает те же адреса, что лежали в базе
  (0 расхождений на 3039 строках; известные варианты РМИС — `label=<id>` в карте и hash
  формы услуги — в отчёт попадают отдельно, их код не повторяет). Оба скрипта и
  `npm run db:rmis-id` — разовые инструменты перехода: путь к базе с `rmis_url` (v1 или
  бэкап) им нужно передавать явно, рантайм-база такой колонки уже не имеет.
- Перенос данных v1: `npm run db:import -- "<путь к базе v1>"` (пути можно и флагами
  `--src`/`--dst`; источник можно положить в `.env` переменной `V1_DB_PATH`). Скрипт
  заливает строки в `patients`, разбирая id РМИС из ссылок `rmis_url`, и сверяет
  содержимое источника и цели (`sha256` по колонкам). Запускается **один раз**: таблицу
  он перезаписывает целиком, поэтому пациентов, заведённых в v2, повторный запуск затрёт.
- Схему таблицы задаёт миграция `prisma/migrations/*_add_patients`, и скрипт импорта
  берёт DDL оттуда же — наполненная база устроена так же, как созданная «с нуля».
- Скрипт требует Node.js 22.13+ (встроенный `node:sqlite`) и предварительно
  хотя бы один запуск приложения (чтобы существовала рантайм-база).
- Поиск читает таблицу один раз и держит разобранные строки в памяти: свежесть кэша
  проверяется по числу строк и максимальному id, поэтому после импорта перезапуск
  приложения не нужен. Своя запись (`addPatient`/`updatePatient`/`deletePatient`)
  кэш сбрасывает сразу.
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

Поиск, создание, правка и удаление пациентов проверяются отдельно. Данные из v1 для этого
не нужны: на пустой базе проверка сама заводит пациента, прогоняет по нему поиск, правку
и удаление и убирает строку в конце.

```powershell
$env:SMOKE_TEST = '1'; $env:SMOKE_TEST_PATIENTS = '1'; npx electron .
```
