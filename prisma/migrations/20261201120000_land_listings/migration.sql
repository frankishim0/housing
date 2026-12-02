-- Land listings: optional land-specific details plus a moderator-controlled title verification flag.
-- IF NOT EXISTS keeps this safe on databases already synced with `db push`.
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "landUse" TEXT;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "landTitleType" TEXT;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "roadAccess" TEXT;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "hasSurveyPlan" BOOLEAN;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "isFenced" BOOLEAN;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "leaseTermYears" INTEGER;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "titleVerified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "titleVerifiedAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Property_type_landUse_idx" ON "Property"("type", "landUse");
