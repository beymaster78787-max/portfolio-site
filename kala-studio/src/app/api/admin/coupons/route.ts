import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteCoupon, upsertCoupon } from '@/lib/db';
import { sanitizeText, verifySameOrigin } from '@/lib/security';
import { Coupon } from '@/lib/types';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await request.json()) as Coupon;
  if (!body.id) body.id = `cpn-${Date.now()}`;
  body.code = sanitizeText(body.code, 32).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!body.code) {
    return NextResponse.json({ error: 'Valid promo code is required.' }, { status: 400 });
  }
  body.value = Math.max(0, Number(body.value) || 0);
  if (body.type === 'percentage' && body.value > 100) {
    body.value = 100;
  }
  body.minOrderAmount = Math.max(0, Number(body.minOrderAmount) || 0);
  body.description = sanitizeText(body.description, 240);

  const saved = await upsertCoupon(body);
  return NextResponse.json({ ok: true, coupon: saved });
}

export async function DELETE(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await deleteCoupon(id);
  return NextResponse.json({ ok: true });
}
