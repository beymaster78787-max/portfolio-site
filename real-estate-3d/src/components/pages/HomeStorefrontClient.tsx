"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  MapPin,
  PlayCircle,
  CalendarCheck,
  ShieldCheck,
  Award,
  ArrowRight,
  FileDown,
  Film,
} from "lucide-react";
import { PropertyDTO, SiteSettingsDTO } from "@/lib/types";
import { FirstPageBanner } from "@/components/ui/FirstPageBanner";
import { PropertyCard } from "@/components/ui/PropertyCard";

const LOOKBOOK_GALLERY = [
  {
    src: "/media/hero-apartment.jpg",
    title: "Horizon Residences · Golden Hour Facade",
    tag: "Sarjapur Road",
  },
  {
    src: "/media/sky-pool-lounge.jpg",
    title: "Twilight Rooftop Infinity Pool Deck",
    tag: "Crown Amenity",
  },
  {
    src: "/media/aurelia-crest-exterior.jpg",
    title: "Aurelia Crest · Travertine & Timber Sky Villas",
    tag: "Whitefield East",
  },
  {
    src: "/media/room-living.jpg",
    title: "Double-Aspect Oak Living Pavilion",
    tag: "Interior Finish",
  },
  {
    src: "/media/room-balcony.jpg",
    title: "Frameless Glass Sunset Sky Terrace",
    tag: "Panoramic Views",
  },
  {
    src: "/media/plot-ground.jpg",
    title: "Tree-Lined 40-ft Plotted Avenues",
    tag: "Freehold Villa Land",
  },
];

export function HomeStorefrontClient({
  properties,
  settings,
}: {
  properties: PropertyDTO[];
  settings: SiteSettingsDTO;
}) {
  const [focusMode, setFocusMode] = useState<"all" | "apartment" | "land">("all");

  const featuredList = properties.filter((p) =>
    focusMode === "all" ? true : p.type === focusMode
  );

  return (
    <div className="space-y-0">
      {/* A. ADMIN-CONTROLLED FIRST-PAGE HERO BANNER WITH SCROLL PARALLAX */}
      <FirstPageBanner settings={settings} properties={properties} />

      {/* B. FEATURED DEVELOPMENTS (STAGGERED SCROLL REVEAL) */}
      <section id="featured-developments" className="py-16 sm:py-22 arch-grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#A97624]">
                Featured Developments
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-1 tracking-tight">
                {focusMode === "apartment"
                  ? "Architectural Sky Apartments"
                  : focusMode === "land"
                  ? "Gated Plotted Land Enclaves"
                  : "Curated Apartments & Villa Land"}
              </h2>
            </div>

            <div className="inline-flex items-center p-1 rounded-2xl bg-white border border-slate-200 shadow-xs self-start sm:self-auto">
              {(["all", "apartment", "land"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFocusMode(tab)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    focusMode === tab
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab === "all"
                    ? "All"
                    : tab === "apartment"
                    ? "Apartments"
                    : "Land / Plots"}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredList.map((property, idx) => (
              <motion.div
                key={property.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.55,
                  delay: idx * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <PropertyCard property={property} />
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center pt-3"
          >
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold transition shadow-lg"
            >
              Open Full Directory, Filters & Side-by-Side Comparison
              <ArrowRight className="w-4 h-4 text-[#E5B35C]" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* C. ARCHITECTURAL FILM & LOOKBOOK GALLERY */}
      <section className="py-16 sm:py-22 bg-[#070D19] text-white border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
          >
            <div className="max-w-2xl space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#E5B35C]">
                <Film className="w-3.5 h-3.5" />
                Architectural Film & Visual Gallery
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Crafted in Every Detail — From Twilight Sky Pools to Tree-Lined Avenues
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Watch our architectural showcase film or download the multi-page
                development brochure for specifications and master plans.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/media/aurelia-brochure.pdf"
                download="Aurelia-Estates-Brochure.pdf"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs font-extrabold transition shadow-lg shadow-[#C8923A]/20"
              >
                <FileDown className="w-4 h-4" />
                Download Brochure (PDF)
              </a>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-white/15 bg-slate-950 shadow-2xl min-h-[320px]"
            >
              <video
                muted
                loop
                playsInline
                controls
                preload="none"
                poster="/media/hero-apartment.jpg"
                className="w-full h-full object-cover"
              >
                <source src="/media/aurelia-showcase.mp4" type="video/mp4" />
              </video>
            </motion.div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              {LOOKBOOK_GALLERY.slice(0, 4).map((item, idx) => (
                <motion.div
                  key={item.src}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.5, delay: idx * 0.08 }}
                  className="group relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900 min-h-[155px]"
                >
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                  <div className="absolute inset-x-3 bottom-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-[#E5B35C] font-bold block">
                      {item.tag}
                    </span>
                    <p className="text-xs font-bold text-white leading-snug">
                      {item.title}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* D. HOW IT WORKS (3 STEPS WITH STAGGERED SCROLL REVEAL) */}
      <section className="py-16 bg-[#0F172A] text-white border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="text-center max-w-2xl mx-auto space-y-2"
          >
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E5B35C]">
              Digital-to-Site Journey
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              How Our Interactive Selection Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Move effortlessly from shortlisting to an exact floor-to-room
              walkthrough or plot reservation.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                icon: MapPin,
                title: "Browse Verified Properties",
                desc: "Filter luxury apartments and freehold villa plots by corridor, facing, BHK, size, and live availability status.",
              },
              {
                step: "02",
                icon: PlayCircle,
                title: "Scroll-Driven Floor & Plot Tours",
                desc: "Click any floor on the building exterior to enter a 3D scroll-driven room tour, or scroll step-by-step across our sticky aerial plot map.",
              },
              {
                step: "03",
                icon: CalendarCheck,
                title: "Book a Private Site Visit",
                desc: "Submit a viewing or hold request pre-tagged with your exact selected floor, room, or plot number for a guided concierge tour.",
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.55, delay: idx * 0.1 }}
                  className="relative rounded-2xl bg-white/[0.04] border border-white/10 p-6 space-y-4 hover:border-[#C8923A]/50 transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#C8923A]/15 border border-[#C8923A]/40 flex items-center justify-center text-[#E5B35C]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-2xl font-black text-white/15">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. ARCHITECTURAL TRUST & KEY STATS SNAPSHOT */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-5 space-y-4"
            >
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#A97624]">
                Architectural Trust & Governance
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Built on Clear Titles, Precision Design & Transparency.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every {settings.companyName} apartment tower and plotted enclave
                carries full RERA registration, vetted 30-year legal title opinions,
                and real-time inventory status synced with our PostgreSQL
                advisory desk.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  100% RERA Compliant
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#C8923A]" />
                  Verified Legal Dossiers
                </span>
              </div>
            </motion.div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  value: settings.statProjects,
                  label: "Delivered & Ongoing Developments",
                },
                {
                  value: settings.statPlotsSold,
                  label: "Apartments & Villa Plots Handed Over",
                },
                {
                  value: settings.statHappyClients,
                  label: "Homeowners & Global NRI Families",
                },
              ].map((st, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center space-y-1.5"
                >
                  <p className="text-3xl font-extrabold text-[#0F172A]">
                    {st.value}
                  </p>
                  <p className="text-xs text-slate-500 leading-snug">{st.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
