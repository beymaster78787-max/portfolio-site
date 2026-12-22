"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Clock,
  Lock,
  ArrowUpRight,
} from "lucide-react";
import { SiteSettingsDTO } from "@/lib/types";

export function SiteFooter({ settings }: { settings: SiteSettingsDTO }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  const waHref = `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hello ${settings.companyName}, I would like assistance with your Apartment & Land listings.`
  )}`;
  const showWa = settings.contactPageContent?.showWhatsappButton !== false;
  const showHours = settings.contactPageContent?.showWorkingHours !== false;

  return (
    <footer className="bg-[#0B1220] text-slate-300 border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#C8923A] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-slate-950" />
              </div>
              <span className="font-semibold text-lg text-white">
                {settings.companyName}
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {settings.tagline}. Explore verified RERA-registered apartments and
              plotted developments with interactive floor-to-room walkthroughs
              and master layout maps.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs">
              <a
                href={settings.socialLinksJson.instagram}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 transition"
              >
                Instagram
              </a>
              <a
                href={settings.socialLinksJson.linkedin}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 transition"
              >
                LinkedIn
              </a>
              <a
                href={settings.socialLinksJson.youtube}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 transition"
              >
                YouTube
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E5B35C] mb-4">
              Explore Developments
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/listings?type=apartment"
                  className="hover:text-white transition"
                >
                  Luxury Apartments
                </Link>
              </li>
              <li>
                <Link
                  href="/listings?type=land"
                  className="hover:text-white transition"
                >
                  Land & Plotted Estates
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  About Us & Help Desk
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E5B35C] mb-4">
              Live Concierge & Help Desk
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#C8923A] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">
                      Direct Phone / Sales Hotline
                    </p>
                    <a
                      href={`tel:${settings.phone}`}
                      className="text-white font-medium hover:text-[#E5B35C] block"
                    >
                      {settings.phone}
                    </a>
                    <span className="text-[11px] text-slate-400">
                      Hotline: {settings.salesHotline}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#C8923A] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Support Email</p>
                    <a
                      href={`mailto:${settings.supportEmail}`}
                      className="text-white font-medium hover:text-[#E5B35C] break-all"
                    >
                      {settings.supportEmail}
                    </a>
                  </div>
                </div>
                {showWa && (
                  <div className="pt-1">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                    >
                      Chat on WhatsApp Desk <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#C8923A] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Experience Studio</p>
                    <p className="text-slate-200 text-xs leading-relaxed">
                      {settings.officeAddress}
                    </p>
                  </div>
                </div>
                {showHours && (
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#C8923A] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400">Working Hours</p>
                      <p className="text-slate-200 text-xs">{settings.workingHours}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. All RERA
            disclosures verified.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/contact" className="hover:text-slate-300 transition">
              Help Desk
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-300 transition"
            >
              <Lock className="w-3 h-3" />
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
