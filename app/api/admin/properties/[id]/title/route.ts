import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { isLandType } from '@/lib/land';
import { notifyUsersSafely } from '@/lib/notifications';

const bodySchema = z.object({ verified: z.boolean() }).strict();

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole([UserRole.ADMIN]);
  } catch (error) {
    const unauthenticated = error instanceof Error && error.message === 'UNAUTHENTICATED';
    return NextResponse.json({ error: unauthenticated ? 'Authentication required.' : 'Admin role required.' }, { status: unauthenticated ? 401 : 403 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Send { "verified": true | false }.' }, { status: 400 });

  const property = await prisma.property.findUnique({ where: { id: (await params).id }, select: { id: true, title: true, type: true, ownerId: true, landTitleType: true } });
  if (!property) return NextResponse.json({ error: 'Property not found.' }, { status: 404 });
  if (!isLandType(property.type)) return NextResponse.json({ error: 'Only land listings have title verification.' }, { status: 400 });
  if (parsed.data.verified && !property.landTitleType) return NextResponse.json({ error: 'Set a title document type before verifying.' }, { status: 400 });

  const updated = await prisma.property.update({
    where: { id: property.id },
    data: { titleVerified: parsed.data.verified, titleVerifiedAt: parsed.data.verified ? new Date() : null },
    select: { titleVerified: true, titleVerifiedAt: true },
  });
  await notifyUsersSafely({
    userIds: [property.ownerId],
    type: 'PROPERTY',
    message: parsed.data.verified ? `Title documents verified for "${property.title}".` : `Title verification removed from "${property.title}".`,
    eventName: 'notification',
    eventData: { propertyId: property.id },
  });
  return NextResponse.json({ titleVerified: updated.titleVerified, titleVerifiedAt: updated.titleVerifiedAt });
}
