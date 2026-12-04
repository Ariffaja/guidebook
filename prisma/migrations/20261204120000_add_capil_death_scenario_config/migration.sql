CREATE TABLE `CapilDeathScenarioConfig` (
  `key` VARCHAR(64) NOT NULL,
  `opening` TEXT NOT NULL,
  `closing` TEXT NOT NULL,
  `documentTitles` JSON NOT NULL,
  `conditionsByDocument` JSON NOT NULL,
  `version` INTEGER NOT NULL DEFAULT 1,
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CapilDeathScenarioAuditLog` (
  `id` VARCHAR(64) NOT NULL,
  `scenarioKey` VARCHAR(64) NOT NULL,
  `actorUserId` INTEGER NULL,
  `actorName` VARCHAR(100) NOT NULL,
  `actorEmail` VARCHAR(191) NOT NULL,
  `beforeState` JSON NOT NULL,
  `afterState` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `CapilDeathScenarioAuditLog_scenarioKey_createdAt_idx` (`scenarioKey`, `createdAt`),
  INDEX `CapilDeathScenarioAuditLog_actorUserId_idx` (`actorUserId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
