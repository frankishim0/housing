import Link from 'next/link';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { presentProperty, PROPERTY_WITH_RELATIONS_INCLUDE } from '@/lib/property-presenter';
import { PropertyCard } from '@/components/property-card';
import { Logo } from '@/components/brand-logo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Land for sale and lease | Nova Domus', description: 'Buy, sell and lease land with clear title details, survey information and verified documents.' };

const checklist = [
  ['Check the title', 'Ask which document the seller holds, then have a lawyer search it at the land registry.'],
  ['Confirm the boundaries', 'A licensed surveyor should walk the plot and match it to the survey plan.'],
  ['Look at access', 'Road access, utilities and drainage change what the land is worth and what you can build.'],
  ['Pay safely', 'Pay through traceable channels and get a receipt and signed agreement before you hand over money.'],
];

export default async function LandPage() {
  const currentUser = await getSessionUser();
  const records = await prisma.property.findMany({ where: { status: 'PUBLISHED', type: 'Land' }, include: PROPERTY_WITH_RELATIONS_INCLUDE, orderBy: [{ titleVerified: 'desc' }, { createdAt: 'desc' }], take: 9 });
  const lands = records.map((record) => presentProperty(record));
  return (
    <main className="bg-paper">
      <section className="on-ink bg-ink text-white">
        <div className="mx-auto max-w-7xl px-4 py-5 lg:px-8"><Logo onDark /></div>
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 lg:px-8 lg:pb-24">
          <h1 className="font-display max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">Buy, sell and lease land with the paperwork in plain sight</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/75">Every plot shows its title document, land use, survey status and road access up front. Our team can verify the title and add a badge you can trust.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/search?type=Land&listingType=SALE" className="rounded-full bg-nova px-6 py-3 font-semibold text-ink">Land for sale</Link>
            <Link href="/search?type=Land&listingType=LEASE" className="rounded-full border border-white/40 px-6 py-3 font-semibold text-white">Land for lease</Link>
            <Link href="/listings/new?type=Land&listingType=SALE" className="rounded-full border border-white/40 px-6 py-3 font-semibold text-white">Sell or lease your land</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-semibold text-ink">Latest land listings</h2>
          <Link href="/search?type=Land" className="text-sm font-semibold text-brand">View all land</Link>
        </div>
        {lands.length ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {lands.map((property) => <PropertyCard key={property.id} property={property} preferredCurrency={currentUser?.preferredCurrency ?? 'USD'} preferredMeasurement={currentUser?.measurementUnit} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-lg font-semibold text-ink">No land listed yet</p>
            <p className="mt-2 text-slate-600">Be the first. List your plot with its title and survey details.</p>
            <Link href="/listings/new?type=Land&listingType=SALE" className="mt-5 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">List your land</Link>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 lg:px-8">
        <h2 className="font-display text-3xl font-semibold text-ink">Before you buy or lease land</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {checklist.map(([title, copy]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-semibold text-ink">{title}</h3><p className="mt-2 text-slate-600">{copy}</p></div>
          ))}
        </div>
        <p className="mt-6 max-w-3xl text-sm text-slate-500">The Title verified badge means our team reviewed the documents the seller uploaded. It is not legal advice or a guarantee of ownership.</p>
      </section>
    </main>
  );
}
