"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Play,
  ArrowUpRight,
  Heart,
  MapPin,
  Maximize2,
  Compass,
  Layers,
  GitCompareArrows,
} from "lucide-react";
import { PropertyDTO } from "@/lib/types";
import { formatCurrency, formatNumber } from "@/lib/format";

interface PropertyCardProps {
  property: PropertyDTO;
  isFavorite?: boolean;
  isCompared?: boolean;
  onToggleFavorite?: (id: string) => void;
  onToggleCompare?: (id: string) => void;
}

export function PropertyCard({
  property,
  isFavorite = false,
  isCompared = false,
  onToggleFavorite,
  onToggleCompare,
}: PropertyCardProps) {
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const customPageHref = `/properties/${property.slug}`;
  const interactiveTourHref = property.interactiveTourEnabled
    ? `/tours/${property.slug}`
    : customPageHref;

  const availableCount =
    property.type === "land" && property.landPlots.length > 0
      ? property.landPlots.filter((p) => p.status === "available").length
      : property.type === "apartment" && property.floors.length > 0
      ? property.floors.filter((f) => f.status === "available").length
      : property.hotspots.filter((h) => h.status === "available").length;

  const totalCount =
    property.type === "land" && property.landPlots.length > 0
      ? property.landPlots.length
      : property.type === "apartment" && property.floors.length > 0
      ? property.floors.length
      : property.hotspots.length;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: -(py - 0.5) * 5,
      ry: (px - 0.5) * 6,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() =>
        setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })
      }
      style={{
        transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(${
          tilt.active ? "-4px" : "0px"
        })`,
        transition: tilt.active
          ? "transform 90ms ease-out"
          : "transform 360ms ease-out",
      }}
      className="group relative rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:shadow-2xl hover:border-[#C8923A]/60 overflow-hidden flex flex-col will-change-transform"
    >
      {tilt.active && (
        <div
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(200,146,58,0.11), transparent 55%)`,
          }}
          className="absolute inset-0 pointer-events-none z-10"
        />
      )}

      {/* Clicking Card Image / Title Navigates to Custom Property Page */}
      <Link
        href={customPageHref}
        className="relative h-64 overflow-hidden bg-slate-900 block"
      >
        <img
          src={property.heroMediaUrl}
          alt={property.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/25 to-transparent" />

        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white z-20">
          <div>
            <p className="text-xs text-slate-300 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#E5B35C]" />
              {property.location}, {property.city}
            </p>
            <h3 className="text-xl font-extrabold tracking-tight mt-0.5">
              {property.title}
            </h3>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-slate-300">
              Starting From
            </p>
            <p className="text-xl font-extrabold text-[#E5B35C]">
              {formatCurrency(property.price)}
            </p>
          </div>
        </div>
      </Link>

      {(onToggleFavorite || onToggleCompare) && (
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-30">
          {onToggleCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleCompare(property.id);
              }}
              title="Compare property"
              className={`p-2 rounded-xl backdrop-blur-md border transition ${
                isCompared
                  ? "bg-[#C8923A] text-slate-950 border-[#C8923A]"
                  : "bg-slate-950/70 text-white border-white/15 hover:bg-slate-950"
              }`}
            >
              <GitCompareArrows className="w-4 h-4" />
            </button>
          )}
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleFavorite(property.id);
              }}
              title="Save to shortlist"
              className={`p-2 rounded-xl backdrop-blur-md border transition ${
                isFavorite
                  ? "bg-rose-500 text-white border-rose-500"
                  : "bg-slate-950/70 text-white border-white/15 hover:bg-slate-950"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`}
              />
            </button>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4 relative z-20">
        <p className="text-xs sm:text-[13px] text-slate-600 line-clamp-2 leading-relaxed">
          {property.tagline}
        </p>

        <div className="grid grid-cols-3 gap-2 py-3 px-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
          <div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1">
              <Maximize2 className="w-3 h-3" /> Area
            </p>
            <p className="font-bold text-slate-800 mt-0.5">
              {formatNumber(property.areaSqFt)} sq.ft.
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1">
              <Compass className="w-3 h-3" /> Facing
            </p>
            <p className="font-bold text-slate-800 mt-0.5">{property.facing}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1">
              <Layers className="w-3 h-3" />{" "}
              {property.type === "apartment" ? "Residences" : "Plots"}
            </p>
            <p className="font-bold text-slate-800 mt-0.5">
              {property.type === "apartment"
                ? `${property.bhk || 3} BHK`
                : `${availableCount}/${totalCount} Open`}
            </p>
          </div>
        </div>

        {/* TWO SEPARATE, CLEARLY LABELED ACTION BUTTONS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <Link
            href={interactiveTourHref}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs font-extrabold transition shadow-sm"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Interactive Tour</span>
          </Link>

          <Link
            href={customPageHref}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 hover:border-slate-900 text-xs font-bold transition"
          >
            <span>View Custom Page</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
