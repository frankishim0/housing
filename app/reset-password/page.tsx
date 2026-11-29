'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthCard } from '@/components/auth-card';

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12 text-slate-600">Loading password reset…</main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password: data.password }),
    });
    const result = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(typeof result.error === 'string' ? result.error : 'Unable to reset your password.');
      return;
    }
    router.push('/auth?reset=success');
  }

  return (
    <AuthCard title="Set a new password" description="Choose a new password with at least 8 characters.">
      <form className="mt-8 space-y-5" onSubmit={submit}>
        <label className="block text-sm font-medium text-slate-700">
          <span className="mb-2 block">New password</span>
          <input name="password" type="password" minLength={8} maxLength={128} required autoComplete="new-password" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" />
        </label>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
        <button disabled={pending || !token} type="submit" className="w-full rounded-full bg-ink px-5 py-3.5 font-semibold text-white transition hover:bg-[#12423a] disabled:opacity-60">
          {pending ? 'Updating…' : 'Update password'}
        </button>
      </form>
      <Link href="/auth" className="mt-6 block text-center text-sm font-medium text-brand hover:underline">Back to sign in</Link>
    </AuthCard>
  );
}
