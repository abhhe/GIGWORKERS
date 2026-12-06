-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PortfolioProject" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workerProfileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "skillsDemonstrated" TEXT NOT NULL DEFAULT '[]',
    "location" TEXT NOT NULL DEFAULT '',
    "completionDate" TEXT NOT NULL DEFAULT '',
    "duration" TEXT NOT NULL DEFAULT '',
    "completedPeriod" TEXT NOT NULL DEFAULT '',
    "isAiAssisted" BOOLEAN NOT NULL DEFAULT false,
    "provenance" TEXT NOT NULL DEFAULT 'SELF_REPORTED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PortfolioProject_workerProfileId_fkey" FOREIGN KEY ("workerProfileId") REFERENCES "WorkerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PortfolioProject" ("category", "completedPeriod", "createdAt", "description", "id", "isAiAssisted", "location", "provenance", "title", "updatedAt", "workerProfileId") SELECT "category", "completedPeriod", "createdAt", "description", "id", "isAiAssisted", "location", "provenance", "title", "updatedAt", "workerProfileId" FROM "PortfolioProject";
DROP TABLE "PortfolioProject";
ALTER TABLE "new_PortfolioProject" RENAME TO "PortfolioProject";
CREATE INDEX "PortfolioProject_workerProfileId_idx" ON "PortfolioProject"("workerProfileId");
CREATE INDEX "PortfolioProject_category_idx" ON "PortfolioProject"("category");
CREATE TABLE "new_ProjectMedia" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portfolioProjectId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL DEFAULT 'IMAGE',
    "stage" TEXT NOT NULL DEFAULT 'GENERAL',
    "caption" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectMedia_portfolioProjectId_fkey" FOREIGN KEY ("portfolioProjectId") REFERENCES "PortfolioProject" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ProjectMedia" ("caption", "createdAt", "id", "imageUrl", "mediaType", "portfolioProjectId") SELECT "caption", "createdAt", "id", "imageUrl", "mediaType", "portfolioProjectId" FROM "ProjectMedia";
DROP TABLE "ProjectMedia";
ALTER TABLE "new_ProjectMedia" RENAME TO "ProjectMedia";
CREATE INDEX "ProjectMedia_portfolioProjectId_idx" ON "ProjectMedia"("portfolioProjectId");
CREATE TABLE "new_WorkerProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "workerCode" TEXT NOT NULL,
    "profession" TEXT NOT NULL,
    "profilePhotoUrl" TEXT,
    "specializations" TEXT NOT NULL DEFAULT '[]',
    "preferredCategories" TEXT NOT NULL DEFAULT '[]',
    "previousExperience" TEXT NOT NULL DEFAULT '',
    "certifications" TEXT NOT NULL DEFAULT '',
    "experienceYears" INTEGER NOT NULL DEFAULT 0,
    "city" TEXT NOT NULL,
    "district" TEXT NOT NULL DEFAULT '',
    "area" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "serviceRadiusKm" INTEGER NOT NULL DEFAULT 15,
    "bio" TEXT NOT NULL DEFAULT '',
    "dailyRateMin" INTEGER,
    "dailyRateMax" INTEGER,
    "availabilityStatus" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "preferredWorkingHours" TEXT NOT NULL DEFAULT 'Flexible (9 AM - 6 PM)',
    "preferredEmploymentType" TEXT NOT NULL DEFAULT 'DAILY_WAGE',
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "showPhonePublicly" BOOLEAN NOT NULL DEFAULT false,
    "showEmailPublicly" BOOLEAN NOT NULL DEFAULT false,
    "publicLocationLevel" TEXT NOT NULL DEFAULT 'CITY_AREA',
    "isProfilePublic" BOOLEAN NOT NULL DEFAULT true,
    "profileViews" INTEGER NOT NULL DEFAULT 0,
    "verificationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "kaamScore" INTEGER NOT NULL DEFAULT 0,
    "kaamScoreBreakdown" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WorkerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_WorkerProfile" ("area", "availabilityStatus", "bio", "city", "createdAt", "dailyRateMax", "dailyRateMin", "experienceYears", "id", "kaamScore", "kaamScoreBreakdown", "preferredLanguage", "profession", "state", "updatedAt", "userId", "verificationStatus", "workerCode") SELECT "area", "availabilityStatus", "bio", "city", "createdAt", "dailyRateMax", "dailyRateMin", "experienceYears", "id", "kaamScore", "kaamScoreBreakdown", "preferredLanguage", "profession", "state", "updatedAt", "userId", "verificationStatus", "workerCode" FROM "WorkerProfile";
DROP TABLE "WorkerProfile";
ALTER TABLE "new_WorkerProfile" RENAME TO "WorkerProfile";
CREATE UNIQUE INDEX "WorkerProfile_userId_key" ON "WorkerProfile"("userId");
CREATE UNIQUE INDEX "WorkerProfile_workerCode_key" ON "WorkerProfile"("workerCode");
CREATE INDEX "WorkerProfile_profession_idx" ON "WorkerProfile"("profession");
CREATE INDEX "WorkerProfile_city_idx" ON "WorkerProfile"("city");
CREATE INDEX "WorkerProfile_availabilityStatus_idx" ON "WorkerProfile"("availabilityStatus");
CREATE INDEX "WorkerProfile_verificationStatus_idx" ON "WorkerProfile"("verificationStatus");
CREATE INDEX "WorkerProfile_kaamScore_idx" ON "WorkerProfile"("kaamScore");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
