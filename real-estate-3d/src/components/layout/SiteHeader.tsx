"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Heart,
  Menu,
  X,
  Sparkles,
  ArrowUpRight,
  Compass,
} from "lucide-react";
import { SiteSettingsDTO } from "@/lib/types";

export function SiteHeader({ settings }: { settings: SiteSettingsDTO }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [favCount, setFavCount] = useState(0);

  useEffect(() => {
    const syncFavs = () => {
      try {
        const raw = localStorage.getItem("aurelia_favorites");
        const arr = raw ? (JSON.parse(raw) as string[]) : [];
        setFavCount(Array.isArray(arr) ? arr.length : 0);
      } catch {
        setFavCount(0);
      }
    };
    syncFavs();
    window.addEventListener("aurelia-storage-update", syncFavs);
    window.addEventListener("storage", syncFavs);
    return () => {
      window.removeEventListener("aurelia-storage-update", syncFavs);
      window.removeEventListener("storage", syncFavs);
    };
  }, []);

  if (pathname?.startsWith("/admin")) return null;

  const navItems = [
    { href: "/", label: "Home" },
    { href: "/listings", label: "Properties" },
    { href: "/listings?type=apartment", label: "Apartments" },
    { href: "/listings?type=land", label: "Land & Plots" },
    { href: "/contact", label: "About & Contact" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full">
      {settings.bannerEnabled && !bannerDismissed && settings.bannerText && (
        <div className="bg-[#0B1220] text-slate-100 border-b border-white/10 px-4 py-2 text-xs sm:text-sm">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 truncate">
              <Sparkles className="w-3.5 h-3.5 text-[#C8923A] shrink-0" />
              <span className="truncate">{settings.bannerText}</span>
              {settings.bannerLink && (
                <Link
                  href={settings.bannerLink}
                  className="inline-flex items-center gap-1 text-[#E5B35C] hover:underline font-medium shrink-0 ml-1"
                >
                  Explore <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
            <button
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="backdrop-blur-xl bg-slate-950/90 border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C8923A] to-[#8F6319] flex items-center justify-center shadow-lg shadow-[#C8923A]/20">
              <Building2 className="w-5 h-5 text-slate-950" />
            </div>
            <span className="font-bold tracking-tight text-base sm:text-lg text-white">
              {settings.companyName}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-white/10 text-[#E5B35C]"
                      : "text-slate-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/listings?shortlist=1"
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 border border-white/15 hover:border-[#C8923A]/60 hover:bg-white/5 transition"
            >
              <Heart className="w-3.5 h-3.5 text-[#C8923A]" />
              <span>Shortlist</span>
              {favCount > 0 && (
                <span className="ml-0.5 px-1.5 rounded-full bg-[#C8923A] text-slate-950 font-bold text-[10px]">
                  {favCount}
                </span>
              )}
            </Link>
            <Link
              href="/listings"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#C8923A] hover:bg-[#d8a148] text-slate-950 shadow-md shadow-[#C8923A]/20 transition"
            >
              <Compass className="w-3.5 h-3.5" />
              Browse Listings
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-white/10 bg-slate-950 px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 flex items-center gap-2">
              <Link
                href="/listings?shortlist=1"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg text-xs font-medium border border-white/15 text-slate-200"
              >
                Shortlist ({favCount})
              </Link>
              <Link
                href="/listings"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg text-xs font-semibold bg-[#C8923A] text-slate-950"
              >
                Browse Listings
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
