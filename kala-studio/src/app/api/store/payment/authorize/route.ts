import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import {
  CartLineInput,
  computeServerOrderQuote,
  getRazorpayConfig,
  signBuiltinGatewayPayment,
  verifyQuoteBindingToken,
} from '@/lib/razorpay';
import { PaymentMode } from '@/lib/types';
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
  const limit = checkRateLimit(`pay_auth:${ip}`, 25, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many authorization attempts. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const db = await getDb();
    const rzp = getRazorpayConfig(
      db.settings.shippingAndPayments.razorpayKeyIdPlaceholder
    );

    if (rzp.isConfigured) {
      return NextResponse.json(
        { error: 'Please complete payment via the live Razorpay window.' },
        { status: 400 }
      );
    }

    const body = (await request.json()) as {
      razorpayOrderId: string;
      quoteToken: string;
      items: CartLineInput[];
      paymentMode: PaymentMode;
      couponCode?: string;
      instrumentDetail?: string;
    };

    const quote = computeServerOrderQuote(
      db,
      body.items,
      body.paymentMode,
      body.couponCode
    );

    const quoteValid = verifyQuoteBindingToken(body.quoteToken, {
      razorpayOrderId: body.razorpayOrderId,
      amountPaise: quote.amountPaise,
      itemsDigest: quote.itemsDigest,
    });

    if (!quoteValid) {
      return NextResponse.json(
        { error: 'Payment session expired or cart items changed. Please reopen payment.' },
        { status: 400 }
      );
    }

    const cleanDetail = sanitizeText(body.instrumentDetail, 60);
    const prefix =
      body.paymentMode === 'UPI'
        ? 'pay_upi_'
        : body.paymentMode === 'Card'
        ? 'pay_card_'
        : 'pay_nb_';
    const paymentId = `${prefix}${crypto.randomBytes(7).toString('hex').toUpperCase()}`;
    const signature = signBuiltinGatewayPayment(body.razorpayOrderId, paymentId);

    return NextResponse.json({
      ok: true,
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
      instrumentDetail: cleanDetail,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment authorization failed.' },
      { status: 400 }
    );
  }
}
