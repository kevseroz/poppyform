-- Forms made before accounts existed have no owner. They were test forms, so they are
-- deleted (decided 2026-11-30) rather than given to an account.
DELETE FROM "Form" WHERE "ownerId" IS NULL;

-- Every form now belongs to a user.
ALTER TABLE "Form" ALTER COLUMN "ownerId" SET NOT NULL;
