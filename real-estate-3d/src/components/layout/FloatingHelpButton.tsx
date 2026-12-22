"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone, X, Headset } from "lucide-react";
import { SiteSettingsDTO } from "@/lib/types";

export function FloatingHelpButton({ settings }: { settings: SiteSettingsDTO }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname?.startsWith("/admin")) return null;
  if (settings.contactPageContent?.showWhatsappButton === false) return null;

  const showHours = settings.contactPageContent?.showWorkingHours !== false;
  const cleanWa = settings.whatsapp.replace(/\D/g, "");
  const waUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hi ${settings.companyName}, I'm exploring your portfolio and would like quick assistance.`
  )}`;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5">
      {open && (
        <div className="w-72 rounded-2xl bg-slate-950/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                <Headset className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Concierge Help Desk</p>
                {showHours && (
                  <p className="text-[11px] text-slate-400">{settings.workingHours}</p>
                )}
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-white p-1"
              aria-label="Close help widget"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Need help choosing an apartment or corner plot? Connect directly with our
            advisory desk.
          </p>

          <div className="space-y-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition shadow-lg shadow-emerald-600/20"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Concierge
            </a>
            <a
              href={`tel:${settings.phone}`}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-medium transition"
            >
              <Phone className="w-3.5 h-3.5 text-[#E5B35C]" />
              Call {settings.phone}
            </a>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        aria-label="Open WhatsApp & Call Help Desk"
        className="group flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-full bg-slate-950 hover:bg-slate-900 text-white border border-[#C8923A]/50 shadow-xl shadow-slate-950/40 transition-all"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
        </span>
        <MessageCircle className="w-4 h-4 text-emerald-400" />
        <span className="text-xs font-semibold tracking-wide">WhatsApp / Help</span>
      </button>
    </div>
  );
}
