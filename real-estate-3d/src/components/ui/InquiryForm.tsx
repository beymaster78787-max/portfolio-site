"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, Send, Sparkles } from "lucide-react";

import { ContactInterestOptionDTO } from "@/lib/types";

interface InquiryFormProps {
  propertyId?: string;
  propertyTitle?: string;
  selectedRef?: string;
  defaultInterest?: string;
  showInterestSelect?: boolean;
  interestOptions?: ContactInterestOptionDTO[];
  heading?: string;
  subheading?: string;
  ctaLabel?: string;
}

export function InquiryForm({
  propertyId,
  propertyTitle,
  selectedRef,
  defaultInterest = "apartment",
  showInterestSelect = false,
  interestOptions,
  heading = "Book a Private Site Viewing",
  subheading = "Our architectural advisor will confirm your slot & hold priority.",
  ctaLabel = "Confirm Viewing Request",
}: InquiryFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [interestType, setInterestType] = useState<string>(defaultInterest);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedRef) {
      setMessage(
        `I am interested in ${
          propertyTitle ? `${propertyTitle} (${selectedRef})` : selectedRef
        }. Please schedule a viewing and share full details.`
      );
    }
  }, [selectedRef, propertyTitle]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          interestType,
          propertyId: propertyId || null,
          propertyTitle: propertyTitle || null,
          selectedRef: selectedRef || null,
          message,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit inquiry.");
      } else {
        setSuccess(true);
        setName("");
        setEmail("");
        setPhone("");
      }
    } catch {
      setError("Network error while sending request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-2xl bg-slate-950 text-white p-6 border border-[#C8923A]/40 space-y-3">
        <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
        </div>
        <h3 className="text-base font-bold">Priority Request Logged</h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Thank you! Your inquiry{selectedRef ? ` for ${selectedRef}` : ""} has been
          saved directly to our Help Desk inbox. An advisor will reach out shortly.
        </p>
        <button
          type="button"
          onClick={() => setSuccess(false)}
          className="text-xs font-semibold text-[#E5B35C] hover:underline"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-[#0F172A] text-white p-5 sm:p-6 border border-slate-800 shadow-xl space-y-4"
    >
      <div>
        <h3 className="text-base font-bold text-white">{heading}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{subheading}</p>
      </div>

      {selectedRef && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#C8923A]/15 border border-[#C8923A]/40 text-xs text-[#F3CA7E]">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            Selected: <strong>{selectedRef}</strong>
          </span>
        </div>
      )}

      {error && (
        <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <input
          type="text"
          required
          placeholder="Full Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#C8923A]"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="email"
            required
            placeholder="Email Address *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#C8923A]"
          />
          <input
            type="tel"
            required
            placeholder="Phone / WhatsApp *"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#C8923A]"
          />
        </div>
        {showInterestSelect && (
          <select
            value={interestType}
            onChange={(e) => setInterestType(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-white focus:outline-none focus:border-[#C8923A]"
          >
            {(interestOptions && interestOptions.length > 0
              ? interestOptions
              : [
                  { value: "apartment", label: "Interest: Luxury Apartments" },
                  { value: "land", label: "Interest: Villa Land / Plots" },
                  {
                    value: "investment",
                    label: "Interest: Portfolio Investment",
                  },
                ]
            ).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
        <textarea
          rows={3}
          required
          placeholder="Tell us your preferred visit time or questions..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#C8923A]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#C8923A] hover:bg-[#d8a148] disabled:opacity-50 text-slate-950 font-semibold text-sm transition shadow-lg shadow-[#C8923A]/20"
      >
        <Send className="w-4 h-4" />
        {submitting ? "Submitting Request..." : ctaLabel}
      </button>
    </form>
  );
}
