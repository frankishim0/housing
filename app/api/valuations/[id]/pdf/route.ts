import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getUserValuation, presentValuation } from '@/lib/valuation-service';
import { buildValuationReport } from '@/lib/valuation-pdf';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const { id } = await params;
  const row = await getUserValuation(user.id, id);
  if (!row) return NextResponse.json({ error: 'Valuation not found.' }, { status: 404 });
  return new NextResponse(new Uint8Array(buildValuationReport(presentValuation(row))), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="valuation-estimate-${row.id}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
