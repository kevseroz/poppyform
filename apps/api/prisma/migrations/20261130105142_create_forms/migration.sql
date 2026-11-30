-- CreateEnum
CREATE TYPE "FormStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateTable
CREATE TABLE "Form" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Untitled form',
    "slug" TEXT NOT NULL,
    "status" "FormStatus" NOT NULL DEFAULT 'draft',
    "theme" JSONB NOT NULL DEFAULT '{}',
    "draftContent" JSONB NOT NULL DEFAULT '{"questions":[],"rules":[]}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Form_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Form_slug_key" ON "Form"("slug");

-- CreateIndex
CREATE INDEX "Form_updatedAt_idx" ON "Form"("updatedAt" DESC);
