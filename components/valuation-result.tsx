import Link from 'next/link';
import { formatCurrency } from '@/lib/format';
import { VALUATION_DISCLAIMER } from '@/lib/valuation';
import type { PresentedValuation } from '@/lib/valuation-service';

export function ValuationResultView({ valuation, askingPrice }: { valuation: PresentedValuation; askingPrice?: { amount: number; currency: string } }) {
  const money = (value: number) => formatCurrency(value, valuation.currencyCode);
  const sameCurrency = askingPrice?.currency === valuation.currencyCode;
  const difference = askingPrice && sameCurrency && valuation.average > 0 ? ((askingPrice.amount - valuation.average) / valuation.average) * 100 : null;

  return (
    <div className="space-y-5">
      <div role="note" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{VALUATION_DISCLAIMER}</div>
      {askingPrice && (
        <div className="rounded-2xl border border-slate-300 bg-slate-100 p-4">
          <p className="text-sm text-slate-600">Seller&apos;s asking price (set by the seller, not a valuation)</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{formatCurrency(askingPrice.amount, askingPrice.currency)}</p>
          {difference !== null && (
            <p className="mt-1 text-sm text-slate-700">
              {Math.abs(difference) < 1 ? 'About the same as' : `${Math.abs(Math.round(difference))}% ${difference > 0 ? 'above' : 'below'}`} the estimated average market value.
            </p>
          )}
        </div>
      )}
      <div>
        <p className="mb-2 text-sm font-semibold text-emerald-800">Estimated market value</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {([['Low estimate', valuation.low], ['Average estimate', valuation.average], ['High estimate', valuation.high]] as const).map(([label, value]) => (
            <div key={label} className={`rounded-2xl border p-4 ${label === 'Average estimate' ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
              <p className="text-sm text-slate-600">{label}</p><p className="mt-1 break-words text-lg font-bold text-slate-900">{money(value)}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="text-sm text-slate-600">Confidence: <strong>{valuation.confidence}</strong> · based on {valuation.comparables.length} comparable listing(s) · condition: {valuation.condition.toLowerCase()}{valuation.amenities.length ? ` · amenities: ${valuation.amenities.join(', ')}` : ''}</p>
      <a href={`/api/valuations/${valuation.id}/pdf`} className="inline-block rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Download PDF report</a>
      <section>
        <h2 className="text-lg font-bold text-slate-900">Comparable properties</h2>
        {valuation.comparables.length ? (
          <ul className="mt-3 divide-y rounded-2xl border border-slate-200 bg-white">
            {valuation.comparables.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0"><Link href={`/properties/${item.slug}`} className="block truncate font-medium text-slate-900 underline">{item.title}</Link><span className="text-xs text-slate-500">{item.type} · {item.area}, {item.city} · {item.distanceKm} km away · {Math.round(item.areaSqm).toLocaleString()} m²</span></span>
                <span className="text-sm font-semibold text-slate-800">{money(item.price)} <span className="font-normal text-slate-500">({money(item.pricePerSqm)}/m²)</span></span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-slate-600">No comparable listings were available.</p>}
        <p className="mt-2 text-xs text-slate-500">Comparables are asking prices of published sale listings, not completed sales.</p>
      </section>
    </div>
  );
}
