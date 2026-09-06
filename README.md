# myworkspace-v2

Empty Electron desktop app scaffold.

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

## Project layout

```
src/
  main/       Electron main process (Node)
    index.ts
    db.ts               Prisma Client singleton (SQLite via better-sqlite3 adapter)
    generated/prisma/   Generated Prisma Client (do not edit)
  preload/    Preload scripts (contextBridge)
  renderer/   React renderer (Tailwind CSS)
prisma/
  schema.prisma
prisma7.config.ts       Prisma 7 config (datasource URL is read from .env)
```

## Prisma / SQLite notes

- The Prisma Client is generated **into the source tree** and bundled by electron-vite.
- The runtime SQLite file is created in the Electron `userData` directory (`myworkspace.db`),
  so the app stays writable both in dev and packaged mode.
- `better-sqlite3` is a native module: after changing the Electron version run
  `npx electron-builder install-app-deps` to rebuild it against Electron.
- Local dev database: `dev.db` (created by `npm run prisma:migrate`), gitignored.

## Headless verification

```powershell
npm run build
$env:SMOKE_TEST = '1'; npx electron .   # prints "[smoke] prisma/sqlite ok" and exits 0
```
