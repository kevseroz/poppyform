-- AlterTable
ALTER TABLE "Form" ADD COLUMN     "draftRevision" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "draftContent" SET DEFAULT '{"questions":[],"rules":[],"screens":{"welcome":{"enabled":false,"title":"","description":"","buttonLabel":"Start"},"thankYou":{"title":"Thanks for your answers!","description":""}}}';
