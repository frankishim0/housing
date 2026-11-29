import assert from 'node:assert/strict';
import { estimateValue, valuationInputSchema, type Comparable } from '../lib/valuation';
import { buildValuationReport } from '../lib/valuation-pdf';

const base = { propertyType: 'House', condition: 'GOOD', address: 'Test', latitude: 9, longitude: 7, areaUnit: 'SQUARE_METERS', buildingSize: 100, amenities: [], currencyCode: 'ngn' };
const comp = (i: number, price: number, type = 'House', distanceKm = 1): Comparable => ({ id: `c${i}`, slug: `c${i}`, title: `Comp ${i}`, type, price, areaSqm: 100, distanceKm, area: 'A', city: 'B' });

const input = valuationInputSchema.parse(base);
assert.equal(input.currencyCode, 'NGN');
assert.equal(valuationInputSchema.safeParse({ ...base, buildingSize: undefined }).success, false);
assert.equal(valuationInputSchema.safeParse({ ...base, latitude: 120 }).success, false);
assert.equal(valuationInputSchema.safeParse({ ...base, propertyType: 'Land', landSize: undefined }).success, false);
assert.equal(valuationInputSchema.safeParse({ ...base, buildingSize: -5 }).success, false);

assert.equal(estimateValue(input, []), null);

const comps = [100, 110, 120, 130, 140, 150, 160, 170].map((p, i) => comp(i, p * 1000));
const result = estimateValue(input, comps)!;
assert.ok(result.low < result.average && result.average < result.high);
assert.equal(result.average, 135_000);
assert.equal(result.confidence, 'HIGH');

// Outlier is excluded, condition and amenities adjust the estimate.
const withOutlier = estimateValue(input, [...comps, comp(99, 50_000_000)])!;
assert.ok(withOutlier.comparables.every((item) => item.id !== 'c99'));
const excellent = estimateValue(valuationInputSchema.parse({ ...base, condition: 'EXCELLENT', amenities: ['Security', 'Parking'] }), comps)!;
assert.ok(excellent.average > result.average);
const poor = estimateValue(valuationInputSchema.parse({ ...base, condition: 'POOR' }), comps)!;
assert.ok(poor.average < result.average);

// A single comparable still yields a range with low confidence.
const single = estimateValue(input, [comp(1, 100_000)])!;
assert.equal(single.confidence, 'LOW');
assert.ok(single.low < single.average && single.average < single.high);

// Unit conversion: 1 hectare of land = 10,000 sqm.
const land = estimateValue(valuationInputSchema.parse({ ...base, propertyType: 'Land', landSize: 1, areaUnit: 'HECTARES' }), [{ ...comp(1, 1_000_000, 'Land'), areaSqm: 1000 }])!;
assert.equal(land.average, 10_000_000);

const pdf = buildValuationReport({ id: 'x', propertyType: 'House', condition: 'GOOD', address: 'Abuja (test)', latitude: 9, longitude: 7, landSizeSqm: null, buildingSizeSqm: 100, amenities: [], currencyCode: 'NGN', low: 1, average: 2, high: 3, confidence: 'LOW', comparables: result.comparables, createdAt: new Date().toISOString() });
assert.equal(pdf.subarray(0, 8).toString(), '%PDF-1.4');
assert.ok(pdf.toString('latin1').includes('not a formal professional valuation'));
console.log('valuation tests passed');
