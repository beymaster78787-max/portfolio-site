'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export function HelpdeskForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/store/helpdesk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          orderNumber: orderNumber.trim() || undefined,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send your message.');
      } else {
        setTicketNumber(data.ticketNumber || 'RECEIVED');
        setName('');
        setEmail('');
        setPhone('');
        setOrderNumber('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setError('Unable to send right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketNumber) {
    return (
      <div className="border border-[#8C4A32] bg-[#F2EEE8]/65 p-6 text-xs space-y-2">
        <div className="inline-flex items-center gap-2 text-[#8C4A32] uppercase tracking-[0.14em] font-medium">
          <CheckCircle2 className="h-4 w-4" />
          <span>Message Received</span>
        </div>
        <p className="font-editorial text-2xl text-[#1F1D1B]">Ticket #{ticketNumber}</p>
        <p className="text-[#6A635B] leading-relaxed">
          Thank you for writing in. Our studio team will reply to your email or WhatsApp shortly.
        </p>
        <button
          type="button"
          onClick={() => setTicketNumber('')}
          className="mt-2 inline-block text-[#8C4A32] underline underline-offset-4"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4 text-xs"
    >
      <div className="border-b border-[#E5E0D8] pb-3">
        <h2 className="font-editorial text-2xl text-[#1F1D1B]">Send a Message to Helpdesk</h2>
        <p className="mt-1 text-[#6A635B]">
          Sizing question, order status, custom hem request, or exchange help — we reply directly.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
            Your Name *
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
            Order Number (Optional)
          </label>
          <input
            type="text"
            maxLength={40}
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="If asking about an order"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
            Email Address
          </label>
          <input
            type="email"
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
            Phone / WhatsApp
          </label>
          <input
            type="tel"
            maxLength={24}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
            Subject *
          </label>
          <input
            type="text"
            required
            maxLength={160}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="How can we help?"
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
            Message *
          </label>
          <textarea
            rows={4}
            required
            maxLength={1500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share details so we can assist you quickly."
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-2.5 text-[#8C4A32]">{error}</div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-[2px] bg-[#8C4A32] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#FAF8F5] hover:bg-[#723A26] disabled:opacity-50"
      >
        {submitting ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  );
}
