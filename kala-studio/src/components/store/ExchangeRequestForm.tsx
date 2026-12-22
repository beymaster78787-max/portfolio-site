'use client';

import React, { useState } from 'react';
import { ALL_SIZES, ReturnRequestType, SizeCode } from '@/lib/types';

export function ExchangeRequestForm() {
  const [orderNumber, setOrderNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [type, setType] = useState<ReturnRequestType>('Size Exchange');
  const [originalSize, setOriginalSize] = useState<SizeCode>('S');
  const [requestedSize, setRequestedSize] = useState<SizeCode>('M');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/store/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderNumber.trim(),
          orderNumber: orderNumber.trim().toUpperCase(),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          itemTitle: itemTitle.trim(),
          sku: 'CUSTOMER-SUBMITTED',
          originalSize,
          requestedSize: type === 'Size Exchange' ? requestedSize : undefined,
          type,
          reason: reason.trim(),
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || 'Could not log request.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setError('Unable to submit right now.');
    }
  };

  if (submitted) {
    return (
      <div className="border border-[#8C4A32] bg-[#F2EEE8] p-6 text-xs">
        <p className="font-editorial text-2xl text-[#1F1D1B]">Request Submitted</p>
        <p className="mt-2 text-[#6A635B] leading-relaxed">
          Thank you. Your {type.toLowerCase()} request for order <strong>{orderNumber.toUpperCase()}</strong> has been recorded.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#E5E0D8] bg-[#F2EEE8]/60 p-6 space-y-4">
      <h3 className="font-editorial text-2xl text-[#1F1D1B]">
        Log a 7-Day Size Exchange or Return
      </h3>
      <p className="text-xs text-[#6A635B]">
        Submits directly to our studio fulfillment dashboard for doorstep pickup scheduling.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Order Number *
          </label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order number"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Request Type *
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ReturnRequestType)}
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          >
            <option value="Size Exchange">Doorstep Size Exchange</option>
            <option value="Return">Return</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Your Name *
          </label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Full Name"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Phone / WhatsApp *
          </label>
          <input
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Mobile number"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Dress Name *
          </label>
          <input
            type="text"
            required
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
            placeholder="Dress title"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Ordered Size
          </label>
          <select
            value={originalSize}
            onChange={(e) => setOriginalSize(e.target.value as SizeCode)}
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
          >
            {ALL_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {type === 'Size Exchange' && (
          <div>
            <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
              Replacement Size Needed
            </label>
            <select
              value={requestedSize}
              onChange={(e) => setRequestedSize(e.target.value as SizeCode)}
              className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
            >
              {ALL_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sm:col-span-2">
          <label className="block text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mb-1">
            Fit Note / Reason *
          </label>
          <textarea
            rows={2}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for exchange or return"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>
      </div>

      {error && <p className="text-xs text-[#8C4A32]">{error}</p>}

      <button
        type="submit"
        className="rounded-[2px] bg-[#8C4A32] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#FAF8F5] hover:bg-[#723A26]"
      >
        Submit Exchange / Return Request
      </button>
    </form>
  );
}
