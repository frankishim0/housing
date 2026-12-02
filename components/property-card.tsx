import Image from 'next/image';
import Link from 'next/link';
import { Bath, BedDouble, FileCheck2, MapPin, ShieldCheck } from 'lucide-react';
import type { Property } from '@/lib/types';
import { convertMeasurement, formatMeasurement } from '@/lib/international';
import { FavoriteButton } from '@/components/favorite-button';
import { CurrencyPrice } from '@/components/currency-price';
import { isLandType, landTitleLabel, landUseLabel } from '@/lib/land';

export function PropertyCard({ property, preferredCurrency = 'USD', preferredMeasurement }: { property: Property; preferredCurrency?: string; preferredMeasurement?: Property['sizeUnit'] }) {
  const displayUnit = preferredMeasurement ?? property.sizeUnit;
  const isLand = isLandType(property.type);
  const sizeText = formatMeasurement(convertMeasurement(property.size, property.sizeUnit, displayUnit), displayUnit);
  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative">
        <Image src={property.image} alt={property.title} width={800} height={600} className="h-60 w-full object-cover" />
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-900">
            {property.tag}
          </span>
          {property.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
              <ShieldCheck size={12} /> Verified listing
            </span>
          )}
          {isLand && property.titleVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white"><FileCheck2 size={12} /> Title verified</span>
          )}
          {property.owner.verified && <span className="rounded-full bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white">Verified identity</span>}
          {property.owner.professionalVerified && <span className="rounded-full bg-indigo-700 px-2.5 py-1 text-xs font-semibold text-white">Verified professional</span>}
        </div>
        <FavoriteButton propertyId={property.id} initialFavorite={property.favorite} />
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">{property.title}</h3>
            <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
              <MapPin size={14} /> {[property.location.area, property.location.city, property.location.country].filter(Boolean).join(', ')}
            </p>
          </div>
          <div className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
            {property.listingType}
          </div>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <CurrencyPrice amount={property.price} currency={property.currency} preferredCurrency={preferredCurrency} className="text-2xl font-bold text-slate-900" />
            <p className="text-xs text-slate-500">{property.status}</p>
          </div>
          <Link href={`/properties/${property.slug}`} className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700">
            View details
          </Link>
        </div>

        {isLand ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 pt-4 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{sizeText}</span>
            {property.landUse && <span>{landUseLabel(property.landUse)}</span>}
            {property.landTitleType && <span>{landTitleLabel(property.landTitleType)}</span>}
            {property.leaseTermYears ? <span>{property.leaseTermYears}-year lease</span> : null}
          </div>
        ) : (
          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1"><BedDouble size={15} /> {property.bedrooms} beds</span>
            <span className="inline-flex items-center gap-1"><Bath size={15} /> {property.bathrooms} baths</span>
            <span>{sizeText}</span>
          </div>
        )}
      </div>
    </article>
  );
}
