import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Logo } from '@/components/brand-logo';
import { DashboardNav } from '@/components/dashboard-nav';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <div className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto max-w-7xl px-4 pt-4 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <Logo />
            <Link href="/search" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
              Browse homes <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <DashboardNav />
        </div>
      </div>
      {children}
    </div>
  );
}
