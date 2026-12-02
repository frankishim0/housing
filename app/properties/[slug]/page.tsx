import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Bath, BedDouble, CarFront, Check, FileCheck2, MapPin, Share2, ShieldCheck, Star } from 'lucide-react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { presentProperty, PROPERTY_WITH_RELATIONS_INCLUDE } from '@/lib/property-presenter';
import { canViewNonPublicProperty, isPubliclyVisibleStatus } from '@/lib/property-lifecycle';
import { FavoriteButton } from '@/components/favorite-button';
import { PropertyContactActions } from '@/components/property-contact-actions';
import { CurrencyPrice } from '@/components/currency-price';
import { PropertyValueEstimator } from '@/components/property-value-estimator';
import { VALUATION_AMENITIES } from '@/lib/valuation';
import { convertMeasurement, formatMeasurement } from '@/lib/international';
import { PropertyMap } from '@/components/property-map';
import { AdminTitleVerify } from '@/components/admin-title-verify';
import { isLandType, landTitleLabel, landUseLabel, roadAccessLabel } from '@/lib/land';
import { PropertyMediaManager } from '@/components/property-media-manager';
import { sortPublicMedia } from '@/lib/property-media-management';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const property = await prisma.property.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    select: { title: true, description: true, slug: true, status: true, ownerId: true, agentId: true, media: { where: { type: 'IMAGE' }, orderBy: [{ isCover: 'desc' }, { order: 'asc' }, { id: 'asc' }], take: 1, select: { url: true } } },
  });
  if (!property) return { title: 'Property not found | Nova Domus' };
  if (!isPubliclyVisibleStatus(property.status)) {
    const user = await getSessionUser();
    if (!canViewNonPublicProperty(user, property)) return { title: 'Property not found | Nova Domus' };
  }
  const url = process.env.APP_URL ? `${process.env.APP_URL.replace(/\/$/, '')}/properties/${property.slug}` : undefined;
  return {
    title: `${property.title} | Nova Domus`,
    description: property.description.slice(0, 160),
    alternates: url ? { canonical: url } : undefined,
    openGraph: { title: property.title, description: property.description.slice(0, 200), ...(url ? { url } : {}), type: 'website', images: property.media.map((item) => item.url) },
  };
}

