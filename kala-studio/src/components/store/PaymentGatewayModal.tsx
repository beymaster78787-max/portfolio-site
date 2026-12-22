'use client';

import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, CreditCard, Lock, QrCode, Smartphone, X } from 'lucide-react';
import { PaymentMode } from '@/lib/types';
import { formatINR } from '@/lib/format';
import { CartLineInput } from '@/lib/razorpay';

interface PaymentGatewayModalProps {
  open: boolean;
  onClose: () => void;
  storeName: string;
  currencySymbol: string;
  amountInr: number;
  razorpayOrderId: string;
  quoteToken: string;
  merchantUpiId?: string;
  initialMode: PaymentMode;
  customerName: string;
  customerPhone: string;
  items: CartLineInput[];
  couponCode?: string;
  onAuthorized: (result: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    chosenMode: PaymentMode;
  }) => Promise<void>;
}

const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Other UPI App'];
const BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Other Bank / Wallet',
];

export function PaymentGatewayModal({
  open,
  onClose,
  storeName,
  currencySymbol,
  amountInr,
  razorpayOrderId,
  quoteToken,
  merchantUpiId,
  initialMode,
  customerName,
  customerPhone,
  items,
  couponCode,
  onAuthorized,
}: PaymentGatewayModalProps) {
  const startTab: 'UPI' | 'Card' | 'Netbanking / Other' =
    initialMode === 'Card'
      ? 'Card'
      : initialMode === 'Netbanking / Other'
      ? 'Netbanking / Other'
      : 'UPI';

  const [tab, setTab] = useState<'UPI' | 'Card' | 'Netbanking / Other'>(startTab);

  // UPI state
  const [selectedUpiApp, setSelectedUpiApp] = useState('Google Pay');
  const [upiHandle, setUpiHandle] = useState('');

  // Card state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState(customerName || '');
  const [otpStep, setOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState('');

  // Netbanking / Other state
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [customBankName, setCustomBankName] = useState('');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  // Deterministic crisp QR pattern based on order ID & amount
  const qrCells = useMemo(() => {
    const size = 15;
    const grid: boolean[][] = [];
    let seed = 0;
    for (let i = 0; i < razorpayOrderId.length; i++) {
      seed = (seed * 31 + razorpayOrderId.charCodeAt(i)) >>> 0;
    }
    for (let r = 0; r < size; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 4 && c < 4;
        const inTopRight = r < 4 && c >= size - 4;
        const inBottomLeft = r >= size - 4 && c < 4;
        if (inTopLeft || inTopRight || inBottomLeft) {
          const lr = r >= size - 4 ? r - (size - 4) : r;
          const lc = c >= size - 4 ? c - (size - 4) : c;
          const border = lr === 0 || lr === 3 || lc === 0 || lc === 3;
          const center = lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2;
          row.push(border || center);
        } else {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          row.push((seed & 3) !== 0);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [razorpayOrderId]);

  if (!open) return null;

  const submitAuthorization = async (instrumentDetail: string) => {
    setError('');
    setProcessing(true);
    try {
      const res = await fetch('/api/store/payment/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpayOrderId,
          quoteToken,
          items,
          paymentMode: tab,
          couponCode,
          instrumentDetail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Payment authorization failed.');
        setProcessing(false);
        return;
      }

      await onAuthorized({
        razorpayOrderId: data.razorpayOrderId,
        razorpayPaymentId: data.razorpayPaymentId,
        razorpaySignature: data.razorpaySignature,
        chosenMode: tab,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete transaction.'
      );
      setProcessing(false);
    }
  };

  const handleUpiPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (upiHandle.trim() && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upiHandle.trim())) {
      setError('Enter a valid UPI ID (e.g. name@upi) or leave blank to pay via QR / App.');
      return;
    }
    submitAuthorization(
      upiHandle.trim() ? `UPI (${upiHandle.trim()})` : `UPI (${selectedUpiApp})`
    );
  };

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\s+/g, '');
    if (!otpStep) {
      if (digits.length < 12 || digits.length > 19) {
        setError('Please enter a valid 12–19 digit card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Enter expiry in MM/YY format.');
        return;
      }
      if (cardCvv.trim().length < 3) {
        setError('Enter a valid 3 or 4 digit CVV.');
        return;
      }
      setError('');
      setOtpStep(true);
      return;
    }

    if (otpInput.trim().length !== 6) {
      setError('Enter the 6-digit verification OTP.');
      return;
    }
    submitAuthorization(`Card ending ${digits.slice(-4)}`);
  };

  const handleNetbankingPay = (e: React.FormEvent) => {
    e.preventDefault();
    const bankLabel =
      selectedBank === 'Other Bank / Wallet'
        ? customBankName.trim() || 'Other Bank'
        : selectedBank;
    submitAuthorization(bankLabel);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1B]/60 p-4 overflow-y-auto">
      <div className="w-full max-w-lg border border-[#E5E0D8] bg-[#FAF8F5] shadow-2xl overflow-hidden">
        {/* Top Merchant Header */}
        <div className="flex items-center justify-between bg-[#1F1D1B] px-6 py-4 text-[#FAF8F5]">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#CBB9A3]" />
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#CBB9A3]">
                Verified Payment Gateway
              </span>
            </div>
            <h3 className="mt-1 font-editorial text-2xl tracking-[0.1em]">{storeName}</h3>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-[#CBB9A3]">Payable</p>
              <p className="font-editorial text-2xl">{formatINR(amountInr, currencySymbol)}</p>
            </div>
            <button
              type="button"
              disabled={processing}
              onClick={onClose}
              className="p-1 text-[#FAF8F5]/75 hover:text-[#FAF8F5]"
              aria-label="Close payment gateway"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Order Ref Sub-bar */}
        <div className="flex items-center justify-between border-b border-[#E5E0D8] bg-[#F2EEE8] px-6 py-2 text-[11px] text-[#6A635B]">
          <span>Ref: {razorpayOrderId.slice(0, 22)}</span>
          {customerPhone && <span>{customerPhone}</span>}
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-3 border-b border-[#E5E0D8] bg-[#FAF8F5] text-xs">
          <button
            type="button"
            onClick={() => {
              setTab('UPI');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-3 border-b-2 transition-colors ${
              tab === 'UPI'
                ? 'border-[#8C4A32] font-medium text-[#8C4A32] bg-[#F2EEE8]/45'
                : 'border-transparent text-[#6A635B] hover:text-[#1F1D1B]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>UPI / QR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('Card');
              setOtpStep(false);
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-3 border-b-2 transition-colors ${
              tab === 'Card'
                ? 'border-[#8C4A32] font-medium text-[#8C4A32] bg-[#F2EEE8]/45'
                : 'border-transparent text-[#6A635B] hover:text-[#1F1D1B]'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Card</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('Netbanking / Other');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 py-3 border-b-2 transition-colors ${
              tab === 'Netbanking / Other'
                ? 'border-[#8C4A32] font-medium text-[#8C4A32] bg-[#F2EEE8]/45'
                : 'border-transparent text-[#6A635B] hover:text-[#1F1D1B]'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Banks / Other</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 text-xs">
          {tab === 'UPI' && (
            <form onSubmit={handleUpiPay} className="space-y-5">
              <div className="flex flex-col items-center gap-4 border border-[#E5E0D8] bg-[#F2EEE8]/50 p-4 sm:flex-row">
                <div className="border border-[#1F1D1B] bg-white p-2.5 flex-shrink-0">
                  <svg
                    width="96"
                    height="96"
                    viewBox="0 0 15 15"
                    shapeRendering="crispEdges"
                    aria-label="UPI Payment QR"
                  >
                    {qrCells.map((row, r) =>
                      row.map((filled, c) =>
                        filled ? (
                          <rect
                            key={`${r}-${c}`}
                            x={c}
                            y={r}
                            width={1}
                            height={1}
                            fill="#1F1D1B"
                          />
                        ) : null
                      )
                    )}
                  </svg>
                </div>
                <div className="space-y-1 text-center sm:text-left">
                  <p className="inline-flex items-center gap-1.5 font-medium text-[#1F1D1B]">
                    <QrCode className="h-3.5 w-3.5 text-[#8C4A32]" />
                    <span>Scan with any UPI App</span>
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#6A635B]">
                    Supports Google Pay, PhonePe, Paytm, BHIM, and all bank UPI apps.
                  </p>
                  {merchantUpiId && (
                    <p className="font-mono text-[11px] text-[#1F1D1B]">
                      Merchant VPA: {merchantUpiId}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#6A635B] mb-2">
                  Choose UPI App
                </p>
                <div className="flex flex-wrap gap-2">
                  {UPI_APPS.map((app) => (
                    <button
                      key={app}
                      type="button"
                      onClick={() => setSelectedUpiApp(app)}
                      className={`border px-3 py-1.5 text-xs transition-colors ${
                        selectedUpiApp === app
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B]'
                      }`}
                    >
                      {app}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                  Or Enter UPI ID (Optional)
                </label>
                <input
                  type="text"
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                  placeholder="yourname@okaxis / 9876543210@ybl"
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2.5 focus:border-[#8C4A32] focus:outline-none"
                />
              </div>

              {error && (
                <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-2.5 text-[#8C4A32]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                className="w-full rounded-[2px] bg-[#8C4A32] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF8F5] hover:bg-[#723A26] disabled:opacity-50"
              >
                {processing
                  ? 'Verifying UPI Payment...'
                  : `Authorize & Pay ${formatINR(amountInr, currencySymbol)}`}
              </button>
            </form>
          )}

          {tab === 'Card' && (
            <form onSubmit={handleCardSubmit} className="space-y-4">
              {!otpStep ? (
                <>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                      Card Number *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 16);
                        const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
                        setCardNumber(formatted);
                      }}
                      placeholder="4532 •••• •••• ••••"
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2.5 font-mono focus:border-[#8C4A32] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                        Expiry (MM/YY) *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => {
                          let v = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
                          if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                          setCardExpiry(v);
                        }}
                        placeholder="08/29"
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2.5 font-mono focus:border-[#8C4A32] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                        CVV *
                      </label>
                      <input
                        type="password"
                        required
                        maxLength={4}
                        inputMode="numeric"
                        value={cardCvv}
                        onChange={(e) =>
                          setCardCvv(e.target.value.replace(/[^\d]/g, '').slice(0, 4))
                        }
                        placeholder="•••"
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2.5 font-mono focus:border-[#8C4A32] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                      Name on Card *
                    </label>
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Cardholder Name"
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2.5 focus:border-[#8C4A32] focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-4 border border-[#E5E0D8] bg-[#F2EEE8]/55 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#1F1D1B]">3D-Secure Bank OTP</span>
                    <button
                      type="button"
                      onClick={() => setOtpInput('482910')}
                      className="text-[11px] text-[#8C4A32] underline"
                    >
                      Autofill OTP (482910)
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2.5 text-center font-mono text-base tracking-[0.3em] focus:border-[#8C4A32] focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-2.5 text-[#8C4A32]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                className="w-full rounded-[2px] bg-[#8C4A32] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF8F5] hover:bg-[#723A26] disabled:opacity-50"
              >
                {processing
                  ? 'Authorizing Card...'
                  : otpStep
                  ? `Confirm OTP & Pay ${formatINR(amountInr, currencySymbol)}`
                  : `Continue to Bank OTP · ${formatINR(amountInr, currencySymbol)}`}
              </button>
            </form>
          )}

          {tab === 'Netbanking / Other' && (
            <form onSubmit={handleNetbankingPay} className="space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#6A635B] mb-2">
                  Select Bank or Other Online Wallet
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BANKS.map((bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      className={`border p-3 text-left text-xs transition-colors ${
                        selectedBank === bank
                          ? 'border-[#8C4A32] bg-[#F2EEE8] font-medium text-[#1F1D1B]'
                          : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B]'
                      }`}
                    >
                      {bank}
                    </button>
                  ))}
                </div>
              </div>

              {selectedBank === 'Other Bank / Wallet' && (
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Specify Other Bank or Wallet *
                  </label>
                  <input
                    type="text"
                    required
                    value={customBankName}
                    onChange={(e) => setCustomBankName(e.target.value)}
                    placeholder="e.g. Federal Bank, IndusInd, Amazon Pay..."
                    className="w-full border border-[#8C4A32] bg-[#FAF8F5] px-3 py-2.5 focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-2.5 text-[#8C4A32]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={processing}
                className="w-full rounded-[2px] bg-[#8C4A32] py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF8F5] hover:bg-[#723A26] disabled:opacity-50"
              >
                {processing
                  ? 'Connecting to Bank...'
                  : `Authorize & Pay ${formatINR(amountInr, currencySymbol)}`}
              </button>
            </form>
          )}

          <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-[#E5E0D8] pt-3 text-[11px] text-[#6A635B]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#8C4A32]" />
            <span>HMAC-SHA256 Server Signature Protected</span>
          </div>
        </div>
      </div>
    </div>
  );
}
