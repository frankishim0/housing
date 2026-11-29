'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/listings', label: 'Listings' },
  { href: '/dashboard/viewings', label: 'Viewings' },
  { href: '/dashboard/transactions', label: 'Payments' },
  { href: '/dashboard/payouts', label: 'Payouts' },
  { href: '/dashboard/valuations', label: 'Valuation' },
  { href: '/dashboard/favorites', label: 'Saved homes' },
  { href: '/dashboard/verification', label: 'Verification' },
  { href: '/dashboard/profile', label: 'Profile' },
];

export function DashboardNav() {
  const pathname = usePathname() ?? '';
  return (
    <nav aria-label="Dashboard" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-3 pt-1">
      {items.map((item) => {
        const active = item.href === '/dashboard' ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${active ? 'bg-ink text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
