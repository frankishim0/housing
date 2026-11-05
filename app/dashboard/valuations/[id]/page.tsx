import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { formatCurrency } from '@/lib/format';
import { VALUATION_DISCLAIMER } from '@/lib/valuation';
import { getUserValuation, presentValuation } from '@/lib/valuation-service';

export const dynamic = 'force-dynamic';

export default async function ValuationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect('/auth');
  const { id } = await params;
  const row = await getUserValuation(user.id, id);
  if (!row) notFound();
  const valuation = presentValuation(row);
  const money = (value: number) => formatCurrency(value, valuation.currencyCode);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 lg:px-8">
      <Link href="/dashboard/valuations" className="text-sm font-semibold text-emerald-800 underline">← All valuations</Link>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">Estimate only</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{valuation.propertyType} value estimate</h1>
        <p className="mt-1 break-words text-sm text-slate-600">{valuation.address}</p>
      </div>
      <div role="note" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{VALUATION_DISCLAIMER}</div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Low estimate', valuation.low], ['Average estimate', valuation.average], ['High estimate', valuation.high]].map(([label, value]) => (
          <div key={label as string} className={`rounded-2xl border p-5 ${label === 'Average estimate' ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
            <p className="text-sm text-slate-600">{label}</p><p className="mt-1 text-xl font-bold text-slate-900">{money(value as number)}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-600">Confidence: <strong>{valuation.confidence}</strong> · based on {valuation.comparables.length} comparable listing(s) · condition: {valuation.condition.toLowerCase()}{valuation.amenities.length ? ` · amenities: ${valuation.amenities.join(', ')}` : ''}</p>
      <a href={`/api/valuations/${valuation.id}/pdf`} className="inline-block rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Download PDF report</a>
      <section>
        <h2 className="text-xl font-bold text-slate-900">Comparable properties</h2>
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
    </main>
  );
}
