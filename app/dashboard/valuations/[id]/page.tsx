import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ValuationResultView } from '@/components/valuation-result';
import { getSessionUser } from '@/lib/auth';
import { getUserValuation, presentValuation } from '@/lib/valuation-service';

export const dynamic = 'force-dynamic';

export default async function ValuationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect('/auth');
  const { id } = await params;
  const row = await getUserValuation(user.id, id);
  if (!row) notFound();
  const valuation = presentValuation(row);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 lg:px-8">
      <Link href="/dashboard/valuations" className="text-sm font-semibold text-emerald-800 underline">← All valuations</Link>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-600">Estimate only</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{valuation.propertyType} value estimate</h1>
        <p className="mt-1 break-words text-sm text-slate-600">{valuation.address}</p>
      </div>
      <ValuationResultView valuation={valuation} />
    </main>
  );
}
