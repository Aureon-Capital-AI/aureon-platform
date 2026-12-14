-- AlterTable
ALTER TABLE "User" ADD COLUMN     "guidelinesAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "onboardedAt" TIMESTAMP(3);

-- Clean up legacy handles before they become unique. Handles used to be free
-- text with no uniqueness check. Normalise them to the new format
-- (lowercase, no leading "@"), clear any that still don't fit 3-20 chars of
-- [a-z0-9_], and on duplicates keep the oldest account's. Cleared members
-- pick a new handle at /welcome, which every existing member goes through.
UPDATE "User" SET "handle" = lower(regexp_replace(trim("handle"), '^@+', ''))
  WHERE "handle" IS NOT NULL;

UPDATE "User" SET "handle" = NULL
  WHERE "handle" IS NOT NULL AND "handle" !~ '^[a-z0-9_]{3,20}$';

UPDATE "User" AS u SET "handle" = NULL
  FROM "User" AS older
  WHERE u."handle" = older."handle"
    AND (older."createdAt" < u."createdAt"
         OR (older."createdAt" = u."createdAt" AND older."id" < u."id"));

-- CreateIndex
CREATE UNIQUE INDEX "User_handle_key" ON "User"("handle");
