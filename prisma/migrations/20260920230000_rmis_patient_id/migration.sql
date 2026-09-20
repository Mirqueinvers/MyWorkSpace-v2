-- AlterTable
-- Приложение хранит по пациенту только числовой id РМИС, а ссылки собирает код
-- (src/shared/rmis.ts): в v1 в rmis_url лежала ссылка целиком — одинаковый текст
-- у всех пациентов, отличавшийся только значением value=<id>.
ALTER TABLE "xray_patients" ADD COLUMN "rmis_patient_id" INTEGER;

-- AlterTable
-- Разбор ссылок делает код: SQLite не умеет вытаскивать id из URL. В рантайм-базе
-- (userData) это ensureDatabaseSchema в src/main/db.ts, а колонку со ссылкой убирает
-- npm run db:rmis-id. Здесь, в dev.db, таблица нужна только для разработки, а данные
-- пациентов приносит npm run db:import из базы v1 — то есть источник не теряется.
ALTER TABLE "xray_patients" DROP COLUMN "rmis_url";
