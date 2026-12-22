"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  motion,
  useScroll,
  useMotionValueEvent,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { LandPlotItemDTO } from "@/lib/types";
import { formatCurrency, statusLabel } from "@/lib/format";

interface LandScrollPlotTourProps {
  propertySlug: string;
  propertyTitle: string;
  scrollVideoUrl?: string | null;
  overheadImageUrl: string;
  plots: LandPlotItemDTO[];
}

export function LandScrollPlotTour({
  propertySlug,
  propertyTitle,
  scrollVideoUrl,
  overheadImageUrl,
  plots,
}: LandScrollPlotTourProps) {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetTimeRef = useRef<number>(0);

  const [blobVideoSrc, setBlobVideoSrc] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [settledOverhead, setSettledOverhead] = useState<boolean>(false);
  const [hoveredPlot, setHoveredPlot] = useState<LandPlotItemDTO | null>(null);

  const effectiveVideoUrl = scrollVideoUrl || "/media/aurelia-showcase.mp4";

  // Preload video as local ObjectURL blob for silky-smooth frame scrubbing
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    fetch(effectiveVideoUrl)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobVideoSrc(objectUrl);
      })
      .catch(() => {
        // fallback directly to effectiveVideoUrl
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [effectiveVideoUrl]);

  // Smooth requestAnimationFrame video.currentTime scrubber
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (vid && vid.readyState >= 2 && Number.isFinite(vid.duration) && vid.duration > 0) {
        const diff = targetTimeRef.current - vid.currentTime;
        if (Math.abs(diff) > 0.02) {
          vid.currentTime += diff * 0.28;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const pct = Math.max(0, Math.min(1, latest));
    setProgress(pct);

    const vid = videoRef.current;
    if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
      // Scrub video across 0% -> 90% of scroll track; final 10% settles into overhead land map
      const videoRatio = Math.min(1, pct / 0.9);
      targetTimeRef.current = videoRatio * Math.max(0, vid.duration - 0.08);
    }

    if (pct >= 0.93) {
      setSettledOverhead(true);
    } else if (pct < 0.86) {
      setSettledOverhead(false);
    }
  });

  const flyoverCaption =
    progress < 0.35
      ? "High-Altitude Corridor Approach"
      : progress < 0.72
      ? "Descending Over Master Boulevard & Landscaped Greens"
      : "Aligning High-Altitude Parcel Grid";

  const handlePlotClick = (plot: LandPlotItemDTO) => {
    router.push(
      `/properties/${propertySlug}?plot=${encodeURIComponent(plot.plotNumber)}`
    );
  };

  const skipToOverhead = () => {
    setSettledOverhead(true);
    if (trackRef.current) {
      window.scrollTo({
        top:
          trackRef.current.offsetTop +
          trackRef.current.offsetHeight -
          window.innerHeight,
        behavior: "smooth",
      });
    }
  };

  const replayFlyover = () => {
    setSettledOverhead(false);
    if (trackRef.current) {
      window.scrollTo({ top: trackRef.current.offsetTop, behavior: "smooth" });
    }
  };

  return (
    <div ref={trackRef} className="relative h-[300vh] w-full bg-[#040812]">
      {/* Pinned Full-Viewport Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#040812] select-none">
        {/* STAGE 1: SCROLL-SCRUBBED FLYOVER VIDEO */}
        <motion.div
          animate={{
            opacity: settledOverhead ? 0 : 1,
            scale: settledOverhead ? 1.06 : 1,
          }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className={`absolute inset-0 z-10 ${
            settledOverhead ? "pointer-events-none" : ""
          }`}
        >
          <video
            ref={videoRef}
            src={blobVideoSrc || effectiveVideoUrl}
            muted
            playsInline
            preload="auto"
            poster={overheadImageUrl}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040812]/85 via-transparent to-[#040812]/55" />

          {/* Top Bar */}
          <div className="absolute top-20 left-4 right-4 sm:left-8 sm:right-8 flex items-center justify-between gap-3">
            <Link
              href={`/properties/${propertySlug}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950/75 hover:bg-slate-900 backdrop-blur-md border border-white/15 text-xs font-semibold text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {propertyTitle} Details
            </Link>

            <button
              type="button"
              onClick={skipToOverhead}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs font-bold text-white transition"
            >
              Skip to Overhead Plot Map →
            </button>
          </div>

          {/* Subtle Scroll Descent Progress Overlay */}
          <div className="absolute bottom-10 inset-x-4 sm:inset-x-12 max-w-xl mx-auto text-center space-y-3 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E5B35C]">
              {flyoverCaption}
            </p>
            <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
              <div
                style={{ width: `${Math.min(100, Math.round((progress / 0.93) * 100))}%` }}
                className="h-full bg-gradient-to-r from-[#C8923A] to-[#F5D38E] transition-all duration-75"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-300">
              <span>Scroll down to descend onto the parcel layout</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#E5B35C] animate-bounce" />
            </div>
          </div>
        </motion.div>

        {/* STAGE 2: CLEAN, UNCLUTTERED HIGH-ALTITUDE OVERHEAD LAND VIEW */}
        <motion.div
          animate={{
            opacity: settledOverhead ? 1 : 0,
            scale: settledOverhead ? 1 : 0.96,
          }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className={`absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-6 bg-[#040812] ${
            settledOverhead ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          {/* Minimal Floating Top Strip (No Noisy Sidebars) */}
          <div className="pt-14 sm:pt-14 flex flex-wrap items-center justify-between gap-3 px-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={replayFlyover}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#E5B35C]" />
                Replay Flyover
              </button>
              <h1 className="text-sm sm:text-base font-extrabold text-white">
                {propertyTitle} — Select Any Plot
              </h1>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-bold text-slate-200 bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Reserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Sold
              </span>
            </div>
          </div>

          {/* Uncluttered Edge-to-Edge High-Altitude Land Canvas */}
          <div className="relative flex-1 my-3 w-full max-w-6xl mx-auto rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-slate-900">
            <img
              src={overheadImageUrl}
              alt={`${propertyTitle} High-Altitude Master Layout`}
              className="w-full h-full object-cover"
            />

            {/* Live Color-Coded Clickable Plot Overlays */}
            {(plots.some((p) => p.targetImageUrl === overheadImageUrl)
              ? plots.filter((p) => p.targetImageUrl === overheadImageUrl)
              : plots
            ).map((plot) => {
              const isHovered = hoveredPlot?.id === plot.id;
              const statusColors =
                plot.status === "available"
                  ? "bg-emerald-500/45 border-emerald-200 hover:bg-emerald-500/70 text-white"
                  : plot.status === "reserved"
                  ? "bg-amber-400/55 border-amber-200 hover:bg-amber-400/80 text-slate-950"
                  : "bg-rose-500/55 border-rose-200 hover:bg-rose-500/75 text-white";

              return (
                <div
                  key={plot.id}
                  style={{
                    left: `${plot.xPercent}%`,
                    top: `${plot.yPercent}%`,
                    width: `${plot.widthPercent}%`,
                    height: `${plot.heightPercent}%`,
                  }}
                  className="absolute"
                >
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredPlot(plot)}
                    onMouseLeave={() => setHoveredPlot(null)}
                    onFocus={() => setHoveredPlot(plot)}
                    onClick={() => handlePlotClick(plot)}
                    className={`w-full h-full rounded-lg border-2 flex flex-col items-center justify-center text-[11px] sm:text-xs font-extrabold transition-all shadow-md ${statusColors} ${
                      isHovered ? "scale-105 ring-4 ring-white z-30" : "z-10"
                    }`}
                  >
                    <span>{plot.plotNumber}</span>
                  </button>

                  {/* Minimal Hover Tooltip */}
                  {isHovered && (
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-40 pointer-events-none whitespace-nowrap rounded-xl bg-slate-950/95 backdrop-blur-md border border-[#C8923A]/60 px-3 py-2 text-white shadow-2xl">
                      <p className="text-xs font-extrabold text-[#F3CA7E] flex items-center gap-1.5">
                        <span>{plot.label}</span>
                        <span>·</span>
                        <span>{statusLabel(plot.status)}</span>
                      </p>
                      <p className="text-[11px] text-slate-200 mt-0.5">
                        {plot.areaSqFt} sq.ft. ({plot.dimensions}) ·{" "}
                        <strong>{formatCurrency(plot.totalPrice)}</strong>
                      </p>
                      <p className="text-[10px] text-emerald-300 mt-0.5 flex items-center gap-0.5">
                        Click to open property page <ArrowUpRight className="w-3 h-3" />
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-center text-[11px] text-slate-400 pb-1">
            Click any parcel to open its custom property page with Plot # pre-selected
          </div>
        </motion.div>
      </div>
    </div>
  );
}
