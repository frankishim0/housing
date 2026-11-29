'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SearchableCountrySelect } from '@/components/searchable-country-select';
import { withCallingCode } from '@/lib/phone-country';
import { CurrencySelect } from '@/components/currency-select';
import { getCountryCurrency } from '@/lib/international';
import { useSetCurrencyPreference } from '@/components/currency-preference';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/brand-logo';

export default function AuthPage() {
  const router = useRouter();
  const setDisplayCurrency = useSetCurrencyPreference();
  const [register, setRegister] = useState(false);
  const [countryCode, setCountryCode] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState('USD');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(register ? '/api/auth/register' : '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(typeof result.error === 'string' ? result.error : 'Unable to authenticate.');
      return;
    }
    if (result.user.preferredCurrency) setDisplayCurrency?.(result.user.preferredCurrency);
    router.push(['OWNER', 'LANDLORD', 'AGENT', 'PROPERTY_MANAGER', 'DEVELOPER'].includes(result.user.role) ? '/dashboard' : '/search');
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-paper lg:grid lg:grid-cols-[1fr_1.1fr]">
      <aside className="on-ink relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Logo onDark />
        <div className="relative z-10 max-w-md">
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight">Your next home, in any country.</h1>
          <ul className="mt-8 space-y-4 text-white/80">
            {['Prices shown in your own currency', 'Verified owners and agents', 'Viewings, calls and payments in one place'].map((item) => (
              <li key={item} className="flex items-center gap-3"><CheckCircle2 className="shrink-0 text-nova" size={20} aria-hidden="true" />{item}</li>
            ))}
          </ul>
        </div>
        <div aria-hidden="true" className="absolute -bottom-24 -right-16 h-[26rem] w-72 rounded-t-full border border-nova/40" />
        <div aria-hidden="true" className="absolute -bottom-24 right-2 h-[22rem] w-60 rounded-t-full border border-nova/20" />
      </aside>

      <div className="flex items-center justify-center px-4 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <div className="mb-8">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink">{register ? 'Create your account' : 'Sign in to your account'}</h2>
            <p className="mt-2 text-slate-600">{register ? 'Join to save homes, book viewings and list property.' : 'Welcome back. Pick up where you left off.'}</p>
          </div>

          <form className="space-y-5" onSubmit={submit}>
            {register && (
              <>
                <label className="block text-sm font-medium text-slate-700">
                  <span className="mb-2 block">Name</span>
                  <input name="name" required className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  <span className="mb-2 block">Account type</span>
                  <select name="role" defaultValue="USER" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20">
                    <option value="USER">Buyer</option>
                    <option value="TENANT">Tenant</option>
                    <option value="OWNER">Property owner</option>
                    <option value="LANDLORD">Landlord</option>
                    <option value="AGENT">Real estate agent</option>
                    <option value="PROPERTY_MANAGER">Property manager</option>
                    <option value="DEVELOPER">Developer</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-slate-700">                <span className="mb-2 block">Country</span><SearchableCountrySelect value={countryCode} onChange={(value) => {
                                  setPhone((current) => withCallingCode(current, countryCode, value));
                                  setCountryCode(value);
                                  setPreferredCurrency(value ? getCountryCurrency(value) : 'USD');
                                }} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700"><span className="mb-2 block">Region</span><input name="region" autoComplete="address-level1" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>
                  <label className="block text-sm font-medium text-slate-700"><span className="mb-2 block">City</span><input name="city" autoComplete="address-level2" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>
                </div>
                <label className="block text-sm font-medium text-slate-700"><span className="mb-2 block">Preferred display currency</span><CurrencySelect value={preferredCurrency} onChange={setPreferredCurrency} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>
              </>
            )}
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">Email</span>
              <input name="email" type="email" required autoComplete="email" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" />
            </label>
            {register && <label className="block text-sm font-medium text-slate-700"><span className="mb-2 block">Phone with country code</span><input name="phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+1 555 010 1234" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>}
            <label className="block text-sm font-medium text-slate-700">
              <span className="mb-2 block">Password</span>
              <input name="password" type="password" minLength={8} required className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20" />
            </label>
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
            <button disabled={pending} type="submit" className="w-full rounded-full bg-ink px-5 py-3.5 font-semibold text-white transition hover:bg-[#12423a] disabled:opacity-60">
              {pending ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <button onClick={() => setRegister(!register)} className="mt-6 w-full text-center text-sm font-medium text-brand hover:underline">
            {register ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </button>
          {!register && (
            <a href="/forgot-password" className="mt-3 block text-center text-sm text-slate-500 hover:text-brand">
              Forgot your password?
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
