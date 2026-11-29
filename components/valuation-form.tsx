'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CurrencySelect } from '@/components/currency-select';
import { PropertyLocationPicker } from '@/components/property-location-picker';
import { VALUATION_AMENITIES, VALUATION_CONDITIONS, VALUATION_PROPERTY_TYPES } from '@/lib/valuation';
import type { PresentedValuation } from '@/lib/valuation-service';

const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm';

export type ValuationPrefill = {
  address: string;
  latitude: number | null;
  longitude: number | null;
  propertyType: string;
  landSize?: number;
  buildingSize?: number;
  areaUnit: string;
  amenities: string[];
  excludePropertyId?: string;
};

export function ValuationForm({ defaultCurrency, prefill, onResult }: { defaultCurrency: string; prefill?: ValuationPrefill; onResult?: (valuation: PresentedValuation) => void }) {
  const router = useRouter();
  const hasPrefilledPin = prefill?.latitude != null && prefill?.longitude != null;
  const [place, setPlace] = useState<{ label: string; latitude: number; longitude: number } | null>(
    hasPrefilledPin ? { label: prefill!.address, latitude: prefill!.latitude!, longitude: prefill!.longitude! } : null,
  );
  const [propertyType, setPropertyType] = useState<string>(prefill && (VALUATION_PROPERTY_TYPES as readonly string[]).includes(prefill.propertyType) ? prefill.propertyType : 'House');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!place) { setError('Search for the property and pin its location on the map.'); return; }
    const form = new FormData(event.currentTarget);
    const number = (name: string) => { const value = String(form.get(name) ?? '').trim(); return value ? Number(value) : undefined; };
    setLoading(true);
    try {
      const response = await fetch('/api/valuations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyType,
          condition: form.get('condition'),
          address: place.label,
          latitude: place.latitude,
          longitude: place.longitude,
          areaUnit: form.get('areaUnit'),
          landSize: number('landSize'),
          buildingSize: propertyType === 'Land' ? undefined : number('buildingSize'),
          amenities: propertyType === 'Land' ? [] : form.getAll('amenities'),
          currencyCode: currency,
          excludePropertyId: prefill?.excludePropertyId,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Unable to estimate value.');
      if (onResult) { onResult(result.data as PresentedValuation); setLoading(false); return; }
      router.push(`/dashboard/valuations/${result.data.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to estimate value.');
      setLoading(false);
    }
  }

  const isLand = propertyType === 'Land';
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
      <PropertyLocationPicker initialCoordinates={hasPrefilledPin ? { latitude: prefill!.latitude!, longitude: prefill!.longitude! } : undefined} onSelect={(result) => setPlace({ label: result.label, latitude: result.latitude, longitude: result.longitude })} />
      <label className="text-sm font-medium text-slate-700">Property type
        <select value={propertyType} onChange={(event) => setPropertyType(event.target.value)} className={`${input} mt-1`}>{VALUATION_PROPERTY_TYPES.map((type) => <option key={type}>{type}</option>)}</select>
      </label>
      <label className="text-sm font-medium text-slate-700">Condition
        <select name="condition" defaultValue="GOOD" className={`${input} mt-1`}>{VALUATION_CONDITIONS.map((item) => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}</select>
      </label>
      <label className="text-sm font-medium text-slate-700">Land size
        <input name="landSize" type="number" min="0" step="any" defaultValue={prefill?.landSize} required={isLand} className={`${input} mt-1`} />
      </label>
      {!isLand && <label className="text-sm font-medium text-slate-700">Building size
        <input name="buildingSize" type="number" min="0" step="any" defaultValue={prefill?.buildingSize} required className={`${input} mt-1`} />
      </label>}
      <label className="text-sm font-medium text-slate-700">Size unit
        <select name="areaUnit" defaultValue={prefill?.areaUnit ?? 'SQUARE_METERS'} className={`${input} mt-1`}>
          <option value="SQUARE_METERS">Square meters</option><option value="SQUARE_FEET">Square feet</option><option value="ACRES">Acres</option><option value="HECTARES">Hectares</option>
        </select>
      </label>
      <div className="text-sm font-medium text-slate-700">Currency
        <CurrencySelect name="currencyCode" value={currency} onChange={setCurrency} className={`${input} mt-1`} />
        <span className="mt-1 block text-xs font-normal text-slate-500">Estimates use listings priced in this currency.</span>
      </div>
      {!isLand && <fieldset className="md:col-span-2">
        <legend className="text-sm font-medium text-slate-700">Amenities</legend>
        <div className="mt-2 flex flex-wrap gap-2">{VALUATION_AMENITIES.map((item) => (
          <label key={item} className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm"><input type="checkbox" name="amenities" value={item} defaultChecked={prefill?.amenities.includes(item)} />{item}</label>
        ))}</div>
      </fieldset>}
      {error && <p role="alert" className="text-sm text-red-700 md:col-span-2">{error}</p>}
      <div className="md:col-span-2">
        <button disabled={loading} className="w-full rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white disabled:opacity-60 sm:w-auto">{loading ? 'Estimating…' : 'Estimate value'}</button>
        <p className="mt-2 text-xs text-slate-500">Results are automated estimates, not formal professional valuations.</p>
      </div>
    </form>
  );
}
