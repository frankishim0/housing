import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { PropertyValuation } from '@prisma/client';
import { ValuationForm } from '@/components/valuation-form';
import { getSessionUser } from '@/lib/auth';
import { formatCurrency } from '@/lib/format';
import { prisma } from '@/lib/prisma';
import { VALUATION_DISCLAIMER } from '@/lib/valuation';

export const dynamic = 'force-dynamic';

export default async function ValuationsPage() {
  const user = await getSessionUser();
  if (!user) redirect('/auth');
  const history = await prisma.propertyValuation.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 });

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-10 lg:px-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">Valuation</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Estimate property value</h1>
        <p className="mt-2 text-sm text-slate-600">{VALUATION_DISCLAIMER}</p>
      </div>
      <ValuationForm defaultCurrency={user.preferredCurrency} />
      <section>
        <h2 className="text-xl font-bold text-slate-900">Your valuation history</h2>
        {history.length ? (
          <ul className="mt-4 divide-y rounded-2xl border border-slate-200 bg-white">
            {history.map((item: PropertyValuation) => (
              <li key={item.id}>
                <Link href={`/dashboard/valuations/${item.id}`} className="flex flex-col gap-1 px-4 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{item.propertyType} · {item.address}</span><span className="text-xs text-slate-500">{item.createdAt.toISOString().slice(0, 10)}</span></span>
                  <span className="text-sm font-semibold text-emerald-800">{formatCurrency(Number(item.averageValue), item.currencyCode)} <span className="font-normal text-slate-500">(est.)</span></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">No valuations yet.</p>}
      </section>
    </main>
  );
}
