import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const beforeId = searchParams.get('before');
    const afterId = searchParams.get('after');

    if (!beforeId || !afterId) {
      return NextResponse.json({ error: 'Both "before" and "after" audit IDs are required.' }, { status: 400 });
    }

    const [beforeAudit, afterAudit] = await Promise.all([
      prisma.audit.findFirst({
        where: { id: beforeId, userId: user.id },
        include: { issues: { orderBy: [{ severity: 'asc' }, { category: 'asc' }] } }
      }),
      prisma.audit.findFirst({
        where: { id: afterId, userId: user.id },
        include: { issues: { orderBy: [{ severity: 'asc' }, { category: 'asc' }] } }
      }),
    ]);

    if (!beforeAudit) return NextResponse.json({ error: 'Before audit not found.' }, { status: 404 });
    if (!afterAudit) return NextResponse.json({ error: 'After audit not found.' }, { status: 404 });

    return NextResponse.json({ before: beforeAudit, after: afterAudit });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
