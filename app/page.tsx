import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Building2, CalendarClock, CheckCircle2, Home, MapPin, MessageSquareText, Search, ShieldCheck, TrendingUp, Wallet } from 'lucide-react';
import { Logo } from '@/components/brand-logo';
import { CurrencyPrice } from '@/components/currency-price';
import { PropertyCard } from '@/components/property-card';
import { SearchForm } from '@/components/search-form';
import { prisma } from '@/lib/prisma';
import { presentProperty, PROPERTY_WITH_RELATIONS_INCLUDE } from '@/lib/property-presenter';
import { getSessionUser } from '@/lib/auth';
import { getMessages } from '@/lib/i18n';
import { toSlug } from '@/lib/location';
import { NearbyProperties } from '@/components/nearby-properties';

export const dynamic = 'force-dynamic';

const HERO_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80';
const MARKET_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80';

const quickTypes = ['Apartment', 'House', 'Villa', 'Duplex', 'Condo', 'Townhouse', 'Studio', 'Penthouse', 'Land', 'Office', 'Shop/Retail', 'Commercial property'];

const trustPoints = [
  { icon: Wallet, title: 'Prices in your currency', copy: 'Every listing converts to the currency you choose.' },
  { icon: ShieldCheck, title: 'Verified owners and agents', copy: 'Identity and professional checks show on each listing.' },
  { icon: CalendarClock, title: 'Viewings and calls', copy: 'Request a viewing, or talk to the owner by message or video call.' },
  { icon: CheckCircle2, title: 'Payments in one place', copy: 'Pay through Nova Domus and track every transaction.' },
];

const browseBy = [
  { icon: Home, title: 'Homes for sale', copy: 'Apartments, houses and villas', href: '/search?listingType=SALE' },
  { icon: Building2, title: 'Rentals', copy: 'Long-term homes to rent', href: '/search?listingType=RENT' },
  { icon: MapPin, title: 'Short stays', copy: 'Furnished, flexible rentals', href: '/search?listingType=SHORT_TERM_RENT' },
  { icon: TrendingUp, title: 'Land and commercial', copy: 'Plots, offices and retail', href: '/land' },
];

const steps = [
  { title: 'Search', copy: 'Filter by place, price, size, amenities and property type.' },
  { title: 'Connect', copy: 'Message the owner or agent, and request a viewing.' },
  { title: 'Close', copy: 'Pay, track the transaction and keep every receipt.' },
];

