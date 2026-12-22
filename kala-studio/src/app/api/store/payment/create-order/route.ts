import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import {
  CartLineInput,
  computeServerOrderQuote,
  createQuoteBindingToken,
  createRazorpayOrderOnGateway,
  getRazorpayConfig,
} from '@/lib/razorpay';
import { PaymentMode } from '@/lib/types';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`pay_init:${ip}`, 30, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many payment attempts. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as {
      items: CartLineInput[];
      paymentMode: PaymentMode;
      couponCode?: string;
    };

    if (
      body.paymentMode !== 'UPI' &&
      body.paymentMode !== 'Card' &&
      body.paymentMode !== 'Netbanking / Other'
    ) {
      return NextResponse.json(
        { error: 'Payment gateway session is only for online payments.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const quote = computeServerOrderQuote(
      db,
      body.items,
      body.paymentMode,
      body.couponCode
    );

    const rzp = getRazorpayConfig(
      db.settings.shippingAndPayments.razorpayKeyIdPlaceholder
    );

    // 1. Live / Test Razorpay API Mode when keys are configured
    if (rzp.isConfigured) {
      const receipt = `ks_rcpt_${Date.now()}`;
      const gatewayOrder = await createRazorpayOrderOnGateway({
        keyId: rzp.keyId,
        keySecret: rzp.keySecret,
        amountPaise: quote.amountPaise,
        receipt,
        notes: {
          store: db.settings.storeName,
          mode: body.paymentMode,
        },
      });

      const quoteToken = createQuoteBindingToken({
        razorpayOrderId: gatewayOrder.id,
        amountPaise: quote.amountPaise,
        itemsDigest: quote.itemsDigest,
      });

      return NextResponse.json({
        ok: true,
        gatewayType: 'razorpay',
        keyId: rzp.keyId,
        razorpayOrderId: gatewayOrder.id,
        amountPaise: gatewayOrder.amount,
        amountInr: quote.total,
        currency: gatewayOrder.currency,
        storeName: db.settings.storeName,
        quoteToken,
      });
    }

    // 2. Built-in Interactive Kala Studio Payment Gateway Mode (works out of the box!)
    const builtinOrderId = `order_ks_${Date.now()}_${crypto
      .randomBytes(5)
      .toString('hex')}`;
    const quoteToken = createQuoteBindingToken({
      razorpayOrderId: builtinOrderId,
      amountPaise: quote.amountPaise,
      itemsDigest: quote.itemsDigest,
    });

    return NextResponse.json({
      ok: true,
      gatewayType: 'builtin',
      razorpayOrderId: builtinOrderId,
      amountPaise: quote.amountPaise,
      amountInr: quote.total,
      currency: 'INR',
      storeName: db.settings.storeName,
      merchantUpiId: db.settings.shippingAndPayments.merchantUpiId || '',
      quoteToken,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to initiate payment.' },
      { status: 400 }
    );
  }
}