export default async function PropertyDetailsPage({ params }: { params: Promise<{ slug: string }> }) {
  const propertyRecord = await prisma.property.findFirst({
    where: { OR: [{ slug: (await params).slug }, { id: (await params).slug }] },
    include: PROPERTY_WITH_RELATIONS_INCLUDE,
  });

  if (!propertyRecord) {
    notFound();
  }
  const currentUser = await getSessionUser();
  if (!isPubliclyVisibleStatus(propertyRecord.status) && !canViewNonPublicProperty(currentUser, propertyRecord)) {
    notFound();
  }
  const publicMedia = sortPublicMedia(propertyRecord.media);
  const managedMedia = [...propertyRecord.media].sort((left, right) => left.order - right.order || left.id.localeCompare(right.id));
  if (!currentUser || ![propertyRecord.ownerId, propertyRecord.agentId].includes(currentUser.id)) {
    await prisma.property.update({ where: { id: propertyRecord.id }, data: { viewCount: { increment: 1 } } });
  }
  let buyers: { id: string; name: string }[] = [];
  if (currentUser && [propertyRecord.ownerId, propertyRecord.agentId].includes(currentUser.id)) {
    const [enquiries, viewings] = await Promise.all([
      prisma.enquiry.findMany({ where: { propertyId: propertyRecord.id, user: { role: { in: ['USER', 'TENANT'] } } }, select: { user: { select: { id: true, name: true } } }, take: 20 }),
      prisma.viewing.findMany({ where: { propertyId: propertyRecord.id, requester: { role: { in: ['USER', 'TENANT'] } } }, select: { requester: { select: { id: true, name: true } } }, take: 20 }),
    ]);
    buyers = [...new Map([...enquiries.map(({ user }) => user), ...viewings.map(({ requester }) => requester)]
      .filter((buyer) => buyer.id !== currentUser.id)
      .map((buyer) => [buyer.id, buyer])).values()];
  }
  const property = presentProperty(propertyRecord);
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Residence',
    name: property.title,
    description: property.description,
    image: property.image,
    address: {
      '@type': 'PostalAddress',
      addressLocality: property.location.city,
      addressRegion: property.location.state,
      addressCountry: property.location.countryCode ?? property.location.country,
      postalCode: property.location.postalCode ?? undefined,
      streetAddress: property.location.hideExactAddress ? undefined : property.location.address,
    },
    geo: property.location.latitude !== null && property.location.latitude !== undefined && property.location.longitude !== null && property.location.longitude !== undefined
      ? { '@type': 'GeoCoordinates', latitude: property.location.latitude, longitude: property.location.longitude }
      : undefined,
    offers: {
      '@type': 'Offer',
      price: property.price,
      priceCurrency: property.currency,
      availability: propertyRecord.status === 'PUBLISHED' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability',
      url: process.env.APP_URL ? `${process.env.APP_URL.replace(/\/$/, '')}/properties/${property.slug}` : undefined,
    },
  };

  const similarRecords = await prisma.property.findMany({
    where: { id: { not: property.id }, status: 'PUBLISHED', location: { city: property.location.city } },
    include: PROPERTY_WITH_RELATIONS_INCLUDE,
    take: 3,
  });
  const similar = similarRecords.map((item) => presentProperty(item));

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/search">Search</Link>
          <span>/</span>
          <span className="text-slate-900">{property.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <FavoriteButton propertyId={property.id} />
          <button className="rounded-full border border-slate-200 bg-white p-2 text-slate-700"><Share2 size={16} /></button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_0.8fr]">
        <div>
          <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <Image src={property.image} alt={property.title} width={1200} height={900} className="h-[420px] w-full object-cover" />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {property.images.map((image, index) => (
              <Image key={`${image}-${index}`} src={image} alt={`${property.title} ${index + 1}`} width={600} height={400} className="h-36 w-full rounded-2xl object-cover" />
            ))}
          </div>
          {publicMedia.some((item) => item.type === 'VIDEO') && <section className="mt-8">
            <h2 className="mb-3 text-xl font-semibold text-slate-900">Walkthrough videos</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {publicMedia.filter((item) => item.type === 'VIDEO').map((item) => <video key={item.id} controls preload="metadata" className="aspect-video w-full rounded-2xl bg-slate-950" src={item.url} aria-label={item.fileName ?? `${property.title} walkthrough`} />)}
            </div>
          </section>}
          {propertyRecord.location.latitude !== null && propertyRecord.location.longitude !== null && <section className="mt-8">
            <h2 className="mb-3 text-xl font-semibold text-slate-900">Property location</h2>
            <PropertyMap properties={[property]} preferredCurrency={currentUser?.preferredCurrency ?? 'USD'} />
          </section>}
          {currentUser && [propertyRecord.ownerId, propertyRecord.agentId].includes(currentUser.id) && <PropertyMediaManager propertyId={property.id} media={managedMedia.map(({ id, fileName, type, isCover, order, url }) => ({ id, fileName, type, isCover, order, ...(type === 'DOCUMENT' ? {} : { url }) }))} />}

          <div className="mt-8 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{property.tag}</span>
                  {property.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                      <ShieldCheck size={12} /> Verified listing
                    </span>
                  )}
                  {property.verifiedAt && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      Verified on {new Intl.DateTimeFormat(currentUser?.preferredLanguage ?? 'en', { dateStyle: 'medium', timeZone: currentUser?.timeZone ?? undefined }).format(new Date(property.verifiedAt))}
                    </span>
                  )}
                </div>
                <h1 className="text-3xl font-bold text-slate-900">{property.title}</h1>
                {property.verified && <p className="mt-2 max-w-2xl text-xs text-slate-500">Listing information and supporting evidence were reviewed. This review does not guarantee ownership, condition, or legitimacy; verify details independently before making a decision.</p>}
              </div>
              <div className="text-right">
                <CurrencyPrice amount={property.price} currency={property.currency} preferredCurrency={currentUser?.preferredCurrency ?? 'USD'} className="text-3xl font-bold text-slate-900" />
                <p className="text-sm text-slate-500">{property.listingType === 'Sale' ? 'Asking price · ' : ''}{property.listingType} • {property.status}</p>
                {property.listingType === 'Sale' && (
                  <PropertyValueEstimator
                    signedIn={Boolean(currentUser)}
                    currency={property.currency}
                    userCurrency={currentUser?.preferredCurrency}
                    askingPrice={{ amount: property.price, currency: property.currency }}
                    prefill={{
                      address: [property.location.address, property.location.area, property.location.city, property.location.state, property.location.country].filter(Boolean).join(', '),
                      latitude: property.location.latitude ?? null,
                      longitude: property.location.longitude ?? null,
                      propertyType: property.type,
                      ...(property.type === 'Land' ? { landSize: property.size } : { buildingSize: property.size }),
                      areaUnit: property.sizeUnit,
                      amenities: [
                        property.hasPool && 'Swimming pool',
                        property.hasSecurity && 'Security',
                        (property.parkingSpaces ?? 0) > 0 && 'Parking',
                        property.furnished && 'Furnished',
                        ...property.amenities.filter((name) => (VALUATION_AMENITIES as readonly string[]).includes(name)),
                      ].filter((item): item is string => Boolean(item)),
                      excludePropertyId: property.id,
                    }}
                  />
                )}
              </div>
            </div>

            {isLandType(property.type) ? (
              <>
                <div className="mt-6 grid gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-slate-500"><MapPin size={16} /> Location</div><p className="mt-2 font-semibold text-slate-900">{[property.location.area, property.location.city, property.location.state, property.location.country].filter(Boolean).join(', ')}</p></div>
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">Plot size</div><p className="mt-2 font-semibold text-slate-900">{formatMeasurement(convertMeasurement(property.size, property.sizeUnit, currentUser?.measurementUnit ?? property.sizeUnit), currentUser?.measurementUnit ?? property.sizeUnit)}</p></div>
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">Land use</div><p className="mt-2 font-semibold text-slate-900">{landUseLabel(property.landUse) || 'Not stated'}</p></div>
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-slate-500"><FileCheck2 size={16} /> Title</div><p className="mt-2 font-semibold text-slate-900">{landTitleLabel(property.landTitleType) || 'Not stated'}</p>{property.titleVerified && <p className="mt-1 text-xs font-semibold text-amber-700">Title verified by Nova Domus</p>}</div>
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">Road access</div><p className="mt-2 font-semibold text-slate-900">{roadAccessLabel(property.roadAccess) || 'Not stated'}</p></div>
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">Survey plan</div><p className="mt-2 font-semibold text-slate-900">{property.hasSurveyPlan === null || property.hasSurveyPlan === undefined ? 'Not stated' : property.hasSurveyPlan ? 'Available' : 'Not yet'}</p></div>
                  <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">Fenced</div><p className="mt-2 font-semibold text-slate-900">{property.isFenced === null || property.isFenced === undefined ? 'Not stated' : property.isFenced ? 'Yes' : 'No'}</p></div>
                  {property.leaseTermYears ? <div className="rounded-2xl bg-slate-50 p-4"><div className="text-slate-500">Lease term</div><p className="mt-2 font-semibold text-slate-900">{property.leaseTermYears} years</p></div> : null}
                </div>
                <p className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Before paying for land, have a lawyer check the title at the land registry and a licensed surveyor confirm the boundaries. A listing badge is not legal advice.</p>
                {currentUser?.role === 'ADMIN' && <AdminTitleVerify propertyId={property.id} verified={Boolean(property.titleVerified)} />}
              </>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-slate-500"><MapPin size={16} /> Location</div><p className="mt-2 font-semibold text-slate-900">{[property.location.area, property.location.city, property.location.state, property.location.country].filter(Boolean).join(', ')}</p></div>
              <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-slate-500"><BedDouble size={16} /> Bedrooms</div><p className="mt-2 font-semibold text-slate-900">{property.bedrooms}</p></div>
              <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-slate-500"><Bath size={16} /> Bathrooms</div><p className="mt-2 font-semibold text-slate-900">{property.bathrooms}</p></div>
              <div className="rounded-2xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-slate-500"><CarFront size={16} /> Size</div><p className="mt-2 font-semibold text-slate-900">{formatMeasurement(convertMeasurement(property.size, property.sizeUnit, currentUser?.measurementUnit ?? property.sizeUnit), currentUser?.measurementUnit ?? property.sizeUnit)}</p></div>
              </div>
            )}

            <div className="mt-8">
              <h2 className="text-2xl font-semibold text-slate-900">Description</h2>
              <p className="mt-4 text-slate-600">{property.description}</p>
            </div>

            <div className="mt-8">
              <h3 className="text-xl font-semibold text-slate-900">Amenities</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {property.amenities.map((amenity) => (
                  <span key={amenity} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{amenity}</span>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">Property features</h3>
                <ul className="mt-4 space-y-3 text-slate-600">
                  {['Listing details reviewed', 'Location details provided by advertiser', 'Property features as listed', 'Contact the listing professional for details'].map((feature) => (
                    <li key={feature} className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> {feature}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-slate-900">Availability</h3>
                <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-emerald-700">
                  <p className="font-semibold">{property.status}</p>
                  <p className="mt-1 text-sm">Available for viewing and negotiation</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <Image src={property.owner.avatar} alt={property.owner.name} width={120} height={120} unoptimized className="h-16 w-16 rounded-full object-cover" />
              <div>
                <p className="text-xl font-semibold text-slate-900">{property.owner.name}</p>
                <p className="text-sm text-slate-500">{property.owner.company}</p>
                {property.owner.verified && <p className="mt-1 text-xs font-semibold text-emerald-800">Verified identity</p>}
                {property.owner.verifiedAt && <p className="mt-1 text-xs text-slate-500">Identity checked {new Intl.DateTimeFormat(currentUser?.preferredLanguage ?? 'en', { dateStyle: 'medium', timeZone: currentUser?.timeZone ?? undefined }).format(new Date(property.owner.verifiedAt))}</p>}
                {property.owner.professionalVerified && <p className="mt-1 text-xs font-semibold text-sky-800">Verified professional</p>}
                {property.owner.professionalVerifiedAt && <p className="mt-1 text-xs text-slate-500">Professional verification checked {new Intl.DateTimeFormat(currentUser?.preferredLanguage ?? 'en', { dateStyle: 'medium', timeZone: currentUser?.timeZone ?? undefined }).format(new Date(property.owner.professionalVerifiedAt))}</p>}
                <div className="mt-1 flex items-center gap-1 text-amber-500">
                  <Star size={14} fill="currentColor" />
                  <span className="text-sm font-medium text-slate-700">{property.owner.rating}</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <PropertyContactActions propertyId={property.id} ownerId={propertyRecord.ownerId} agentId={propertyRecord.agentId} buyers={buyers} currentUserId={currentUser?.id} />
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/report?propertyId=${encodeURIComponent(property.id)}&targetType=PROPERTY`} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Report listing</Link>
                <Link href={`/report?targetUserId=${encodeURIComponent(propertyRecord.ownerId)}&targetType=USER`} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Report owner</Link>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-semibold text-slate-900">Similar properties</h3>
            <div className="mt-5 space-y-4">
              {similar.map((item) => (
                <Link key={item.id} href={`/properties/${item.slug}`} className="flex gap-3 rounded-2xl border border-slate-200 p-3">
                  <Image src={item.image} alt={item.title} width={220} height={160} className="h-20 w-20 rounded-xl object-cover" />
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{item.location.area}</p>
                    <CurrencyPrice amount={item.price} currency={item.currency} preferredCurrency={currentUser?.preferredCurrency ?? 'USD'} className="mt-2 font-bold text-slate-900" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
