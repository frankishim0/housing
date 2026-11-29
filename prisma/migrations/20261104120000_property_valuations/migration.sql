-- Adds user property valuation history (estimates only, not formal valuations).
CREATE TABLE IF NOT EXISTS "PropertyValuation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "propertyType" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "landSizeSqm" DECIMAL(14,2),
    "buildingSizeSqm" DECIMAL(14,2),
    "amenities" TEXT[],
    "currencyCode" VARCHAR(3) NOT NULL,
    "lowValue" DECIMAL(18,2) NOT NULL,
    "averageValue" DECIMAL(18,2) NOT NULL,
    "highValue" DECIMAL(18,2) NOT NULL,
    "confidence" TEXT NOT NULL,
    "comparableCount" INTEGER NOT NULL,
    "comparables" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PropertyValuation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "PropertyValuation_userId_createdAt_idx" ON "PropertyValuation"("userId", "createdAt");
ALTER TABLE "PropertyValuation" ADD CONSTRAINT "PropertyValuation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
