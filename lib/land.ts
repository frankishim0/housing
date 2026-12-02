/**
 * Land listings: the allowed values, labels and input checks shared by the
 * listing form, the API routes, search and the property pages.
 */
export const LAND_USES = ['RESIDENTIAL', 'COMMERCIAL', 'AGRICULTURAL', 'INDUSTRIAL', 'MIXED_USE'] as const;
export const LAND_TITLE_TYPES = [
  'CERTIFICATE_OF_OCCUPANCY',
  'GOVERNORS_CONSENT',
  'DEED_OF_ASSIGNMENT',
  'REGISTERED_CONVEYANCE',
  'TITLE_DEED',
  'FREEHOLD',
  'LEASEHOLD',
  'CUSTOMARY',
  'UNDOCUMENTED',
  'OTHER',
] as const;
export const ROAD_ACCESS = ['TARRED', 'GRAVEL', 'UNPAVED', 'NONE'] as const;

export type LandUse = (typeof LAND_USES)[number];
export type LandTitleType = (typeof LAND_TITLE_TYPES)[number];
export type RoadAccess = (typeof ROAD_ACCESS)[number];

export const LAND_USE_LABELS: Record<LandUse, string> = {
  RESIDENTIAL: 'Residential',
  COMMERCIAL: 'Commercial',
  AGRICULTURAL: 'Agricultural',
  INDUSTRIAL: 'Industrial',
  MIXED_USE: 'Mixed use',
};

export const LAND_TITLE_LABELS: Record<LandTitleType, string> = {
  CERTIFICATE_OF_OCCUPANCY: 'Certificate of Occupancy',
  GOVERNORS_CONSENT: "Governor's Consent",
  DEED_OF_ASSIGNMENT: 'Deed of Assignment',
  REGISTERED_CONVEYANCE: 'Registered conveyance',
  TITLE_DEED: 'Registered title deed',
  FREEHOLD: 'Freehold',
  LEASEHOLD: 'Leasehold',
  CUSTOMARY: 'Customary or family title',
  UNDOCUMENTED: 'Not yet documented',
  OTHER: 'Other',
};

export const ROAD_ACCESS_LABELS: Record<RoadAccess, string> = {
  TARRED: 'Tarred road',
  GRAVEL: 'Gravel road',
  UNPAVED: 'Unpaved road',
  NONE: 'No direct road access',
};

export function isLandType(type: unknown): boolean {
  return typeof type === 'string' && type.trim().toLowerCase() === 'land';
}

export function landUseLabel(value: string | null | undefined) {
  return value && value in LAND_USE_LABELS ? LAND_USE_LABELS[value as LandUse] : null;
}

export function landTitleLabel(value: string | null | undefined) {
  return value && value in LAND_TITLE_LABELS ? LAND_TITLE_LABELS[value as LandTitleType] : null;
}

export function roadAccessLabel(value: string | null | undefined) {
  return value && value in ROAD_ACCESS_LABELS ? ROAD_ACCESS_LABELS[value as RoadAccess] : null;
}

function triState(value: unknown): boolean | null {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return null;
}

export type LandData = {
  landUse: LandUse | null;
  landTitleType: LandTitleType | null;
  roadAccess: RoadAccess | null;
  hasSurveyPlan: boolean | null;
  isFenced: boolean | null;
  leaseTermYears: number | null;
};

export const EMPTY_LAND_DATA: LandData = {
  landUse: null,
  landTitleType: null,
  roadAccess: null,
  hasSurveyPlan: null,
  isFenced: null,
  leaseTermYears: null,
};

/** Validates the land fields of a create request. Non-land listings always get empty land data. */
export function parseLandInput(body: Record<string, unknown>): { data: LandData } | { error: string } {
  if (!isLandType(body.type)) return { data: EMPTY_LAND_DATA };
  const landUse = String(body.landUse ?? '');
  if (!(LAND_USES as readonly string[]).includes(landUse)) return { error: 'Choose what the land is zoned or used for.' };
  const landTitleType = String(body.landTitleType ?? '');
  if (!(LAND_TITLE_TYPES as readonly string[]).includes(landTitleType)) return { error: 'Choose the type of title document for this land.' };
  const roadValue = body.roadAccess === undefined || body.roadAccess === '' || body.roadAccess === null ? null : String(body.roadAccess);
  if (roadValue !== null && !(ROAD_ACCESS as readonly string[]).includes(roadValue)) return { error: 'Choose a valid road access option.' };
  let leaseTermYears: number | null = null;
  if (body.leaseTermYears !== undefined && body.leaseTermYears !== '' && body.leaseTermYears !== null) {
    const years = Number(body.leaseTermYears);
    if (!Number.isInteger(years) || years < 1 || years > 999) return { error: 'Enter the lease term as a whole number of years.' };
    leaseTermYears = years;
  }
  if (body.listingType === 'LEASE' && leaseTermYears === null) return { error: 'Enter the lease term in years for land offered on lease.' };
  return {
    data: {
      landUse: landUse as LandUse,
      landTitleType: landTitleType as LandTitleType,
      roadAccess: roadValue as RoadAccess | null,
      hasSurveyPlan: triState(body.hasSurveyPlan),
      isFenced: triState(body.isFenced),
      leaseTermYears: body.listingType === 'LEASE' || body.listingType === 'LONG_TERM_RENT' ? leaseTermYears : null,
    },
  };
}
