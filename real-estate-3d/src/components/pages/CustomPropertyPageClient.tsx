"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  Share2,
  Check,
  MapPin,
  ShieldCheck,
  Compass,
  Maximize2,
  Navigation,
  MessageCircle,
  EyeOff,
  Play,
  Sparkles,
  MousePointerClick,
} from "lucide-react";
import {
  PropertyDTO,
  LandPlotItemDTO,
  LandGalleryImageDTO,
} from "@/lib/types";
import { EmiCalculator } from "@/components/ui/EmiCalculator";
import { InquiryForm } from "@/components/ui/InquiryForm";
import {
  formatCurrency,
  formatNumber,
  statusColorClasses,
  statusDotColor,
  statusLabel,
} from "@/lib/format";

interface CustomPropertyPageClientProps {
  property: PropertyDTO;
  initialPlotParam?: string;
  initialFloorParam?: string;
  initialRoomParam?: string;
}

export function CustomPropertyPageClient({
  property,
  initialPlotParam,
  initialFloorParam,
  initialRoomParam,
}: CustomPropertyPageClientProps) {
  // Resolve pre-selected Land Plot or Apartment Floor + Room from query params
  const matchedPlot = useMemo(() => {
    if (property.type !== "land") return null;
    if (initialPlotParam) {
      const norm = initialPlotParam.trim().toLowerCase();
      const found = property.landPlots.find(
        (p) =>
          p.plotNumber.toLowerCase() === norm ||
          p.label.toLowerCase() === norm
      );
      if (found) return found;
    }
    return (
      property.landPlots.find((p) => p.status === "available") ??
      property.landPlots[0] ??
      null
    );
  }, [property, initialPlotParam]);

  const matchedFloorAndRoom = useMemo(() => {
    if (property.type !== "apartment") return null;
    if (!initialFloorParam && !initialRoomParam) return null;
    const fl =
      property.floors.find(
        (f) => String(f.floorNumber) === String(initialFloorParam)
      ) ?? property.floors[0];
    if (!fl) return null;
    const rm = initialRoomParam
      ? fl.rooms.find(
          (r) =>
            r.roomName.toLowerCase() === initialRoomParam.trim().toLowerCase()
        ) ?? fl.rooms[0]
      : fl.rooms[0];
    return { floor: fl, room: rm };
  }, [property, initialFloorParam, initialRoomParam]);

  const formatPlotRef = (pl: LandPlotItemDTO) =>
    `Plot ${pl.plotNumber} (${pl.dimensions} · ${pl.facing})`;

  const defaultRef = matchedPlot
    ? formatPlotRef(matchedPlot)
    : matchedFloorAndRoom?.room
    ? `Floor ${matchedFloorAndRoom.floor.floorNumber} — ${matchedFloorAndRoom.room.roomName} (${matchedFloorAndRoom.room.unitNumber})`
    : property.floors[0]?.rooms[0]
    ? `Floor ${property.floors[0].floorNumber} — ${property.floors[0].rooms[0].roomName} (${property.floors[0].rooms[0].unitNumber})`
    : property.title;

  const defaultPrice = matchedPlot
    ? matchedPlot.totalPrice
    : matchedFloorAndRoom?.room
    ? matchedFloorAndRoom.room.price
    : property.price;

  const [selectedPlotId, setSelectedPlotId] = useState<string>(
    matchedPlot?.id || ""
  );
  const [hoveredPlotId, setHoveredPlotId] = useState<string | null>(null);
  const [selectedRef, setSelectedRef] = useState<string>(defaultRef);
  const [activePrice, setActivePrice] = useState<number>(defaultPrice);
  const [copiedLink, setCopiedLink] = useState(false);

  const activeSelectedPlot = useMemo(() => {
    if (property.type !== "land") return null;
    return (
      property.landPlots.find((p) => p.id === selectedPlotId) ??
      matchedPlot ??
      null
    );
  }, [property, selectedPlotId, matchedPlot]);

  // Build interactive Land pictures list so every uploaded picture renders its own clickable SVG/HTML plot boxes
  const interactiveLandPictures = useMemo<LandGalleryImageDTO[]>(() => {
    if (property.type !== "land") return [];
    const baseList: LandGalleryImageDTO[] =
      property.landGalleryImages && property.landGalleryImages.length > 0
        ? [...property.landGalleryImages]
        : [
            {
              id: "default-overhead",
              url: property.landOverheadImageUrl || property.baseMapUrl,
              caption: "Master Land Layout — Click Any Plot Directly on Picture",
            },
          ];

    const knownUrls = new Set(baseList.map((img) => img.url));
    property.landPlots.forEach((pl, idx) => {
      const imgUrl =
        pl.targetImageUrl || property.landOverheadImageUrl || property.baseMapUrl;
      if (imgUrl && !knownUrls.has(imgUrl)) {
        knownUrls.add(imgUrl);
        baseList.push({
          id: `extra-land-img-${idx}`,
          url: imgUrl,
          caption: `Parcel View ${baseList.length + 1}`,
        });
      }
    });
    return baseList;
  }, [property]);

  // Deduplicated architectural photo gallery for Apartment custom pages
  const apartmentGalleryPhotos = useMemo(() => {
    if (property.type !== "apartment") return [];
    const items: Array<{ src: string; caption: string }> = [
      { src: property.heroMediaUrl, caption: `${property.title} Exterior` },
    ];
    if (property.apartmentCutawayImageUrl) {
      items.push({
        src: property.apartmentCutawayImageUrl,
        caption: "Full Cutaway Facade",
      });
    }
    const sampleFloor = matchedFloorAndRoom?.floor ?? property.floors[0];
    sampleFloor?.rooms.forEach((r) => {
      items.push({
        src: r.scrollTourMediaUrl,
        caption: `${r.roomName} (${r.dimensions})`,
      });
    });
    const seen = new Set<string>();
    return items.filter((it) => {
      if (!it.src || seen.has(it.src)) return false;
      seen.add(it.src);
      return true;
    });
  }, [property, matchedFloorAndRoom]);

  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);

  const handleSelectPlotOnPicture = (pl: LandPlotItemDTO) => {
    setSelectedPlotId(pl.id);
    setSelectedRef(formatPlotRef(pl));
    setActivePrice(pl.totalPrice);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleWhatsAppShare = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `Explore ${property.title} (${property.location}, ${
      property.city
    }) — Starting at ${formatCurrency(property.price)}: ${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const hasTourSelectionBanner = Boolean(
    (property.type === "land" && initialPlotParam && matchedPlot) ||
      matchedFloorAndRoom
  );

  return (
    <div className="min-h-screen arch-grid-bg pb-24">
      {!property.isPublished && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-extrabold text-center flex items-center justify-center gap-2">
          <EyeOff className="w-4 h-4" />
          <span>
            DRAFT PREVIEW — Saved as Draft and hidden from public listings.
          </span>
        </div>
      )}

      {/* 1. CLEAN HERO & KEY SPECS BAR */}
      <section className="relative bg-[#0B1220] text-white border-b border-slate-800 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-35">
          <img
            src={property.heroMediaUrl}
            alt={property.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/80 to-[#0B1220]/60" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/listings"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to All Properties
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {property.interactiveTourEnabled && (
                <Link
                  href={`/tours/${property.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs font-extrabold shadow-lg transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Interactive Tour
                </Link>
              )}

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white backdrop-blur-md transition"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Link Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-[#E5B35C]" />
                    Copy Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-xs font-semibold text-white transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Share on WhatsApp
              </button>

              {property.brochureUrl && (
                <a
                  href={property.brochureUrl}
                  download={`${property.slug}-brochure.pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-extrabold shadow-lg transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Brochure
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              {property.reraNumber && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>RERA: {property.reraNumber}</span>
                </p>
              )}

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
                {property.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#E5B35C]" />
                {property.location}, {property.city}
                {property.possession ? ` · Possession: ${property.possession}` : ""}
              </p>
            </div>

            <div className="text-left lg:text-right">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                {property.type === "land" && activeSelectedPlot
                  ? `Selected Plot ${activeSelectedPlot.plotNumber}`
                  : hasTourSelectionBanner
                  ? "Selected Price"
                  : "Starting Price"}
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold text-[#E5B35C]">
                {formatCurrency(activePrice)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 text-xs">
              <span className="text-slate-400 flex items-center gap-1">
                <Maximize2 className="w-3.5 h-3.5 text-[#E5B35C]" /> Area / Dimensions
              </span>
              <p className="font-bold text-white text-sm mt-1">
                {property.type === "land" && activeSelectedPlot
                  ? `${activeSelectedPlot.dimensions} (${formatNumber(
                      activeSelectedPlot.areaSqFt
                    )} sq.ft.)`
                  : `${property.dimensions} (${formatNumber(
                      property.areaSqFt
                    )} sq.ft.)`}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 text-xs">
              <span className="text-slate-400 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-[#E5B35C]" /> Facing
              </span>
              <p className="font-bold text-white text-sm mt-1">
                {property.type === "land" && activeSelectedPlot
                  ? `${activeSelectedPlot.facing} Facing`
                  : `${property.facing} Facing`}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 text-xs">
              <span className="text-slate-400">Indicative Rate</span>
              <p className="font-bold text-white text-sm mt-1">
                ₹
                {formatNumber(
                  property.type === "land" && activeSelectedPlot
                    ? activeSelectedPlot.pricePerSqFt
                    : property.pricePerSqFt
                )}{" "}
                / sq.ft.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 text-xs">
              <span className="text-slate-400">Active Selection</span>
              <p className="font-bold text-[#E5B35C] text-sm mt-1 truncate">
                {selectedRef}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-10">
        {hasTourSelectionBanner && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-[#0F172A] text-white border border-[#C8923A]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#C8923A]/20 border border-[#C8923A]/50 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#E5B35C]" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#E5B35C] font-bold">
                  Pre-Selected from Interactive Tour
                </p>
                <h2 className="text-base sm:text-lg font-extrabold">
                  {selectedRef} — {formatCurrency(activePrice)}
                </h2>
                <p className="text-xs text-slate-300">
                  Your inquiry form and EMI calculator are pre-filled with this
                  selection. You can also click any other region directly on the
                  pictures below.
                </p>
              </div>
            </div>

            <Link
              href={`/tours/${property.slug}`}
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition"
            >
              <Play className="w-3.5 h-3.5 fill-current text-[#E5B35C]" />
              Re-open Interactive Tour
            </Link>
          </motion.div>
        )}

        {/* MAIN TWO-COLUMN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            {property.type === "land" ? (
              /* LAND CUSTOM PAGE: IN-IMAGE INTERACTIVE PLOT SELECTION DIRECTLY ON UPLOADED PICTURES */
              <div className="space-y-6">
                <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#A97624]">
                        <MousePointerClick className="w-3.5 h-3.5" />
                        Interactive In-Picture Plot Selection
                      </span>
                      <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                        Click Any Plot Directly on the Land Pictures
                      </h2>
                      <p className="text-xs text-slate-500">
                        Hover any parcel box for live dimensions &amp; pricing,
                        or click to highlight and pre-fill your site-visit
                        request.
                      </p>
                    </div>

                    {/* Live Availability Color Key */}
                    <div className="flex items-center gap-3.5 px-3.5 py-2 rounded-full bg-slate-950 text-white text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                        Available
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                        Reserved
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                        Sold
                      </span>
                    </div>
                  </div>

                  {/* Render Each Uploaded Land Picture with Its Clickable SVG/HTML Plot Regions */}
                  <div className="space-y-6">
                    {interactiveLandPictures.map((pic, picIdx) => {
                      const defaultImgUrl =
                        property.landOverheadImageUrl || property.baseMapUrl;
                      const plotsOnThisPic = property.landPlots.filter((pl) => {
                        const target = pl.targetImageUrl || defaultImgUrl;
                        if (target === pic.url) return true;
                        if (
                          picIdx === 0 &&
                          !interactiveLandPictures.some((g) => g.url === target)
                        ) {
                          return true;
                        }
                        return false;
                      });

                      return (
                        <div
                          key={pic.id}
                          className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                            <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                              {pic.caption ||
                                `Interactive Land Picture ${picIdx + 1}`}
                            </p>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {plotsOnThisPic.filter(
                                (p) => p.status === "available"
                              ).length}{" "}
                              of {plotsOnThisPic.length} plots available on this
                              view
                            </span>
                          </div>

                          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-300 shadow-md select-none">
                            <img
                              src={pic.url}
                              alt={pic.caption || property.title}
                              className="w-full h-full object-cover"
                            />

                            {/* SVG Polygon / Vector Outline Layer for Crisp Architectural Parcel Framing */}
                            <svg
                              viewBox="0 0 100 100"
                              preserveAspectRatio="none"
                              className="absolute inset-0 w-full h-full pointer-events-none z-10"
                            >
                              {plotsOnThisPic.map((pl) => {
                                const isSelected =
                                  activeSelectedPlot?.id === pl.id;
                                const stroke =
                                  pl.status === "available"
                                    ? "#34d399"
                                    : pl.status === "reserved"
                                    ? "#fbbf24"
                                    : "#fb7185";
                                return (
                                  <rect
                                    key={`svg-${pl.id}`}
                                    x={pl.xPercent}
                                    y={pl.yPercent}
                                    width={pl.widthPercent}
                                    height={pl.heightPercent}
                                    rx={0.8}
                                    fill="none"
                                    stroke={isSelected ? "#ffffff" : stroke}
                                    strokeWidth={isSelected ? 0.65 : 0.35}
                                    strokeDasharray={
                                      pl.status === "sold" ? "1.2 0.8" : "none"
                                    }
                                  />
                                );
                              })}
                            </svg>

                            {/* Interactive HTML Plot Overlays + Floating Hover Tooltips */}
                            {plotsOnThisPic.map((pl) => {
                              const isSelected =
                                activeSelectedPlot?.id === pl.id;
                              const isHovered = hoveredPlotId === pl.id;
                              const colorClasses =
                                pl.status === "available"
                                  ? "bg-emerald-500/40 hover:bg-emerald-500/65 border-emerald-300 text-white"
                                  : pl.status === "reserved"
                                  ? "bg-amber-400/50 hover:bg-amber-400/75 border-amber-200 text-slate-950"
                                  : "bg-rose-500/45 hover:bg-rose-500/65 border-rose-300 text-white";

                              const tooltipBelow = pl.yPercent < 28;

                              return (
                                <div
                                  key={pl.id}
                                  style={{
                                    left: `${pl.xPercent}%`,
                                    top: `${pl.yPercent}%`,
                                    width: `${pl.widthPercent}%`,
                                    height: `${pl.heightPercent}%`,
                                  }}
                                  className={`absolute ${
                                    isHovered || isSelected ? "z-30" : "z-20"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onMouseEnter={() => setHoveredPlotId(pl.id)}
                                    onMouseLeave={() =>
                                      setHoveredPlotId((prev) =>
                                        prev === pl.id ? null : prev
                                      )
                                    }
                                    onFocus={() => setHoveredPlotId(pl.id)}
                                    onBlur={() =>
                                      setHoveredPlotId((prev) =>
                                        prev === pl.id ? null : prev
                                      )
                                    }
                                    onClick={() => handleSelectPlotOnPicture(pl)}
                                    aria-label={`Select ${pl.label} (${statusLabel(
                                      pl.status
                                    )})`}
                                    className={`w-full h-full rounded-md border-2 flex flex-col items-center justify-center transition-all cursor-pointer backdrop-blur-[1px] ${colorClasses} ${
                                      isSelected
                                        ? "ring-4 ring-white shadow-xl scale-[1.04]"
                                        : "shadow-sm"
                                    }`}
                                  >
                                    <span className="text-[10px] sm:text-xs font-extrabold tracking-tight drop-shadow">
                                      {pl.plotNumber}
                                    </span>
                                    <span className="hidden sm:block text-[9px] font-bold opacity-95">
                                      {pl.areaSqFt} ft²
                                    </span>
                                  </button>

                                  {/* Floating Sleek Tooltip on Hover */}
                                  {isHovered && (
                                    <div
                                      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 ${
                                        tooltipBelow
                                          ? "top-full mt-2"
                                          : "bottom-full mb-2"
                                      } w-56 rounded-2xl bg-slate-950/95 backdrop-blur-xl text-white border border-white/20 p-3 shadow-2xl text-[11px] space-y-1.5 z-40`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-extrabold text-xs text-white">
                                          Plot {pl.plotNumber}
                                        </span>
                                        <span
                                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${statusColorClasses(
                                            pl.status
                                          )}`}
                                        >
                                          {statusLabel(pl.status)}
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-1 text-slate-300 pt-0.5 border-t border-white/10">
                                        <span>
                                          Area:{" "}
                                          <strong className="text-white">
                                            {formatNumber(pl.areaSqFt)} ft²
                                          </strong>
                                        </span>
                                        <span>
                                          Facing:{" "}
                                          <strong className="text-white">
                                            {pl.facing}
                                          </strong>
                                        </span>
                                        <span className="col-span-2">
                                          Price:{" "}
                                          <strong className="text-[#E5B35C]">
                                            {formatCurrency(pl.totalPrice)}
                                          </strong>{" "}
                                          (₹{formatNumber(pl.pricePerSqFt)}/ft²)
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Active Selected Plot Detail Specs Card (Synced on In-Picture Click) */}
                  {activeSelectedPlot && (
                    <div className="rounded-2xl bg-[#0F172A] text-white border border-[#C8923A]/50 p-5 space-y-4 shadow-lg">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#E5B35C]">
                            Active Selected Parcel
                          </span>
                          <div className="flex flex-wrap items-center gap-2.5 mt-1">
                            <h3 className="text-xl font-extrabold">
                              Plot {activeSelectedPlot.plotNumber}
                            </h3>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold border ${statusColorClasses(
                                activeSelectedPlot.status
                              )}`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${statusDotColor(
                                  activeSelectedPlot.status
                                )}`}
                              />
                              {statusLabel(activeSelectedPlot.status)}
                            </span>
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400">
                            Total Parcel Value
                          </p>
                          <p className="text-2xl font-extrabold text-[#E5B35C]">
                            {formatCurrency(activeSelectedPlot.totalPrice)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10">
                          <span className="text-slate-400 block text-[11px]">
                            Dimensions
                          </span>
                          <strong className="text-white">
                            {activeSelectedPlot.dimensions}
                          </strong>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10">
                          <span className="text-slate-400 block text-[11px]">
                            Plot Area
                          </span>
                          <strong className="text-white">
                            {formatNumber(activeSelectedPlot.areaSqFt)} sq.ft.
                          </strong>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10">
                          <span className="text-slate-400 block text-[11px]">
                            Rate / sq.ft.
                          </span>
                          <strong className="text-white">
                            ₹{formatNumber(activeSelectedPlot.pricePerSqFt)}
                          </strong>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.06] border border-white/10">
                          <span className="text-slate-400 block text-[11px]">
                            Facing
                          </span>
                          <strong className="text-white">
                            {activeSelectedPlot.facing}
                          </strong>
                        </div>
                      </div>

                      {activeSelectedPlot.description && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {activeSelectedPlot.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="text-[11px] text-[#F3CA7E]">
                          Plot <strong>{activeSelectedPlot.plotNumber}</strong>{" "}
                          is pre-filled in the inquiry &amp; site-visit form.
                        </span>
                        <a
                          href="#property-inquiry-section"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs font-extrabold transition"
                        >
                          Book Site Visit for Plot{" "}
                          {activeSelectedPlot.plotNumber} →
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* APARTMENT CUSTOM PAGE: PHOTO GALLERY + FLOOR/ROOM SELECTOR */
              <>
                <div className="rounded-3xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                  <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                    <img
                      src={
                        apartmentGalleryPhotos[activeGalleryIdx]?.src ||
                        property.heroMediaUrl
                      }
                      alt={
                        apartmentGalleryPhotos[activeGalleryIdx]?.caption ||
                        property.title
                      }
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-3 left-3 px-3.5 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md text-xs font-bold text-white border border-white/15">
                      {apartmentGalleryPhotos[activeGalleryIdx]?.caption}
                    </div>
                  </div>

                  {apartmentGalleryPhotos.length > 1 && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                      {apartmentGalleryPhotos.map((ph, idx) => (
                        <button
                          key={ph.src}
                          type="button"
                          onClick={() => setActiveGalleryIdx(idx)}
                          className={`relative h-16 rounded-xl overflow-hidden border-2 transition ${
                            idx === activeGalleryIdx
                              ? "border-[#C8923A] ring-2 ring-[#C8923A]/40"
                              : "border-transparent opacity-75 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={ph.src}
                            alt={ph.caption}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        Available Floors &amp; Rooms
                      </h2>
                      <p className="text-xs text-slate-500">
                        Select any room to pre-fill your viewing request, or
                        open the full Cutaway Interactive Tour.
                      </p>
                    </div>
                    {property.interactiveTourEnabled && (
                      <Link
                        href={`/tours/${property.slug}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C8923A] text-slate-950 text-xs font-extrabold"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Full Interactive Tour
                      </Link>
                    )}
                  </div>

                  <div className="space-y-3">
                    {property.floors.slice(0, 3).map((fl) => (
                      <div
                        key={fl.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2"
                      >
                        <p className="text-xs font-extrabold text-slate-800">
                          {fl.label}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {fl.rooms.map((rm) => {
                            const refStr = `Floor ${fl.floorNumber} — ${rm.roomName} (${rm.unitNumber})`;
                            const active = selectedRef === refStr;
                            return (
                              <button
                                key={rm.id}
                                type="button"
                                onClick={() => {
                                  setSelectedRef(refStr);
                                  setActivePrice(rm.price);
                                }}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                                  active
                                    ? "bg-[#0F172A] text-[#E5B35C] border-[#C8923A]"
                                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${statusDotColor(
                                    rm.status
                                  )}`}
                                />
                                <span>
                                  {rm.roomName} ({rm.dimensions})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Architectural Overview, Amenities & Landmarks */}
            <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-xs space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Architectural Overview
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">
                  {property.description}
                </p>
              </div>

              {property.amenities.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Amenities &amp; Infrastructure
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {property.amenities.map((am, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-medium text-slate-800"
                      >
                        <Check className="w-3.5 h-3.5 text-[#C8923A] shrink-0" />
                        <span>{am}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {property.landmarks.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Nearby Landmarks &amp; Connectivity
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {property.landmarks.map((lm, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <span className="flex items-center gap-2 font-medium text-slate-700">
                          <Navigation className="w-3.5 h-3.5 text-[#C8923A]" />
                          {lm.label}
                        </span>
                        <span className="font-bold text-[#0F172A]">
                          {lm.distance}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div id="property-inquiry-section" className="lg:col-span-4 space-y-6">
            <EmiCalculator basePrice={activePrice} />

            <InquiryForm
              propertyId={property.id}
              propertyTitle={property.title}
              selectedRef={selectedRef}
              defaultInterest={property.type}
              heading="Book Site Visit / Inquire"
              subheading="Automatically pre-filled with your selected plot or unit."
              ctaLabel="Confirm Priority Inquiry"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
