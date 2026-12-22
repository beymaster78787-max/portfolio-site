"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Heart,
  GitCompareArrows,
  X,
  RotateCcw,
  Search,
  Play,
} from "lucide-react";
import { PropertyDTO } from "@/lib/types";
import { PropertyCard } from "@/components/ui/PropertyCard";
import {
  formatCurrency,
  formatNumber,
  statusColorClasses,
  statusLabel,
} from "@/lib/format";

export function ListingsDirectoryClient({
  properties,
}: {
  properties: PropertyDTO[];
}) {
  const searchParams = useSearchParams();

  const [category, setCategory] = useState<"all" | "apartment" | "land">(
    (searchParams.get("type") as "apartment" | "land") || "all"
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [maxPriceCr, setMaxPriceCr] = useState(
    Number(searchParams.get("maxCr") || 3.5)
  );
  const [minArea, setMinArea] = useState(1000);
  const [areaDisplayUnit, setAreaDisplayUnit] = useState<
    "sqft" | "cents" | "acres"
  >("sqft");
  const [bhkFilter, setBhkFilter] = useState<string>("all");
  const [facingFilter, setFacingFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get("status") || "all"
  );
  const [onlyFavorites, setOnlyFavorites] = useState(
    searchParams.get("shortlist") === "1"
  );

  const [favorites, setFavorites] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  useEffect(() => {
    const t = searchParams.get("type");
    if (t === "apartment" || t === "land") setCategory(t);
    else if (!t) setCategory("all");
    if (searchParams.get("shortlist") === "1") setOnlyFavorites(true);
  }, [searchParams]);

  useEffect(() => {
    try {
      const f = localStorage.getItem("aurelia_favorites");
      const c = localStorage.getItem("aurelia_compare");
      if (f) setFavorites(JSON.parse(f));
      if (c) setCompareIds(JSON.parse(c));
    } catch {
      // ignore
    }
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem("aurelia_favorites", JSON.stringify(next));
        window.dispatchEvent(new Event("aurelia-storage-update"));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      let next: string[];
      if (prev.includes(id)) {
        next = prev.filter((x) => x !== id);
      } else {
        next = prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id];
      }
      try {
        localStorage.setItem("aurelia_compare", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (category !== "all" && p.type !== category) return false;
      if (onlyFavorites && !favorites.includes(p.id)) return false;
      if (p.price > maxPriceCr * 10000000) return false;
      if (p.areaSqFt < minArea) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (
        facingFilter !== "all" &&
        !p.facing.toLowerCase().includes(facingFilter.toLowerCase())
      ) {
        return false;
      }
      if (bhkFilter !== "all" && p.type === "apartment") {
        if (String(p.bhk) !== bhkFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.title} ${p.location} ${p.city} ${p.tagline}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    properties,
    category,
    onlyFavorites,
    favorites,
    maxPriceCr,
    minArea,
    statusFilter,
    facingFilter,
    bhkFilter,
    searchQuery,
  ]);

  const comparedProperties = properties.filter((p) =>
    compareIds.includes(p.id)
  );

  const convertAreaLabel = (sqft: number) => {
    if (areaDisplayUnit === "cents") return `${(sqft / 435.6).toFixed(2)} cents`;
    if (areaDisplayUnit === "acres") return `${(sqft / 43560).toFixed(3)} acres`;
    return `${formatNumber(sqft)} sq.ft.`;
  };

  const resetFilters = () => {
    setCategory("all");
    setSearchQuery("");
    setMaxPriceCr(3.5);
    setMinArea(1000);
    setBhkFilter("all");
    setFacingFilter("all");
    setStatusFilter("all");
    setOnlyFavorites(false);
  };

  return (
    <div className="min-h-screen arch-grid-bg pb-24">
      <div className="bg-[#0F172A] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-2">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#E5B35C]">
            Apartments & Plotted Land Directory
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            Explore Verified Properties & Interactive Tours
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Filter by budget, size, facing, or BHK — shortlist favorites and
            compare up to 3 properties side by side.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
            {(
              [
                { id: "all", label: "All Properties" },
                { id: "apartment", label: "Apartments" },
                { id: "land", label: "Land / Plots" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  category === tab.id
                    ? "bg-[#0F172A] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                onlyFavorites
                  ? "bg-rose-500 text-white border-rose-500"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  onlyFavorites ? "fill-current" : "text-rose-500"
                }`}
              />
              Shortlisted ({favorites.length})
            </button>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0F172A] text-white hover:bg-slate-800 transition"
              >
                <GitCompareArrows className="w-3.5 h-3.5 text-[#E5B35C]" />
                Compare ({compareIds.length}/3)
              </button>
            )}
          </div>
        </div>

        {/* Multi-Dimensional Filter Panel */}
        <div className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Location or Name
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search corridor, project..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#C8923A]"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                <span>Max Price</span>
                <span className="text-slate-900">₹{maxPriceCr.toFixed(1)} Cr</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={4.0}
                step={0.1}
                value={maxPriceCr}
                onChange={(e) => setMaxPriceCr(Number(e.target.value))}
                className="w-full accent-[#C8923A] mt-2"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                <span>Min Area</span>
                <span className="text-slate-900">{convertAreaLabel(minArea)}</span>
              </div>
              <input
                type="range"
                min={800}
                max={2500}
                step={100}
                value={minArea}
                onChange={(e) => setMinArea(Number(e.target.value))}
                className="w-full accent-[#C8923A] mt-2"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Facing Direction
              </label>
              <select
                value={facingFilter}
                onChange={(e) => setFacingFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#C8923A]"
              >
                <option value="all">Any Facing</option>
                <option value="East">East</option>
                <option value="West">West</option>
                <option value="North">North</option>
                <option value="South">South</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Availability
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#C8923A]"
              >
                <option value="all">All Status</option>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              {category !== "land" && (
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Apartment BHK:</span>
                  {["all", "2", "3", "4"].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBhkFilter(b)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition ${
                        bhkFilter === b
                          ? "bg-[#0F172A] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {b === "all" ? "Any" : `${b} BHK`}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Area Unit:</span>
                {(["sqft", "cents", "acres"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setAreaDisplayUnit(u)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition ${
                      areaDisplayUnit === u
                        ? "bg-[#C8923A]/20 text-[#8F6319]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {u === "sqft" ? "sq.ft." : u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-500">
                Showing <strong>{filtered.length}</strong> of {properties.length} properties
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center space-y-3">
            <p className="text-base font-bold text-slate-800">
              No properties match your active filters
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {filtered.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                isFavorite={favorites.includes(prop.id)}
                isCompared={compareIds.includes(prop.id)}
                onToggleFavorite={toggleFavorite}
                onToggleCompare={toggleCompare}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Compare Bar */}
      {comparedProperties.length > 0 && (
        <div className="fixed bottom-5 left-4 right-24 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-40 rounded-2xl bg-slate-950/95 backdrop-blur-xl text-white border border-[#C8923A]/50 px-4 py-3 shadow-2xl flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <GitCompareArrows className="w-4 h-4 text-[#E5B35C]" />
            <span>
              <strong>{comparedProperties.length}</strong> selected for comparison
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCompareModalOpen(true)}
            disabled={comparedProperties.length < 2}
            className="px-3.5 py-1.5 rounded-xl bg-[#C8923A] disabled:opacity-40 text-slate-950 font-bold text-xs transition"
          >
            {comparedProperties.length < 2
              ? "Select 1 more"
              : "Compare Side-by-Side"}
          </button>
          <button
            type="button"
            onClick={() => {
              setCompareIds([]);
              localStorage.removeItem("aurelia_compare");
            }}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Clear comparison"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[88vh] overflow-auto border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Side-by-Side Property Comparison
                </h3>
                <p className="text-xs text-slate-500">
                  Comparing {comparedProperties.length} shortlisted developments
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 text-slate-400 font-semibold w-36">
                      Specification
                    </th>
                    {comparedProperties.map((cp) => (
                      <th key={cp.id} className="py-3 px-4 min-w-[200px]">
                        <img
                          src={cp.heroMediaUrl}
                          alt={cp.title}
                          className="w-full h-28 object-cover rounded-xl mb-2"
                        />
                        <p className="text-sm font-bold text-slate-900">{cp.title}</p>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {cp.location}, {cp.city}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">Category</td>
                    {comparedProperties.map((cp) => (
                      <td key={cp.id} className="py-3 px-4 font-semibold text-slate-900">
                        {cp.type === "apartment" ? "Apartment Tower" : "Plotted Land"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">Starting Price</td>
                    {comparedProperties.map((cp) => (
                      <td key={cp.id} className="py-3 px-4 font-bold text-[#A97624] text-sm">
                        {formatCurrency(cp.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">Area</td>
                    {comparedProperties.map((cp) => (
                      <td key={cp.id} className="py-3 px-4 text-slate-800">
                        {convertAreaLabel(cp.areaSqFt)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">Facing</td>
                    {comparedProperties.map((cp) => (
                      <td key={cp.id} className="py-3 px-4 text-slate-800">
                        {cp.facing}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">Status</td>
                    {comparedProperties.map((cp) => (
                      <td key={cp.id} className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md border font-semibold ${statusColorClasses(
                            cp.status
                          )}`}
                        >
                          {statusLabel(cp.status)}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-500">Interactive Tour</td>
                    {comparedProperties.map((cp) => (
                      <td key={cp.id} className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            href={`/tours/${cp.slug}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#C8923A] text-slate-950 font-bold hover:bg-[#d9a248] transition"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            Interactive Tour
                          </Link>
                          <Link
                            href={`/properties/${cp.slug}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-900 font-semibold hover:bg-slate-50 transition"
                          >
                            Custom Page
                          </Link>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
