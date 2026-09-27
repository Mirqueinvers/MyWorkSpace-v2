-- CreateTable
-- Рентгенологические исследования: таблица v2 повторяет формат v1, потому что строки
-- приносит разовый перенос (scripts/import-v1-db.mjs). В v1 колонки study_date и
-- description добавлены позже через ALTER TABLE с DEFAULT '' — здесь они сразу часть
-- схемы, значение по умолчанию сохранено для совпадения с источником.
-- Внешний ключ как в v1: исследование удаляется вместе с пациентом.
CREATE TABLE "xray_studies" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "patient_id" INTEGER NOT NULL,
    "referral_diagnosis" TEXT NOT NULL,
    "study_area" TEXT NOT NULL,
    "study_type" TEXT NOT NULL,
    "cassette" TEXT NOT NULL,
    "study_count" INTEGER NOT NULL,
    "radiation_dose" TEXT NOT NULL,
    "referred_by" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "study_date" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "xray_studies_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "idx_xray_studies_patient_created_at" ON "xray_studies"("patient_id", "created_at" DESC, "id" DESC);
