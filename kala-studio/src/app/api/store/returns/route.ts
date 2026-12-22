import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createReturnRequest, getDb } from '@/lib/db';
import { ALL_SIZES, ReturnRequestType, SizeCode } from '@/lib/types';
import {
  checkRateLimit,
  getClientIp,
  normalizePhoneDigits,
  sanitizeText,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`returns:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as {
      orderNumber?: string;
      customerName?: string;
      customerPhone?: string;
      itemTitle?: string;
      originalSize?: SizeCode;
      requestedSize?: SizeCode;
      type?: ReturnRequestType;
      reason?: string;
    };

    const orderNum = sanitizeText(body.orderNumber, 40).toUpperCase();
    const phoneDigits = normalizePhoneDigits(body.customerPhone || '').slice(-10);
    const reason = sanitizeText(body.reason, 600);

    if (!orderNum || phoneDigits.length < 10 || !reason) {
      return NextResponse.json(
        { error: 'Please complete order number, 10-digit phone number, and reason.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const matchingOrder = db.orders.find((o) => {
      const orderPhoneDigits = normalizePhoneDigits(o.address.phone).slice(-10);
      return o.orderNumber.toUpperCase() === orderNum && orderPhoneDigits === phoneDigits;
    });

    if (!matchingOrder) {
      return NextResponse.json(
        {
          error:
            'Could not verify an order matching that Order Number and mobile number.',
        },
        { status: 404 }
      );
    }

    const origSize: SizeCode = ALL_SIZES.includes(body.originalSize as SizeCode)
      ? (body.originalSize as SizeCode)
      : matchingOrder.items[0]?.size || 'M';
    const reqSize: SizeCode | undefined =
      body.type === 'Size Exchange' && ALL_SIZES.includes(body.requestedSize as SizeCode)
        ? (body.requestedSize as SizeCode)
        : undefined;

    const matchedItem =
      matchingOrder.items.find(
        (i) =>
          i.title.toLowerCase() === sanitizeText(body.itemTitle, 160).toLowerCase()
      ) || matchingOrder.items[0];

    const created = await createReturnRequest({
      orderId: matchingOrder.id,
      orderNumber: matchingOrder.orderNumber,
      customerName: sanitizeText(body.customerName, 120) || matchingOrder.address.fullName,
      customerPhone: matchingOrder.address.phone,
      itemTitle: matchedItem?.title || sanitizeText(body.itemTitle, 160),
      sku: matchedItem?.sku || '',
      originalSize: origSize,
      requestedSize: reqSize,
      type: body.type === 'Return' ? 'Return' : 'Size Exchange',
      reason,
    });

    revalidatePath('/admin');
    return NextResponse.json({ ok: true, request: created });
  } catch {
    return NextResponse.json(
      { error: 'Unable to submit request.' },
      { status: 400 }
    );
  }
}
