-- CreateTable
CREATE TABLE "xray_patients" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "last_name" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "patronymic" TEXT NOT NULL,
    "birth_date" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "created_at" TEXT NOT NULL,
    "rmis_url" TEXT
);

-- CreateIndex
CREATE INDEX "idx_xray_patients_birth_date" ON "xray_patients"("birth_date");

-- CreateIndex
CREATE INDEX "idx_xray_patients_created_at" ON "xray_patients"("created_at" DESC, "id" DESC);
