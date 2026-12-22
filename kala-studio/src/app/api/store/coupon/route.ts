import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import {
  checkRateLimit,
  getClientIp,
  sanitizeText,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`coupon_check:${ip}`, 20, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many code attempts. Please try again in a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const { code, subtotal } = (await request.json()) as {
      code: string;
      subtotal: number;
    };
    const clean = sanitizeText(code, 32).toUpperCase();
    const numericSubtotal = Math.max(0, Number(subtotal) || 0);

    if (!clean) {
      return NextResponse.json({ error: 'Enter a code to apply.' }, { status: 400 });
    }
    const db = await getDb();
    const coupon = db.coupons.find((c) => c.active && c.code.toUpperCase() === clean);
    if (!coupon) {
      return NextResponse.json(
        { error: 'That code is not valid or has expired.' },
        { status: 404 }
      );
    }
    if (numericSubtotal < coupon.minOrderAmount) {
      return NextResponse.json(
        {
          error: `Minimum order value for ${coupon.code} is ₹${coupon.minOrderAmount.toLocaleString(
            'en-IN'
          )}.`,
        },
        { status: 400 }
      );
    }
    const discountAmount =
      coupon.type === 'percentage'
        ? Math.round((numericSubtotal * Math.min(100, Math.max(0, coupon.value))) / 100)
        : Math.min(numericSubtotal, Math.max(0, coupon.value));

    return NextResponse.json({
      ok: true,
      code: coupon.code,
      description: coupon.description,
      discountAmount,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to check promo code.' }, { status: 400 });
  }
}
