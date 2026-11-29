'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator, X } from 'lucide-react';
import { ValuationForm, type ValuationPrefill } from '@/components/valuation-form';
import { ValuationResultView } from '@/components/valuation-result';
import { VALUATION_DISCLAIMER } from '@/lib/valuation';
import type { PresentedValuation } from '@/lib/valuation-service';

export function PropertyValueEstimator({
  prefill,
  currency,
  askingPrice,
  signedIn,
  userCurrency,
}: {
  prefill: ValuationPrefill;
  currency: string;
  askingPrice: { amount: number; currency: string };
  signedIn: boolean;
  userCurrency?: string;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<PresentedValuation | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700">
        <Calculator size={16} /> Estimate Property Value
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-labelledby="estimate-title" className="fixed inset-0 z-[1000] flex items-end justify-center bg-slate-900/60 sm:items-center sm:p-4" onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div className="max-h-[95dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-slate-50 p-4 text-left shadow-xl sm:rounded-3xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="estimate-title" className="text-xl font-bold text-slate-900">Estimate property value</h2>
                <p className="mt-1 text-xs text-slate-600">{VALUATION_DISCLAIMER}</p>
              </div>
              <button type="button" autoFocus onClick={() => setOpen(false)} aria-label="Close" className="rounded-full border border-slate-300 bg-white p-2"><X size={18} /></button>
            </div>
            {!signedIn ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">Please <Link href="/auth" className="font-semibold text-emerald-800 underline">sign in</Link> to estimate this property&apos;s value.</p>
            ) : result ? (
              <div className="space-y-4">
                <ValuationResultView valuation={result} askingPrice={askingPrice} />
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => setResult(null)} className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold">Adjust details</button>
                  <Link href={`/dashboard/valuations/${result.id}`} className="rounded-full border border-emerald-700 px-5 py-2 text-sm font-semibold text-emerald-800">Open in valuation history</Link>
                </div>
              </div>
            ) : (
              <>
                <p className="mb-3 text-sm text-slate-600">Details are pre-filled from the listing. Add the condition and amenities for a better estimate. If the seller hides the exact address, the pin is approximate.</p>
                <ValuationForm defaultCurrency={currency || userCurrency || 'USD'} prefill={prefill} onResult={setResult} />
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
