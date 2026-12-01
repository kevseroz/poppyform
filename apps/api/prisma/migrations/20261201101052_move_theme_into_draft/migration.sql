-- The theme now lives inside draftContent (and is frozen into each FormVersion on publish).
-- Every row held the unused default {}, so nothing is lost.
ALTER TABLE "Form" DROP COLUMN "theme";
