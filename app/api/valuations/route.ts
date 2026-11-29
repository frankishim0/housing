import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { enforceRateLimits, getClientIp, readJsonBody } from '@/lib/http';
import { valuationInputSchema } from '@/lib/valuation';
import { createValuation, presentValuation } from '@/lib/valuation-service';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const rows = await prisma.propertyValuation.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 50 });
  return NextResponse.json({ data: rows.map(presentValuation) });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  const limited = enforceRateLimits([
    { key: `valuation:user:${user.id}`, limit: 20, windowMs: 60 * 60_000 },
    { key: `valuation:ip:${getClientIp(request)}`, limit: 60, windowMs: 60 * 60_000 },
  ]);
  if (limited) return limited;

  const parsed = valuationInputSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid valuation details.' }, { status: 400 });
  const valuation = await createValuation(user.id, parsed.data);
  if (!valuation) {
    return NextResponse.json({ error: `Not enough market data near this location in ${parsed.data.currencyCode} to estimate a value. Try another currency or location.` }, { status: 422 });
  }
  return NextResponse.json({ data: presentValuation(valuation) }, { status: 201 });
}