function Section({ title, href, linkLabel, children }: { title: string; href?: string; linkLabel?: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl font-bold tracking-tight text-ink">{title}</h2>
        {href && linkLabel && (
          <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            {linkLabel} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default async function HomePage() {
  const currentUser = await getSessionUser();
  const t = getMessages(currentUser?.preferredLanguage);
  const [databaseProperties, luxuryRecords, rentRecords, saleRecords, popularCountryRecords] = await Promise.all([prisma.property.findMany({
    where: { status: 'PUBLISHED' },
    include: PROPERTY_WITH_RELATIONS_INCLUDE,
    orderBy: { createdAt: 'desc' },
    take: 18,
  }),
  prisma.property.findMany({ where: { status: 'PUBLISHED', luxury: true }, include: PROPERTY_WITH_RELATIONS_INCLUDE, orderBy: { createdAt: 'desc' }, take: 3 }),
  prisma.property.findMany({ where: { status: 'PUBLISHED', listingType: { in: ['RENT', 'SHORT_TERM_RENT', 'LONG_TERM_RENT'] } }, include: PROPERTY_WITH_RELATIONS_INCLUDE, orderBy: { createdAt: 'desc' }, take: 3 }),
  prisma.property.findMany({ where: { status: 'PUBLISHED', listingType: 'SALE' }, include: PROPERTY_WITH_RELATIONS_INCLUDE, orderBy: { createdAt: 'desc' }, take: 3 }),
  prisma.location.findMany({
    where: { properties: { some: { status: 'PUBLISHED' } } },
    select: { country: true, countryCode: true, _count: { select: { properties: true } } },
    orderBy: { properties: { _count: 'desc' } },
    distinct: ['countryCode'],
    take: 6,
  })]);
  const promotionHistory = await prisma.featuredListing.findMany({
    where: { propertyId: { in: databaseProperties.map((property) => property.id) }, status: 'PAID' },
    select: { propertyId: true, startsAt: true, expiresAt: true },
  });
  const promotionsByProperty = new Map<string, typeof promotionHistory>();
  for (const promotion of promotionHistory) {
    const promotions = promotionsByProperty.get(promotion.propertyId) ?? [];
    promotions.push(promotion);
    promotionsByProperty.set(promotion.propertyId, promotions);
  }
  const now = new Date();
  const presented = databaseProperties.map((property) => {
    const promotionRecords = promotionsByProperty.get(property.id);
    const featured = promotionRecords
      ? promotionRecords.some((promotion) => promotion.startsAt !== null && promotion.startsAt <= now && (!promotion.expiresAt || promotion.expiresAt > now))
      : property.featured;
    return { ...presentProperty(property), featured };
  });
  const featured = presented.filter((property) => property.featured);
  const recent = presented.slice(0, 3);
  const luxuryProperties = luxuryRecords.map((property) => presentProperty(property));
  const rentals = rentRecords.map((property) => presentProperty(property));
  const propertiesForSale = saleRecords.map((property) => presentProperty(property));
  const photoByCity = new Map<string, string>(presented.map((property): [string, string] => [property.location.city, property.image]));
  const heroProperty = presented[0];
  const preferredCurrency = currentUser?.preferredCurrency ?? 'USD';
  const preferredMeasurement = currentUser?.measurementUnit;
  const popularLocations = (await prisma.location.findMany({
    where: { properties: { some: { status: 'PUBLISHED' } } },
    include: { _count: { select: { properties: true } } },
    orderBy: { properties: { _count: 'desc' } },
    take: 4,
  })).map((location) => ({
    name: location.area,
    state: location.city,
    country: location.country,
    countryCode: location.countryCode,
    region: location.state,
    listings: location._count.properties,
    image: photoByCity.get(location.city) ?? MARKET_FALLBACK_IMAGE,
  }));

  const cards = (list: typeof presented) => (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {list.map((property) => (
        <PropertyCard key={property.id} property={property} preferredCurrency={preferredCurrency} preferredMeasurement={preferredMeasurement} />
      ))}
    </div>
  );
  const fieldClass = 'w-full rounded-xl border border-transparent bg-slate-100 px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-brand focus:bg-white';

  return (
    <main className="bg-paper text-slate-900">
      <div className="on-ink relative isolate overflow-hidden bg-ink text-paper">
        <header>
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-5 lg:px-8">
            <Logo onDark />
            <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium text-white/75 md:flex">
              <Link href="/search" className="transition hover:text-white">Buy</Link>
              <Link href="/search?listingType=RENT" className="transition hover:text-white">Rent</Link>
              <Link href="/land" className="transition hover:text-white">Land</Link>
              <Link href="/messages" className="transition hover:text-white">Messages</Link>
              <Link href="/dashboard" className="transition hover:text-white">Dashboard</Link>
              <Link href="/listings/new" className="transition hover:text-white">List property</Link>
            </nav>
            <div className="flex items-center gap-2.5">
              <Link href="/messages" className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 sm:flex md:hidden" aria-label="Messages"><MessageSquareText size={19} /></Link>
              <Link href="/auth" className="whitespace-nowrap rounded-full border border-white/25 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-white/10 sm:px-4">Log in</Link>
              <Link href="/auth" className="whitespace-nowrap rounded-full bg-nova px-3.5 py-2 text-sm font-semibold text-ink transition hover:brightness-95 sm:px-4">Join now</Link>
            </div>
          </div>
        </header>

        <section className="mx-auto grid max-w-7xl gap-14 px-4 pb-20 pt-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:pb-28 lg:pt-14">
          <div>
            <h1 className="font-display max-w-2xl text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">{t.heroTitle}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">{t.heroDescription}</p>

            <form action="/search" method="get" className="mt-9 max-w-2xl rounded-2xl bg-white p-2.5 text-slate-900 shadow-2xl shadow-black/30">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
                <label className="sm:col-span-2 lg:col-span-1">
                  <span className="sr-only">Country, city or neighborhood</span>
                  <input name="location" placeholder="City, country or neighborhood" autoComplete="off" className={fieldClass} />
                </label>
                <label>
                  <span className="sr-only">Buy or rent</span>
                  <select name="listingType" defaultValue="" className={fieldClass}>
                    <option value="">Buy or rent</option>
                    <option value="SALE">Buy</option>
                    <option value="RENT">Rent</option>
                    <option value="SHORT_TERM_RENT">Short stay</option>
                    <option value="LEASE">Lease</option>
                  </select>
                </label>
                <label>
                  <span className="sr-only">Property type</span>
                  <select name="type" defaultValue="" className={fieldClass}>
                    <option value="">Any type</option>
                    {quickTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
              </div>
              <button type="submit" className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 font-semibold text-white transition hover:bg-[#12423a]">
                <Search size={18} aria-hidden="true" /> Search homes
              </button>
            </form>
            <p className="mt-4 max-w-2xl text-sm text-white/60">Prices follow the currency selected at the top of the page. Want more filters? <a href="#advanced-search" className="font-medium text-white underline underline-offset-4">Use advanced search</a>.</p>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div aria-hidden="true" className="absolute -right-4 top-5 h-full w-full rounded-t-full border border-nova/60" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-3xl bg-[#14403a]">
              <Image src={heroProperty?.image ?? HERO_FALLBACK_IMAGE} alt={heroProperty ? heroProperty.title : 'A home listed on Nova Domus'} fill priority sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
            </div>
            {heroProperty && (
              <Link href={`/properties/${heroProperty.slug}`} className="absolute -bottom-6 left-4 right-4 flex items-center justify-between gap-4 rounded-2xl bg-white p-4 text-slate-900 shadow-xl shadow-black/25 transition hover:-translate-y-0.5 sm:-left-8 sm:right-12">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{heroProperty.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-slate-500"><MapPin size={14} aria-hidden="true" />{[heroProperty.location.city, heroProperty.location.country].filter(Boolean).join(', ')}</p>
                  <CurrencyPrice amount={heroProperty.price} currency={heroProperty.currency} preferredCurrency={preferredCurrency} className="mt-1.5 block text-lg font-bold text-ink" />
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-nova text-ink"><ArrowRight size={18} aria-hidden="true" /></span>
              </Link>
            )}
          </div>
        </section>
      </div>

      <section aria-label="Why Nova Domus" className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-y-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          {trustPoints.map(({ icon: Icon, title, copy }) => (
            <div key={title} className="flex gap-4 lg:px-6 lg:first:pl-0 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:border-slate-200">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-nova"><Icon size={19} aria-hidden="true" /></span>
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Section title="Browse by what you need">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {browseBy.map(({ icon: Icon, title, copy, href }) => (
            <Link key={title} href={href} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand hover:shadow-md">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-brand"><Icon size={21} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{title}</span>
                <span className="block text-sm text-slate-500">{copy}</span>
              </span>
              <ArrowRight size={17} aria-hidden="true" className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand" />
            </Link>
          ))}
        </div>
      </Section>

      <NearbyProperties preferredCurrency={preferredCurrency} />

      {featured.length > 0 && <Section title="Featured properties" href="/search" linkLabel="View all">{cards(featured)}</Section>}
      {recent.length > 0 && <Section title={t.recentlyAdded} href="/search" linkLabel="Browse the market">{cards(recent)}</Section>}
      {luxuryProperties.length > 0 && <Section title={t.luxuryProperties} href="/search?sort=price_desc" linkLabel="Explore luxury">{cards(luxuryProperties)}</Section>}
      {rentals.length > 0 && <Section title={t.forRent} href="/search?listingType=RENT" linkLabel="Browse rentals">{cards(rentals)}</Section>}
      {propertiesForSale.length > 0 && <Section title={t.forSale} href="/search?listingType=SALE" linkLabel="Browse homes for sale">{cards(propertiesForSale)}</Section>}

      {popularLocations.length > 0 && (
        <Section title="Active markets">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {popularLocations.map((place) => (
              <Link key={`${place.countryCode}-${place.name}`} href={`/properties/${toSlug(place.country)}/${toSlug(place.region)}/${toSlug(place.state)}`} className="group relative block aspect-[4/5] overflow-hidden rounded-t-full rounded-b-2xl bg-ink">
                <Image src={place.image} alt="" fill sizes="(min-width: 1280px) 22vw, (min-width: 768px) 45vw, 90vw" className="object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 via-ink/60 to-transparent p-5 pt-16 text-white">
                  <p className="font-display text-xl font-semibold">{place.state}</p>
                  <p className="text-sm text-white/80">{place.country}</p>
                  <p className="mt-2 inline-block rounded-full bg-nova px-2.5 py-1 text-xs font-semibold text-ink">{place.listings} {place.listings === 1 ? 'home' : 'homes'}</p>
                </div>
              </Link>
            ))}
          </div>
          {popularCountryRecords.length > 0 && (
            <div className="mt-8">
              <h3 className="mb-3 font-display text-lg font-semibold text-ink">{t.popularCountries}</h3>
              <div className="flex flex-wrap gap-2.5">
                {popularCountryRecords.map((country) => (
                  <Link key={country.countryCode ?? country.country} href={country.countryCode ? `/search?countryCode=${country.countryCode}` : `/search?location=${encodeURIComponent(country.country)}`} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-brand hover:text-brand">
                    {country.country}<span className="ml-2 font-normal text-slate-500">{country._count.properties}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Section>
      )}

      <section id="advanced-search" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-10 lg:px-8">
        <details className="group rounded-2xl border border-slate-200 bg-white p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
            <span className="font-display text-2xl font-bold tracking-tight text-ink">Advanced search</span>
            <span className="text-sm font-semibold text-brand group-open:hidden">Show all filters</span>
            <span className="hidden text-sm font-semibold text-brand group-open:inline">Hide filters</span>
          </summary>
          <div className="mt-5"><SearchForm /></div>
        </details>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
        <div className="relative overflow-hidden rounded-[32px] bg-ink p-8 text-white sm:p-12">
          <div aria-hidden="true" className="absolute -right-10 -top-10 h-72 w-60 rounded-t-full border border-nova/40" />
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Have a property to list?</h2>
              <p className="mt-3 max-w-lg text-white/75">Reach buyers, tenants and investors in other countries. Manage enquiries, viewings and payments from one dashboard.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/listings/new" className="rounded-full bg-nova px-5 py-3 font-semibold text-ink transition hover:brightness-95">Create a listing</Link>
                <Link href="/dashboard" className="rounded-full border border-white/25 px-5 py-3 font-semibold text-white transition hover:bg-white/10">Open your dashboard</Link>
              </div>
            </div>
            <ul className="grid gap-3">
              {['Listings are reviewed before they go live', 'Enquiries and viewings land in one inbox', 'Verification badges build trust with buyers'].map((item) => (
                <li key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-white/90">
                  <CheckCircle2 className="shrink-0 text-nova" size={18} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Section title="How it works">
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-6">
              <span className="font-display flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-nova">{index + 1}</span>
              <h3 className="mt-4 font-display text-xl font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-slate-600">{step.copy}</p>
            </li>
          ))}
        </ol>
      </Section>

      <footer className="on-ink mt-10 bg-ink text-white/75">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <Logo onDark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">Discover homes, connect with local professionals and explore new markets, in your own currency.</p>
          </div>
          <div>
            <p className="font-display font-semibold text-white">Find a home</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/search?listingType=SALE" className="hover:text-white">Buy</Link></li>
              <li><Link href="/search?listingType=RENT" className="hover:text-white">Rent</Link></li>
              <li><Link href="/land" className="hover:text-white">Land</Link></li>
              <li><Link href="/search?type=Commercial%20property" className="hover:text-white">Commercial</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display font-semibold text-white">Your account</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/listings/new" className="hover:text-white">List a property</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
              <li><Link href="/messages" className="hover:text-white">Messages</Link></li>
              <li><Link href="/report" className="hover:text-white">Report a problem</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display font-semibold text-white">Countries</p>
            <ul className="mt-3 space-y-2 text-sm">
              {popularCountryRecords.slice(0, 4).map((country) => (
                <li key={country.countryCode ?? country.country}>
                  <Link href={country.countryCode ? `/search?countryCode=${country.countryCode}` : `/search?location=${encodeURIComponent(country.country)}`} className="hover:text-white">{country.country}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/50 lg:px-8">© {new Date().getFullYear()} Nova Domus. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
