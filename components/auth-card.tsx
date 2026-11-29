import type { ReactNode } from 'react';
import { Logo } from '@/components/brand-logo';

/** Centered card on the paper background, used by the account-recovery pages. */
export function AuthCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8"><Logo /></div>
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-ink/5 sm:p-10">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="mt-3 text-slate-600">{description}</p>
        {children}
      </div>
    </main>
  );
}
