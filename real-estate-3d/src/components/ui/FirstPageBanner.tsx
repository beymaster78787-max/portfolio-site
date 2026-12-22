"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Building2,
  Trees,
  Search,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { PropertyDTO, SiteSettingsDTO } from "@/lib/types";

interface FirstPageBannerProps {
  settings: SiteSettingsDTO;
  properties: PropertyDTO[];
}

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm)(\?|$)/i.test(url);
}

export function FirstPageBanner({
  settings,
  properties,
}: FirstPageBannerProps) {
  const router = useRouter();
  const heroRef = useRef<HTMLElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [maxBudgetCr, setMaxBudgetCr] = useState("3.5");

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // Subtle architectural scroll-driven parallax zoom
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.16]);
  const mediaY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);

  const firstLand = properties.find((p) => p.type === "land");
  const firstApartment = properties.find((p) => p.type === "apartment");

  const landTourHref = firstLand
    ? `/tours/${firstLand.slug}`
    : "/listings?type=land";
  const apartmentTourHref = firstApartment
    ? `/tours/${firstApartment.slug}`
    : "/listings?type=apartment";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (locationQuery.trim()) params.set("q", locationQuery.trim());
    if (filterType !== "all") params.set("type", filterType);
    if (maxBudgetCr) params.set("maxCr", maxBudgetCr);
    router.push(`/listings?${params.toString()}`);
  };

  if (!settings.heroBannerEnabled) {
    return (
      <section
        ref={heroRef}
        className="bg-[#080E1A] text-white py-10 border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={landTourHref}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
            >
              <Trees className="w-4 h-4" />
              Explore Land Tours
            </Link>
            <Link
              href={apartmentTourHref}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C8923A] text-slate-950 text-xs font-extrabold"
            >
              <Building2 className="w-4 h-4" />
              Explore Apartments
            </Link>
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 text-white text-xs font-bold border border-white/15"
            >
              <Search className="w-4 h-4" />
              Search Properties
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const desktopUrl = settings.heroBannerMediaUrl || "/media/hero-apartment.jpg";
  const mobileUrl =
    settings.heroBannerMobileUrl || settings.heroBannerMediaUrl || desktopUrl;

  return (
    <section
      ref={heroRef}
      className="relative min-h-[93vh] w-full bg-[#040812] text-white overflow-hidden flex flex-col justify-between"
    >
      {/* Full-Bleed Edge-to-Edge Admin-Controlled Banner with Scroll Parallax Zoom */}
      <motion.div
        style={{ scale: mediaScale, y: mediaY }}
        className="absolute inset-0 z-0 will-change-transform"
      >
        <div className="hidden md:block w-full h-full">
          {isVideoUrl(desktopUrl) ? (
            <video
              key={desktopUrl}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
            >
              <source src={desktopUrl} type="video/mp4" />
            </video>
          ) : (
            <img
              src={desktopUrl}
              alt={settings.heroBannerTitle}
              className="w-full h-full object-cover"
            />
          )}
        </div>

        <div className="block md:hidden w-full h-full">
          {isVideoUrl(mobileUrl) ? (
            <video
              key={mobileUrl}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
            >
              <source src={mobileUrl} type="video/mp4" />
            </video>
          ) : (
            <img
              src={mobileUrl}
              alt={settings.heroBannerTitle}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      </motion.div>

      {/* Refined Dark-to-Transparent Architectural Gradient Scrims */}
      <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-r from-[#040812]/92 via-[#070E1D]/62 to-transparent" />
      <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-[#040812] via-transparent to-[#040812]/35" />

      {/* Main Architectural Showcase Content */}
      <div className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-8 flex-1 flex flex-col justify-between gap-10">
        <motion.div
          style={{ y: contentY, opacity: contentOpacity }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl space-y-6"
        >
          <h1 className="text-4xl sm:text-6xl lg:text-[4.15rem] font-extrabold tracking-tight leading-[1.05]">
            {settings.heroBannerTitle}
          </h1>

          {settings.heroBannerSubtitle && (
            <p className="text-sm sm:text-lg text-slate-200/95 leading-relaxed max-w-2xl font-normal">
              {settings.heroBannerSubtitle}
            </p>
          )}
        </motion.div>

        {/* Bottom Glassmorphism Action Bar + Animated Scroll Indicator */}
        <div className="space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.8,
              delay: 0.16,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="rounded-3xl bg-slate-950/75 backdrop-blur-2xl border border-white/15 p-3.5 sm:p-4 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.8)] space-y-3.5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Three Signature Quick CTAs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                <Link
                  href={landTourHref}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold transition shadow-lg shadow-emerald-500/20"
                >
                  <Trees className="w-4 h-4 shrink-0" />
                  <span>Explore Land Tours</span>
                </Link>

                <Link
                  href={apartmentTourHref}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs sm:text-sm font-extrabold transition shadow-lg shadow-[#C8923A]/25"
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Explore Apartments</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs sm:text-sm font-bold transition"
                >
                  <Search className="w-4 h-4 text-[#E5B35C] shrink-0" />
                  <span>Search Properties</span>
                  <SlidersHorizontal className="w-3.5 h-3.5 opacity-75" />
                </button>
              </div>

              {settings.heroBannerCtaText && (
                <Link
                  href={settings.heroBannerCtaLink || "/listings"}
                  className="hidden xl:inline-flex items-center justify-center px-5 py-3.5 rounded-2xl text-xs font-bold text-[#F3CA7E] hover:text-white hover:bg-white/5 border border-[#C8923A]/35 transition whitespace-nowrap"
                >
                  {settings.heroBannerCtaText} →
                </Link>
              )}
            </div>

            {/* Expandable Quick Search Tray */}
            {searchOpen && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                onSubmit={handleSearchSubmit}
                className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Location / Corridor
                  </label>
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Sarjapur, Whitefield, Devanahalli..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C8923A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:outline-none focus:border-[#C8923A]"
                  >
                    <option value="all">All Properties</option>
                    <option value="apartment">Apartments</option>
                    <option value="land">Land / Plots</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Budget Ceiling
                  </label>
                  <select
                    value={maxBudgetCr}
                    onChange={(e) => setMaxBudgetCr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:outline-none focus:border-[#C8923A]"
                  >
                    <option value="1.0">Up to ₹1.0 Cr</option>
                    <option value="1.8">Up to ₹1.8 Cr</option>
                    <option value="2.5">Up to ₹2.5 Cr</option>
                    <option value="3.5">Up to ₹3.5 Cr</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 font-extrabold text-xs transition"
                >
                  Apply & View Results
                </button>
              </motion.form>
            )}
          </motion.div>

          {/* Subtle Animated Scroll Indicator */}
          <div className="flex justify-center">
            <a
              href="#featured-developments"
              className="group inline-flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400 hover:text-white transition"
            >
              <span>Scroll to Featured</span>
              <motion.span
                animate={{ y: [0, 5, 0] }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <ChevronDown className="w-4 h-4 text-[#E5B35C]" />
              </motion.span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
