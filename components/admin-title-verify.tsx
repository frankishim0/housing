'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminTitleVerify({ propertyId, verified }: { propertyId: string; verified: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    const response = await fetch(`/api/admin/properties/${propertyId}/title`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ verified: !verified }) });
    setBusy(false);
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setError(typeof body?.error === 'string' ? body.error : 'Could not update title verification.');
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
      <p className="font-semibold text-slate-900">Admin: title verification</p>
      <p className="mt-1 text-slate-600">Confirm the title document and survey plan before marking this land as title verified.</p>
      <button type="button" onClick={toggle} disabled={busy} className="mt-3 rounded-full bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-60">
        {busy ? 'Saving…' : verified ? 'Remove title verified badge' : 'Mark title verified'}
      </button>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    </div>
  );
}
