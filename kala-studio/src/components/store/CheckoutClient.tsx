'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Lock, MessageCircle, Printer, ShieldCheck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { Order, PaymentMode, StoreSettings } from '@/lib/types';
import { buildWhatsAppUrl, formatDateTime, formatINR } from '@/lib/format';
import { PaymentGatewayModal } from './PaymentGatewayModal';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

function loadRazorpaySdk(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);

    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient({
  settings,
  razorpayConfigured,
}: {
  settings: StoreSettings;
  razorpayConfigured: boolean;
}) {
  const { items, subtotal, clearCart } = useCart();
  const rules = settings.shippingAndPayments;

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  const defaultMode: PaymentMode = rules.upiEnabled
    ? 'UPI'
    : rules.cardEnabled
    ? 'Card'
    : rules.otherOnlineEnabled !== false
    ? 'Netbanking / Other'
    : 'COD';
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(defaultMode);

  // Built-in Gateway Modal state
  const [gatewayModalState, setGatewayModalState] = useState<{
    open: boolean;
    razorpayOrderId: string;
    quoteToken: string;
    amountInr: number;
    merchantUpiId?: string;
  } | null>(null);

  // Promo code
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    items.length === 0
      ? 0
      : rules.freeShippingThreshold > 0 && afterDiscount >= rules.freeShippingThreshold
      ? 0
      : rules.standardShippingFee;
  const codAllowedForAmount =
    rules.codEnabled &&
    (rules.codMaxAmount <= 0 || afterDiscount + shippingFee <= rules.codMaxAmount);
  const codFee = paymentMode === 'COD' ? rules.codFee : 0;
  const grandTotal = afterDiscount + shippingFee + codFee;

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await fetch('/api/store/coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(data.error || 'Invalid code.');
      } else {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
          description: data.description,
        });
      }
    } catch {
      setCouponError('Unable to verify code.');
    }
  };

  const finalizeServerOrder = async (
    overrideMode?: PaymentMode,
    razorpayPayload?: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
      quoteToken: string;
    }
  ) => {
    const res = await fetch('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((it) => ({
          productId: it.productId,
          size: it.size,
          quantity: it.quantity,
          colorName: it.colorName,
        })),
        address: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          line1: line1.trim(),
          line2: line2.trim() || undefined,
          city: city.trim(),
          state: stateName,
          pincode: pincode.trim(),
        },
        paymentMode: overrideMode || paymentMode,
        customerNote: customerNote.trim() || undefined,
        couponCode: appliedCoupon?.code,
        razorpay: razorpayPayload,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not complete order.');
    }
    setGatewayModalState(null);
    setPlacedOrder(data.order as Order);
    clearCart();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^\d{6}$/.test(pincode.trim()) || pincode.trim().startsWith('0')) {
      setErrorMsg('Please enter a valid 6-digit Indian pincode.');
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMode === 'COD') {
        await finalizeServerOrder('COD');
        setSubmitting(false);
        return;
      }

      // Initialize server-verified payment gateway order
      const initRes = await fetch('/api/store/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((it) => ({
            productId: it.productId,
            size: it.size,
            quantity: it.quantity,
            colorName: it.colorName,
          })),
          paymentMode,
          couponCode: appliedCoupon?.code,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok) {
        throw new Error(initData.error || 'Unable to open payment gateway.');
      }

      // Mode 1: Built-In Interactive Payment Gateway Modal (opens immediately, zero external script blockers!)
      if (initData.gatewayType === 'builtin') {
        setGatewayModalState({
          open: true,
          razorpayOrderId: initData.razorpayOrderId,
          quoteToken: initData.quoteToken,
          amountInr: initData.amountInr,
          merchantUpiId: initData.merchantUpiId,
        });
        setSubmitting(false);
        return;
      }

      // Mode 2: Live / Test Razorpay Checkout SDK when keys are configured in .env.local
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error(
          'Unable to load Razorpay Checkout SDK. Check your internet connection or use Cash on Delivery.'
        );
      }

      const rzpInstance = new window.Razorpay({
        key: initData.keyId,
        amount: initData.amountPaise,
        currency: initData.currency || 'INR',
        name: settings.storeName,
        description: `${items.length} ${items.length === 1 ? 'garment' : 'garments'}`,
        order_id: initData.razorpayOrderId,
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: phone.replace(/[^\d+]/g, ''),
          method:
            paymentMode === 'UPI'
              ? 'upi'
              : paymentMode === 'Card'
              ? 'card'
              : 'netbanking',
        },
        theme: {
          color: '#8C4A32',
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await finalizeServerOrder(paymentMode, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              quoteToken: initData.quoteToken,
            });
          } catch (err) {
            setErrorMsg(
              err instanceof Error ? err.message : 'Payment verification failed.'
            );
          } finally {
            setSubmitting(false);
          }
        },
      });

      rzpInstance.on('payment.failed', (failure: unknown) => {
        const desc =
          (failure as { error?: { description?: string } })?.error?.description ||
          'Payment failed or was declined by your bank.';
        setErrorMsg(desc);
        setSubmitting(false);
      });

      rzpInstance.open();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Network error opening payment gateway.'
      );
      setSubmitting(false);
    }
  };

  const waHelpUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.storeName}, I need assistance completing my checkout (${items
      .map((i) => `${i.title} - Size ${i.size}`)
      .join(', ')}).`
  );

  if (placedOrder) {
    const waOrderConfirm = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Hello ${settings.storeName}, I just placed order ${placedOrder.orderNumber} (${formatINR(
        placedOrder.total,
        settings.currencySymbol
      )}). Sharing for dispatch updates.`
    );

    return (
      <div className="min-h-screen bg-[#FAF8F5] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl border border-[#E5E0D8] bg-[#FAF8F5] p-6 sm:p-10">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-6">
            <Link
              href="/"
              className="font-editorial text-2xl tracking-[0.22em] uppercase text-[#1F1D1B]"
            >
              {settings.wordmark || settings.storeName}
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 border border-[#E5E0D8] px-3 py-1.5 text-xs text-[#1F1D1B] hover:border-[#1F1D1B]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Receipt</span>
            </button>
          </div>

          <div className="mt-8">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#8C4A32]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Order Confirmed</span>
            </div>
            <h1 className="mt-2 font-editorial text-3xl sm:text-4xl text-[#1F1D1B]">
              Thank you, {placedOrder.address.fullName.split(' ')[0]}.
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#6A635B]">
              Your order has been received. Tracking details will be shared once dispatched.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#E5E0D8] bg-[#F2EEE8]/60 p-4 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6A635B]">Order No.</p>
              <p className="mt-1 font-medium text-[#1F1D1B]">{placedOrder.orderNumber}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6A635B]">Date</p>
              <p className="mt-1 text-[#1F1D1B]">{formatDateTime(placedOrder.createdAt)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6A635B]">Payment</p>
              <p className="mt-1 text-[#1F1D1B]">
                {placedOrder.paymentMode} ({placedOrder.paymentStatus})
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#6A635B]">Reference</p>
              <p className="mt-1 truncate font-mono text-[11px] text-[#1F1D1B]">
                {placedOrder.paymentReferenceId}
              </p>
            </div>
          </div>

          <div className="mt-6 divide-y divide-[#E5E0D8]">
            {placedOrder.items.map((item) => (
              <div key={`${item.productId}-${item.size}`} className="flex items-center gap-4 py-3.5">
                {item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="h-20 w-14 object-cover bg-[#F2EEE8]"
                  />
                ) : (
                  <div className="h-20 w-14 border border-[#E5E0D8] bg-[#F2EEE8]" />
                )}
                <div className="flex-1 text-xs">
                  <p className="font-medium text-[#1F1D1B]">{item.title}</p>
                  <p className="mt-0.5 text-[#6A635B]">
                    {item.colorName} · Size {item.size}
                    {item.sku ? ` · SKU ${item.sku}` : ''} · Qty {item.quantity}
                  </p>
                </div>
                <p className="font-editorial text-lg text-[#1F1D1B]">
                  {formatINR(item.price * item.quantity, settings.currencySymbol)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#E5E0D8] pt-6 sm:grid-cols-2 text-xs">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
                Delivery Address
              </p>
              <p className="mt-2 font-medium text-[#1F1D1B]">{placedOrder.address.fullName}</p>
              <p className="mt-0.5 text-[#6A635B]">{placedOrder.address.line1}</p>
              {placedOrder.address.line2 && (
                <p className="text-[#6A635B]">{placedOrder.address.line2}</p>
              )}
              <p className="text-[#6A635B]">
                {placedOrder.address.city}, {placedOrder.address.state} —{' '}
                {placedOrder.address.pincode}
              </p>
              <p className="mt-1 text-[#6A635B]">{placedOrder.address.phone}</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-[#6A635B]">
                <span>Subtotal</span>
                <span>{formatINR(placedOrder.subtotal, settings.currencySymbol)}</span>
              </div>
              {placedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-[#8C4A32]">
                  <span>Promo ({placedOrder.discountCode})</span>
                  <span>−{formatINR(placedOrder.discountAmount, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6A635B]">
                <span>Shipping</span>
                <span>
                  {placedOrder.shippingFee === 0
                    ? 'Complimentary'
                    : formatINR(placedOrder.shippingFee, settings.currencySymbol)}
                </span>
              </div>
              {placedOrder.codFee > 0 && (
                <div className="flex justify-between text-[#6A635B]">
                  <span>COD Handling</span>
                  <span>{formatINR(placedOrder.codFee, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E0D8] pt-2.5 text-sm font-medium text-[#1F1D1B]">
                <span>Total</span>
                <span className="font-editorial text-2xl">
                  {formatINR(placedOrder.total, settings.currencySymbol)}
                </span>
              </div>
            </div>
          </div>

          <div className="no-print mt-8 flex flex-col gap-3 sm:flex-row">
            {settings.whatsappNumber.trim() && (
              <a
                href={waOrderConfirm}
                target="_blank"
                rel="noreferrer"
                className="flex-1 border border-[#1F1D1B] py-3.5 text-center text-xs uppercase tracking-[0.15em] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5] transition-colors"
              >
                Get Dispatch Updates on WhatsApp
              </a>
            )}
            <Link
              href="/shop"
              className="flex-1 bg-[#8C4A32] py-3.5 text-center text-xs uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#723A26] transition-colors"
            >
              Continue Browsing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b border-[#E5E0D8] bg-[#FAF8F5]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#6A635B] hover:text-[#1F1D1B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Shop</span>
          </Link>

          <Link
            href="/"
            className="font-editorial text-xl sm:text-2xl tracking-[0.22em] uppercase text-[#1F1D1B]"
          >
            {settings.wordmark || settings.storeName}
          </Link>

          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#6A635B]">
            <Lock className="h-3.5 w-3.5 text-[#8C4A32]" />
            <span className="hidden sm:inline">Encrypted Checkout</span>
          </div>
        </div>
      </header>

      {items.length === 0 ? (
        <div className="mx-auto max-w-lg px-4 py-24 text-center">
          <h1 className="font-editorial text-3xl text-[#1F1D1B]">Your bag is currently empty.</h1>
          <p className="mt-2 text-xs text-[#6A635B]">
            Select a dress and size before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block bg-[#8C4A32] px-7 py-3.5 text-xs uppercase tracking-[0.16em] text-[#FAF8F5]"
          >
            Explore Dresses
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handlePlaceOrder}
          className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 space-y-8">
            <section className="border border-[#E5E0D8] bg-[#FAF8F5] p-6">
              <div className="flex items-baseline justify-between border-b border-[#E5E0D8] pb-3">
                <h2 className="font-editorial text-2xl text-[#1F1D1B]">
                  1. Delivery Details (Guest Checkout)
                </h2>
                <span className="text-[11px] text-[#6A635B]">No account required</span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    House / Flat No., Building & Street *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={220}
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House / Flat No., Building, Street"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    Area / Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={220}
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Landmark or area"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    Pincode (6 digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="6-digit pincode"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City or town"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    State *
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs focus:border-[#8C4A32] focus:outline-none"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
                    Order / Delivery Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="Delivery instructions or notes"
                    className="w-full rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3.5 py-2 text-xs focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Step 2: Payment Method (UPI, Card, Netbanking / Other, COD) */}
            <section className="border border-[#E5E0D8] bg-[#FAF8F5] p-6">
              <div className="flex items-baseline justify-between border-b border-[#E5E0D8] pb-3">
                <h2 className="font-editorial text-2xl text-[#1F1D1B]">2. Payment Method</h2>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#6A635B]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#8C4A32]" />
                  <span>
                    {razorpayConfigured
                      ? 'Razorpay Live Gateway Active'
                      : 'Interactive Payment Gateway Active'}
                  </span>
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {rules.upiEnabled && (
                  <label
                    className={`block cursor-pointer border p-4 transition-colors ${
                      paymentMode === 'UPI'
                        ? 'border-[#8C4A32] bg-[#F2EEE8]/70'
                        : 'border-[#E5E0D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMode"
                          checked={paymentMode === 'UPI'}
                          onChange={() => setPaymentMode('UPI')}
                          className="accent-[#8C4A32]"
                        />
                        <div>
                          <p className="text-xs font-medium text-[#1F1D1B]">
                            UPI (Google Pay, PhonePe, Paytm, BHIM & QR)
                          </p>
                          <p className="text-[11px] text-[#6A635B]">
                            Opens UPI QR & VPA payment gateway · Zero extra fee
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider text-[#8C4A32]">
                        Instant
                      </span>
                    </div>
                  </label>
                )}

                {rules.cardEnabled && (
                  <label
                    className={`block cursor-pointer border p-4 transition-colors ${
                      paymentMode === 'Card'
                        ? 'border-[#8C4A32] bg-[#F2EEE8]/70'
                        : 'border-[#E5E0D8]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMode"
                        checked={paymentMode === 'Card'}
                        onChange={() => setPaymentMode('Card')}
                        className="accent-[#8C4A32]"
                      />
                      <div>
                        <p className="text-xs font-medium text-[#1F1D1B]">
                          Credit / Debit Card (Visa, Mastercard, RuPay, Amex)
                        </p>
                        <p className="text-[11px] text-[#6A635B]">
                          3D-Secure OTP verified payment gateway
                        </p>
                      </div>
                    </div>
                  </label>
                )}

                {rules.otherOnlineEnabled !== false && (
                  <label
                    className={`block cursor-pointer border p-4 transition-colors ${
                      paymentMode === 'Netbanking / Other'
                        ? 'border-[#8C4A32] bg-[#F2EEE8]/70'
                        : 'border-[#E5E0D8]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMode"
                        checked={paymentMode === 'Netbanking / Other'}
                        onChange={() => setPaymentMode('Netbanking / Other')}
                        className="accent-[#8C4A32]"
                      />
                      <div>
                        <p className="text-xs font-medium text-[#1F1D1B]">
                          Netbanking & Other Online Options
                        </p>
                        <p className="text-[11px] text-[#6A635B]">
                          All major Indian banks & online wallets
                        </p>
                      </div>
                    </div>
                  </label>
                )}

                {rules.codEnabled && (
                  <label
                    className={`block border p-4 transition-colors ${
                      !codAllowedForAmount
                        ? 'opacity-50 cursor-not-allowed border-[#E5E0D8]'
                        : paymentMode === 'COD'
                        ? 'cursor-pointer border-[#8C4A32] bg-[#F2EEE8]/70'
                        : 'cursor-pointer border-[#E5E0D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMode"
                          disabled={!codAllowedForAmount}
                          checked={paymentMode === 'COD'}
                          onChange={() => setPaymentMode('COD')}
                          className="accent-[#8C4A32]"
                        />
                        <div>
                          <p className="text-xs font-medium text-[#1F1D1B]">
                            Cash on Delivery (COD)
                          </p>
                          <p className="text-[11px] text-[#6A635B]">
                            {codAllowedForAmount
                              ? rules.codFee > 0
                                ? `Pay at doorstep (+${formatINR(rules.codFee, settings.currencySymbol)} COD handling)`
                                : 'Pay at doorstep on delivery'
                              : `Available on orders up to ${formatINR(rules.codMaxAmount, settings.currencySymbol)}`}
                          </p>
                        </div>
                      </div>
                    </div>
                  </label>
                )}
              </div>
            </section>
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-8 space-y-5">
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/55 p-6">
                <h2 className="font-editorial text-2xl text-[#1F1D1B] border-b border-[#E5E0D8] pb-3">
                  Order Summary
                </h2>

                <ul className="mt-4 divide-y divide-[#E5E0D8]">
                  {items.map((item) => (
                    <li key={item.key} className="flex gap-3.5 py-3.5">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="h-20 w-14 object-cover bg-[#E5E0D8]"
                        />
                      ) : (
                        <div className="h-20 w-14 border border-[#E5E0D8] bg-[#E5E0D8]" />
                      )}
                      <div className="flex-1 text-xs">
                        <p className="font-medium text-[#1F1D1B]">{item.title}</p>
                        <p className="mt-0.5 text-[#6A635B]">
                          {item.colorName} · Size {item.size}
                        </p>
                        <p className="mt-0.5 text-[#6A635B]">Qty: {item.quantity}</p>
                      </div>
                      <span className="font-editorial text-lg text-[#1F1D1B]">
                        {formatINR(item.price * item.quantity, settings.currencySymbol)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 border-t border-[#E5E0D8] pt-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={40}
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Promo code"
                      className="flex-1 rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs uppercase focus:border-[#8C4A32] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="rounded-[2px] border border-[#1F1D1B] px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5] transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && <p className="mt-1.5 text-xs text-[#8C4A32]">{couponError}</p>}
                  {appliedCoupon && (
                    <div className="mt-2 flex items-center justify-between bg-[#FAF8F5] px-3 py-1.5 text-xs border border-[#E5E0D8]">
                      <span className="text-[#1F1D1B]">
                        <strong>{appliedCoupon.code}</strong> applied
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppliedCoupon(null)}
                        className="text-[#8C4A32] underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-2 border-t border-[#E5E0D8] pt-4 text-xs">
                  <div className="flex justify-between text-[#6A635B]">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal, settings.currencySymbol)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#8C4A32]">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span>−{formatINR(discountAmount, settings.currencySymbol)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6A635B]">
                    <span>Shipping</span>
                    <span>
                      {shippingFee === 0
                        ? 'Complimentary'
                        : formatINR(shippingFee, settings.currencySymbol)}
                    </span>
                  </div>
                  {codFee > 0 && (
                    <div className="flex justify-between text-[#6A635B]">
                      <span>COD Courier Handling</span>
                      <span>{formatINR(codFee, settings.currencySymbol)}</span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between border-t border-[#E5E0D8] pt-3">
                    <span className="text-xs font-medium uppercase tracking-[0.14em] text-[#1F1D1B]">
                      Total Payable
                    </span>
                    <span className="font-editorial text-3xl text-[#1F1D1B]">
                      {formatINR(grandTotal, settings.currencySymbol)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A635B]">
                    {rules.gstPercentage > 0 ? `Includes ${rules.gstPercentage}% GST · ` : ''}
                    {rules.exchangeWindowDays}-day size exchange window
                  </p>
                </div>

                {errorMsg && (
                  <div className="mt-4 border border-[#8C4A32] bg-[#8C4A32]/10 p-3 text-xs text-[#8C4A32]">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || (paymentMode === 'COD' && !codAllowedForAmount)}
                  className="mt-5 w-full rounded-[2px] bg-[#8C4A32] py-4 text-xs font-medium uppercase tracking-[0.2em] text-[#FAF8F5] hover:bg-[#723A26] disabled:opacity-50 transition-colors"
                >
                  {submitting
                    ? paymentMode === 'COD'
                      ? 'Placing Order...'
                      : 'Opening Payment Gateway...'
                    : paymentMode === 'COD'
                    ? `Place COD Order · ${formatINR(grandTotal, settings.currencySymbol)}`
                    : `Open Payment Gateway · ${formatINR(grandTotal, settings.currencySymbol)}`}
                </button>
              </div>

              {settings.whatsappNumber.trim() && (
                <a
                  href={waHelpUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 border border-[#E5E0D8] bg-[#FAF8F5] p-3.5 text-xs text-[#1F1D1B] hover:border-[#1F1D1B] transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-[#8C4A32]" />
                  <span>
                    Need checkout help? Chat on WhatsApp
                    {settings.whatsappDisplay ? ` (${settings.whatsappDisplay})` : ''}
                  </span>
                </a>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Interactive Built-in Payment Gateway Modal */}
      {gatewayModalState?.open && (
        <PaymentGatewayModal
          open={gatewayModalState.open}
          onClose={() => setGatewayModalState(null)}
          storeName={settings.storeName}
          currencySymbol={settings.currencySymbol}
          amountInr={gatewayModalState.amountInr}
          razorpayOrderId={gatewayModalState.razorpayOrderId}
          quoteToken={gatewayModalState.quoteToken}
          merchantUpiId={gatewayModalState.merchantUpiId}
          initialMode={paymentMode}
          customerName={fullName}
          customerPhone={phone}
          items={items.map((it) => ({
            productId: it.productId,
            size: it.size,
            quantity: it.quantity,
            colorName: it.colorName,
          }))}
          couponCode={appliedCoupon?.code}
          onAuthorized={async (authResult) => {
            await finalizeServerOrder(authResult.chosenMode, {
              razorpayOrderId: authResult.razorpayOrderId,
              razorpayPaymentId: authResult.razorpayPaymentId,
              razorpaySignature: authResult.razorpaySignature,
              quoteToken: gatewayModalState.quoteToken,
            });
          }}
        />
      )}
    </div>
  );
}
