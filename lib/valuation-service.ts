import { ListingType, Prisma, PropertyStatus, type PropertyValuation } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getLocationIdsWithinRadius } from '@/lib/location';
import { AREA_UNITS, estimateValue, type Comparable, type ValuationInput } from '@/lib/valuation';

const RADII_KM = [5, 25, 100];
const MIN_COMPARABLES = 5;

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * rad) / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLng - aLng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Published sale listings in the same currency, searched in widening radii until enough data is found. */
export async function findComparables(input: ValuationInput): Promise<Comparable[]> {
  let found: Comparable[] = [];
  for (const radius of RADII_KM) {
    const locationIds = await getLocationIdsWithinRadius(input.latitude, input.longitude, radius);
    if (!locationIds.length) continue;
    const properties = await prisma.property.findMany({
      where: {
        status: PropertyStatus.PUBLISHED,
        listingType: ListingType.SALE,
        currencyCode: input.currencyCode,
        locationId: { in: locationIds },
        price: { gt: 0 },
        size: { gt: 0 },
        ...(input.excludePropertyId ? { id: { not: input.excludePropertyId } } : {}),
      },
      select: { id: true, slug: true, title: true, type: true, price: true, size: true, sizeUnit: true, location: { select: { latitude: true, longitude: true, area: true, city: true } } },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
    found = properties.map((property) => ({
      id: property.id,
      slug: property.slug,
      title: property.title,
      type: property.type,
      price: Number(property.price),
      areaSqm: Number(property.size) * AREA_UNITS[property.sizeUnit],
      distanceKm: Math.round(haversineKm(input.latitude, input.longitude, property.location.latitude ?? 0, property.location.longitude ?? 0) * 10) / 10,
      area: property.location.area,
      city: property.location.city,
    }));
    if (found.length >= MIN_COMPARABLES) break;
  }
  return found;
}

export async function createValuation(userId: string, input: ValuationInput) {
  const result = estimateValue(input, await findComparables(input));
  if (!result) return null;
  return prisma.propertyValuation.create({
    data: {
      userId,
      propertyType: input.propertyType,
      condition: input.condition,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      landSizeSqm: result.landSqm === null ? null : new Prisma.Decimal(result.landSqm.toFixed(2)),
      buildingSizeSqm: result.buildingSqm === null ? null : new Prisma.Decimal(result.buildingSqm.toFixed(2)),
      amenities: input.amenities,
      currencyCode: input.currencyCode,
      lowValue: result.low,
      averageValue: result.average,
      highValue: result.high,
      confidence: result.confidence,
      comparableCount: result.comparables.length,
      comparables: result.comparables,
    },
  });
}

export type StoredComparable = Comparable & { pricePerSqm: number };

export type PresentedValuation = {
  id: string;
  propertyType: string;
  condition: string;
  address: string;
  latitude: number;
  longitude: number;
  landSizeSqm: number | null;
  buildingSizeSqm: number | null;
  amenities: string[];
  currencyCode: string;
  low: number;
  average: number;
  high: number;
  confidence: string;
  comparables: StoredComparable[];
  createdAt: string;
};

export function presentValuation(row: PropertyValuation): PresentedValuation {
  return {
    id: row.id,
    propertyType: row.propertyType,
    condition: row.condition,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    landSizeSqm: row.landSizeSqm === null ? null : Number(row.landSizeSqm),
    buildingSizeSqm: row.buildingSizeSqm === null ? null : Number(row.buildingSizeSqm),
    amenities: row.amenities,
    currencyCode: row.currencyCode,
    low: Number(row.lowValue),
    average: Number(row.averageValue),
    high: Number(row.highValue),
    confidence: row.confidence,
    comparables: Array.isArray(row.comparables) ? (row.comparables as unknown as StoredComparable[]) : [],
    createdAt: row.createdAt.toISOString(),
  };
}

export function getUserValuation(userId: string, id: string) {
  return prisma.propertyValuation.findFirst({ where: { id, userId } });
}
