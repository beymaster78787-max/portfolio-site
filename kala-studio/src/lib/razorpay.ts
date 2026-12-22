import crypto from 'crypto';
import { KalaDatabase, PaymentMode, SizeCode } from './types';

export interface CartLineInput {
  productId: string;
  size: SizeCode;
  quantity: number;
  colorName?: string;
}

export interface ComputedOrderQuote {
  subtotal: number;
  discountAmount: number;
  appliedCouponCode?: string;
  shippingFee: number;
  codFee: number;
  total: number;
  amountPaise: number;
  itemsDigest: string;
}

export function getRazorpayConfig(settingsKeyId?: string) {
  const keyId = (process.env.RAZORPAY_KEY_ID || settingsKeyId || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

  return {
    keyId,
    keySecret,
    webhookSecret,
    isConfigured: Boolean(keyId && keySecret),
    hasWebhookSecret: Boolean(webhookSecret),
  };
}

export function computeItemsDigest(
  items: CartLineInput[],
  couponCode?: string
): string {
  const canonical = [...items]
    .map((i) => `${i.productId}:${(i.colorName || '').trim().toLowerCase()}:${i.size}:${i.quantity}`)
    .sort()
    .join('|');
  const payload = `${canonical}::${(couponCode || '').trim().toUpperCase()}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export function computeServerOrderQuote(
  db: KalaDatabase,
  items: CartLineInput[],
  paymentMode: PaymentMode,
  couponCode?: string
): ComputedOrderQuote {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new Error('Your bag is empty or exceeds maximum distinct line items.');
  }

  let subtotal = 0;

  for (const item of items) {
    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 20
    ) {
      throw new Error('Invalid item quantity.');
    }

    const product = db.products.find((p) => p.id === item.productId && p.active);
    if (!product) {
      throw new Error('One of the selected dresses is no longer available.');
    }
    if (!Number.isFinite(product.price) || product.price < 0) {
      throw new Error(`Invalid price configured for ${product.title}.`);
    }

    const sizeEntry = product.sizes.find((s) => s.size === item.size);
    if (!sizeEntry || sizeEntry.stock < item.quantity) {
      throw new Error(
        `${product.title} (${item.size}) only has ${sizeEntry?.stock ?? 0} piece(s) left in stock.`
      );
    }

    subtotal += product.price * item.quantity;
  }

  const rules = db.settings.shippingAndPayments;
  if (paymentMode === 'UPI' && !rules.upiEnabled) {
    throw new Error('UPI payments are currently disabled.');
  }
  if (paymentMode === 'Card' && !rules.cardEnabled) {
    throw new Error('Card payments are currently disabled.');
  }
  if (paymentMode === 'Netbanking / Other' && rules.otherOnlineEnabled === false) {
    throw new Error('Netbanking / Other online payments are currently disabled.');
  }
  if (paymentMode === 'COD' && !rules.codEnabled) {
    throw new Error('Cash on Delivery is currently unavailable.');
  }

  let discountAmount = 0;
  let appliedCouponCode: string | undefined;

  if (couponCode && couponCode.trim()) {
    const normalized = couponCode.trim().toUpperCase();
    const coupon = db.coupons.find(
      (c) => c.active && c.code.toUpperCase() === normalized
    );
    if (coupon && subtotal >= coupon.minOrderAmount) {
      discountAmount =
        coupon.type === 'percentage'
          ? Math.round((subtotal * Math.min(100, Math.max(0, coupon.value))) / 100)
          : Math.min(subtotal, Math.max(0, coupon.value));
      appliedCouponCode = coupon.code;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    rules.freeShippingThreshold > 0 && afterDiscount >= rules.freeShippingThreshold
      ? 0
      : Math.max(0, rules.standardShippingFee);

  const codFee = paymentMode === 'COD' ? Math.max(0, rules.codFee) : 0;

  if (
    paymentMode === 'COD' &&
    rules.codMaxAmount > 0 &&
    afterDiscount + shippingFee > rules.codMaxAmount
  ) {
    throw new Error(
      `Cash on Delivery is supported up to ₹${rules.codMaxAmount.toLocaleString('en-IN')}.`
    );
  }

  const total = afterDiscount + shippingFee + codFee;
  const amountPaise = Math.round(total * 100);

  return {
    subtotal,
    discountAmount,
    appliedCouponCode,
    shippingFee,
    codFee,
    total,
    amountPaise,
    itemsDigest: computeItemsDigest(items, appliedCouponCode),
  };
}

function getSigningSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('Server signing secret is not properly configured.');
  }
  return secret;
}

export function createQuoteBindingToken(params: {
  razorpayOrderId: string;
  amountPaise: number;
  itemsDigest: string;
}): string {
  const payload = JSON.stringify({
    oid: params.razorpayOrderId,
    amt: params.amountPaise,
    dig: params.itemsDigest,
    exp: Date.now() + 1000 * 60 * 45, // 45-minute checkout window
  });
  const encoded = Buffer.from(payload).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyQuoteBindingToken(
  token: string,
  expected: { razorpayOrderId: string; amountPaise: number; itemsDigest: string }
): boolean {
  if (!token || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      oid: string;
      amt: number;
      dig: string;
      exp: number;
    };
    if (Date.now() > parsed.exp) return false;
    return (
      parsed.oid === expected.razorpayOrderId &&
      parsed.amt === expected.amountPaise &&
      parsed.dig === expected.itemsDigest
    );
  } catch {
    return false;
  }
}

export async function createRazorpayOrderOnGateway(params: {
  keyId: string;
  keySecret: string;
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string }> {
  if (params.amountPaise < 100) {
    throw new Error('Order total must be at least ₹1.00 for online payment.');
  }

  const basicAuth = Buffer.from(`${params.keyId}:${params.keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
      payment_capture: 1,
      notes: params.notes || {},
    }),
  });

  const data = await response.json();
  if (!response.ok || !data?.id) {
    const msg =
      data?.error?.description ||
      'Unable to initialize payment order with Razorpay.';
    throw new Error(msg);
  }

  return {
    id: String(data.id),
    amount: Number(data.amount),
    currency: String(data.currency || 'INR'),
  };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  if (
    !params.razorpayOrderId ||
    !params.razorpayPaymentId ||
    !params.razorpaySignature ||
    !params.keySecret
  ) {
    return false;
  }
  const message = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expectedHex = crypto
    .createHmac('sha256', params.keySecret)
    .update(message)
    .digest('hex');

  const sigBuf = Buffer.from(params.razorpaySignature, 'utf8');
  const expBuf = Buffer.from(expectedHex, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function signBuiltinGatewayPayment(
  gatewayOrderId: string,
  gatewayPaymentId: string
): string {
  const message = `builtin:${gatewayOrderId}|${gatewayPaymentId}`;
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(message)
    .digest('hex');
}

export function verifyBuiltinGatewayPayment(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  if (
    !params.razorpayOrderId ||
    !params.razorpayPaymentId ||
    !params.razorpaySignature
  ) {
    return false;
  }
  const expectedHex = signBuiltinGatewayPayment(
    params.razorpayOrderId,
    params.razorpayPaymentId
  );
  const sigBuf = Buffer.from(params.razorpaySignature, 'utf8');
  const expBuf = Buffer.from(expectedHex, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string
): boolean {
  if (!rawBody || !signatureHeader || !webhookSecret) return false;
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const expBuf = Buffer.from(expectedHex, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
