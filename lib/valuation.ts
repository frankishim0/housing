import { z } from 'zod';

export const VALUATION_DISCLAIMER =
  'This is an automated estimate based on listings on this platform. It is not a formal professional valuation, appraisal, or financial advice.';

export const VALUATION_PROPERTY_TYPES = ['Land', 'House', 'Apartment', 'Villa', 'Duplex', 'Condo', 'Townhouse', 'Studio', 'Penthouse', 'Office', 'Shop/Retail', 'Warehouse', 'Commercial property', 'Industrial property', 'Other'] as const;
export const VALUATION_CONDITIONS = ['POOR', 'FAIR', 'GOOD', 'EXCELLENT'] as const;
export const VALUATION_AMENITIES = ['Parking', 'Swimming pool', 'Security', 'Generator', 'Water supply', 'Garden', 'Furnished', 'Air conditioning'] as const;
export const AREA_UNITS = { SQUARE_METERS: 1, SQUARE_FEET: 0.09290304, ACRES: 4046.8564224, HECTARES: 10_000 } as const;
export type AreaUnit = keyof typeof AREA_UNITS;
export type ValuationConfidence = 'HIGH' | 'MEDIUM' | 'LOW';

const MAX_AREA_SQM = 1_000_000_000;
const optionalArea = z.number().positive().finite().optional();

export const valuationInputSchema = z.object({
  propertyType: z.enum(VALUATION_PROPERTY_TYPES),
  condition: z.enum(VALUATION_CONDITIONS),
  address: z.string().trim().min(2).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  areaUnit: z.enum(['SQUARE_METERS', 'SQUARE_FEET', 'ACRES', 'HECTARES']).default('SQUARE_METERS'),
  landSize: optionalArea,
  buildingSize: optionalArea,
  amenities: z.array(z.enum(VALUATION_AMENITIES)).max(VALUATION_AMENITIES.length).default([]),
  currencyCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  excludePropertyId: z.string().trim().min(1).max(64).optional(),
}).superRefine((value, context) => {
  const primary = value.propertyType === 'Land' ? value.landSize : value.buildingSize ?? value.landSize;
  if (!primary) {
    context.addIssue({ code: 'custom', path: [value.propertyType === 'Land' ? 'landSize' : 'buildingSize'], message: value.propertyType === 'Land' ? 'Land size is required.' : 'Building size is required.' });
  }
  for (const key of ['landSize', 'buildingSize'] as const) {
    const sqm = value[key] === undefined ? 0 : value[key]! * AREA_UNITS[value.areaUnit];
    if (sqm > MAX_AREA_SQM) context.addIssue({ code: 'custom', path: [key], message: 'Size is too large.' });
  }
});
export type ValuationInput = z.infer<typeof valuationInputSchema>;

export type Comparable = {
  id: string;
  slug: string;
  title: string;
  type: string;
  price: number;
  areaSqm: number;
  distanceKm: number;
  area: string;
  city: string;
};

export type ValuationResult = {
  low: number;
  average: number;
  high: number;
  confidence: ValuationConfidence;
  comparables: Array<Comparable & { pricePerSqm: number }>;
  landSqm: number | null;
  buildingSqm: number | null;
};

const CONDITION_FACTOR = { POOR: 0.8, FAIR: 0.92, GOOD: 1, EXCELLENT: 1.1 } as const;
const AMENITY_STEP = 0.015;
const AMENITY_CAP = 0.1;

export function toSquareMeters(value: number | undefined, unit: AreaUnit) {
  return value === undefined ? null : value * AREA_UNITS[unit];
}

export function percentile(sorted: number[], p: number) {
  if (!sorted.length) return NaN;
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

function round(value: number) {
  return Math.round(value);
}

/** Drops comparables whose price per m² lies outside 1.5×IQR; only applies with enough data to be meaningful. */
function trimOutliers<T extends { pricePerSqm: number }>(items: T[]) {
  if (items.length < 5) return items;
  const sorted = items.map((item) => item.pricePerSqm).sort((a, b) => a - b);
  const q1 = percentile(sorted, 0.25);
  const q3 = percentile(sorted, 0.75);
  const spread = (q3 - q1) * 1.5;
  return items.filter((item) => item.pricePerSqm >= q1 - spread && item.pricePerSqm <= q3 + spread);
}

/**
 * Estimates a value range from comparable sale listings (price per m²) adjusted for condition,
 * amenities and, for buildings, plot size. Returns null when there is no market data at all.
 */
export function estimateValue(input: ValuationInput, comparables: Comparable[]): ValuationResult | null {
  const isLand = input.propertyType === 'Land';
  const landSqm = toSquareMeters(input.landSize, input.areaUnit);
  const buildingSqm = toSquareMeters(input.buildingSize, input.areaUnit);
  const subjectSqm = isLand ? landSqm : buildingSqm ?? landSqm;
  if (!subjectSqm) return null;

  const valid = comparables
    .filter((item) => item.price > 0 && item.areaSqm > 0 && Number.isFinite(item.price) && Number.isFinite(item.areaSqm))
    .map((item) => ({ ...item, pricePerSqm: item.price / item.areaSqm }));
  const sameType = valid.filter((item) => item.type === input.propertyType);
  const pool = trimOutliers(sameType.length >= 3 ? sameType : valid);
  if (!pool.length) return null;

  const rates = pool.map((item) => item.pricePerSqm).sort((a, b) => a - b);
  const median = percentile(rates, 0.5);
  let q1 = percentile(rates, 0.25);
  let q3 = percentile(rates, 0.75);
  // Always show a sensible range, even with very few or tightly clustered comparables.
  q1 = Math.min(q1, median * 0.9);
  q3 = Math.max(q3, median * 1.1);

  let factor = CONDITION_FACTOR[input.condition];
  if (!isLand) {
    factor *= 1 + Math.min(AMENITY_CAP, input.amenities.length * AMENITY_STEP);
    if (landSqm && buildingSqm) factor *= Math.min(1.1, Math.max(0.95, 0.95 + 0.05 * (landSqm / buildingSqm)));
  }
  const scale = subjectSqm * factor;

  const confidence: ValuationConfidence = pool.length >= 8 && pool.filter((item) => item.distanceKm <= 5).length >= 5 && sameType.length >= 5
    ? 'HIGH'
    : pool.length >= 4 ? 'MEDIUM' : 'LOW';

  return {
    low: round(q1 * scale),
    average: round(median * scale),
    high: round(q3 * scale),
    confidence,
    comparables: [...pool].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6),
    landSqm,
    buildingSqm,
  };
}
