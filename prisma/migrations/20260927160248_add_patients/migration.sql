/*
  Warnings:

  - You are about to drop the `xray_patients` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "xray_patients";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "patients" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "last_name" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "patronymic" TEXT NOT NULL,
    "birth_date" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "rmis_patient_id" INTEGER
);

-- CreateIndex
CREATE INDEX "idx_patients_birth_date" ON "patients"("birth_date");

-- CreateIndex
CREATE INDEX "idx_patients_created_at" ON "patients"("created_at" DESC, "id" DESC);
