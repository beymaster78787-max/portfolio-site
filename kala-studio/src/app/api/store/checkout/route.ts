import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createOrder, CreateOrderInput } from '@/lib/db';
import {
  checkRateLimit,
  getClientIp,
  validateEmail,
  validatePhone,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`checkout:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many checkout submissions. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as CreateOrderInput;
    if (
      !body.address?.fullName?.trim() ||
      !body.address?.phone?.trim() ||
      !body.address?.email?.trim() ||
      !body.address?.pincode?.trim() ||
      !body.address?.line1?.trim() ||
      !body.address?.city?.trim() ||
      !body.address?.state?.trim()
    ) {
      return NextResponse.json(
        { error: 'Please complete all required delivery address fields.' },
        { status: 400 }
      );
    }

    if (!validateEmail(body.address.email.trim())) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!validatePhone(body.address.phone.trim())) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(body.address.pincode.trim()) || body.address.pincode.trim().startsWith('0')) {
      return NextResponse.json(
        { error: 'Please enter a valid 6-digit Indian pincode.' },
        { status: 400 }
      );
    }

    if (!['UPI', 'Card', 'Netbanking / Other', 'COD'].includes(body.paymentMode)) {
      return NextResponse.json(
        { error: 'Invalid payment method selected.' },
        { status: 400 }
      );
    }

    const order = await createOrder(body);
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to place order.' },
      { status: 400 }
    );
  }
}
