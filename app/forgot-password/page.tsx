'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { AuthCard } from '@/components/auth-card';

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    setError('');
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
    });
    const result = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(typeof result.error === 'string' ? result.error : 'Unable to send the reset email.');
      return;
    }
    setMessage(result.message);
  }

  return (
    <AuthCard title="Forgot your password?" description="Enter your account email and we’ll send you a secure reset link.">
      <form className="mt-8 space-y-5" onSubmit={submit}>
        <label className="block text-sm font-medium text-slate-700">
          <span className="mb-2 block">Email</span>
          <input name="email" type="email" required autoComplete="email" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" />
        </label>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">{message}</p>}
        <button disabled={pending} type="submit" className="w-full rounded-full bg-ink px-5 py-3.5 font-semibold text-white transition hover:bg-[#12423a] disabled:opacity-60">
          {pending ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
      <Link href="/auth" className="mt-6 block text-center text-sm font-medium text-brand hover:underline">Back to sign in</Link>
    </AuthCard>
  );
}
