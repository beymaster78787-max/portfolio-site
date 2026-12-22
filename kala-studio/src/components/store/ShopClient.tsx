'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Columns2, LayoutGrid, SlidersHorizontal, X } from 'lucide-react';
import {
  ALL_SIZES,
  DEFAULT_FABRICS,
  DEFAULT_LENGTHS,
  DEFAULT_OCCASIONS,
  DEFAULT_SILHOUETTES,
  Product,
  SizeCode,
  StoreSettings,
} from '@/lib/types';
import { ProductCard } from './ProductCard';

interface ShopClientProps {
  products: Product[];
  settings: StoreSettings;
}

export function ShopClient({ products, settings }: ShopClientProps) {
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<'grid' | 'lookbook'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [onlyNew, setOnlyNew] = useState(false);
  const [selectedSilhouette, setSelectedSilhouette] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<SizeCode | ''>('');
  const [selectedFabric, setSelectedFabric] = useState<string>('');
  const [selectedOccasion, setSelectedOccasion] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedLength, setSelectedLength] = useState<string>('');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-asc' | 'price-desc'>('featured');

  useEffect(() => {
    const sil = searchParams.get('silhouette') || '';
    const occ = searchParams.get('occasion') || '';
    const filter = searchParams.get('filter') || '';
    setSelectedSilhouette(sil);
    setSelectedOccasion(occ);
    setOnlyNew(filter === 'new');
  }, [searchParams]);

  const SILHOUETTES = useMemo(() => {
    const s = new Set<string>(DEFAULT_SILHOUETTES);
    settings.silhouettes.forEach((x) => x.visible && x.name && s.add(x.name));
    products.forEach((p) => p.silhouette && s.add(p.silhouette));
    return Array.from(s);
  }, [products, settings.silhouettes]);

  const FABRICS = useMemo(() => {
    const s = new Set<string>(DEFAULT_FABRICS);
    products.forEach((p) => p.fabricCategory && s.add(p.fabricCategory));
    return Array.from(s);
  }, [products]);

  const OCCASIONS = useMemo(() => {
    const s = new Set<string>(DEFAULT_OCCASIONS);
    products.forEach((p) => p.occasion && s.add(p.occasion));
    return Array.from(s);
  }, [products]);

  const LENGTHS = useMemo(() => {
    const s = new Set<string>(DEFAULT_LENGTHS);
    products.forEach((p) => p.length && s.add(p.length));
    return Array.from(s);
  }, [products]);

  const SIZES = useMemo(() => {
    const s = new Set<string>(ALL_SIZES);
    products.forEach((p) => p.sizes.forEach((sz) => sz.size && s.add(sz.size)));
    return Array.from(s);
  }, [products]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (!map.has(p.primaryColorName)) {
        map.set(p.primaryColorName, p.primaryColorHex);
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (onlyNew && !p.isNew) return false;
      if (selectedSilhouette && p.silhouette !== selectedSilhouette) return false;
      if (selectedFabric && p.fabricCategory !== selectedFabric) return false;
      if (selectedOccasion && p.occasion !== selectedOccasion) return false;
      if (selectedColor && p.primaryColorName !== selectedColor) return false;
      if (selectedLength && p.length !== selectedLength) return false;
      if (selectedSize) {
        const sizeRecord = p.sizes.find((s) => s.size === selectedSize);
        if (!sizeRecord || sizeRecord.stock <= 0) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.soldCount - a.soldCount);
    }
    return sorted;
  }, [
    products,
    onlyNew,
    selectedSilhouette,
    selectedFabric,
    selectedOccasion,
    selectedColor,
    selectedLength,
    selectedSize,
    sortBy,
  ]);

  const clearAllFilters = () => {
    setOnlyNew(false);
    setSelectedSilhouette('');
    setSelectedSize('');
    setSelectedFabric('');
    setSelectedOccasion('');
    setSelectedColor('');
    setSelectedLength('');
  };

  const activeFilterCount = [
    onlyNew,
    selectedSilhouette,
    selectedSize,
    selectedFabric,
    selectedOccasion,
    selectedColor,
    selectedLength,
  ].filter(Boolean).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
      {/* Editorial Header */}
      <div className="border-b border-[#E5E0D8] pb-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#6A635B]">
          {onlyNew ? 'New Arrivals' : 'Collection'}
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-editorial text-4xl font-normal text-[#1F1D1B] sm:text-5xl">
              {selectedSilhouette
                ? `${selectedSilhouette} Dresses`
                : selectedOccasion
                ? `${selectedOccasion} Edit`
                : onlyNew
                ? 'New Arrivals'
                : 'All Dresses'}
            </h1>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#6A635B]">
              Size filters display in-stock pieces only.
            </p>
          </div>

          {/* View Mode Toggle ("Grid View" vs "Editorial Lookbook View") */}
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="inline-flex border border-[#E5E0D8] bg-[#F2EEE8]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                    : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Grid View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('lookbook')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                  viewMode === 'lookbook'
                    ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                    : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>Editorial Lookbook</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Silhouette Quick Strip */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[#E5E0D8] py-4">
        <button
          type="button"
          onClick={() => setSelectedSilhouette('')}
          className={`whitespace-nowrap px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
            selectedSilhouette === ''
              ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
              : 'border-[#E5E0D8] text-[#1F1D1B] hover:border-[#1F1D1B]'
          }`}
        >
          All Silhouettes
        </button>
        {SILHOUETTES.map((sil) => (
          <button
            key={sil}
            type="button"
            onClick={() => setSelectedSilhouette(selectedSilhouette === sil ? '' : sil)}
            className={`whitespace-nowrap px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
              selectedSilhouette === sil
                ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                : 'border-[#E5E0D8] text-[#1F1D1B] hover:border-[#1F1D1B]'
            }`}
          >
            {sil}
          </button>
        ))}
      </div>

      {/* Filter & Sort Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] py-4">
        {/* Mobile Filter Trigger */}
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="inline-flex items-center gap-2 border border-[#1F1D1B] px-3.5 py-2 text-xs uppercase tracking-[0.14em] lg:hidden"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
        </button>

        {/* Desktop Inline High-Clarity Filters */}
        <div className="hidden lg:flex flex-wrap items-center gap-3">
          {/* Size (in-stock only) */}
          <div className="flex items-center gap-1 border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1">
            <span className="mr-1.5 text-[11px] uppercase tracking-[0.12em] text-[#6A635B]">
              In-Stock Size:
            </span>
            {SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
                className={`px-2 py-1 text-[11px] font-medium transition-colors ${
                  selectedSize === sz
                    ? 'bg-[#8C4A32] text-[#FAF8F5]'
                    : 'text-[#1F1D1B] hover:bg-[#F2EEE8]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Fabric */}
          <select
            value={selectedFabric}
            onChange={(e) => setSelectedFabric(e.target.value)}
            aria-label="Filter by fabric"
            className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
          >
            <option value="">Fabric: All</option>
            {FABRICS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          {/* Occasion */}
          <select
            value={selectedOccasion}
            onChange={(e) => setSelectedOccasion(e.target.value)}
            aria-label="Filter by occasion"
            className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
          >
            <option value="">Occasion: All</option>
            {OCCASIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>

          {/* Length */}
          <select
            value={selectedLength}
            onChange={(e) => setSelectedLength(e.target.value)}
            aria-label="Filter by length"
            className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
          >
            <option value="">Length: All</option>
            {LENGTHS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          {/* Color Swatches */}
          <div className="flex items-center gap-1.5 border border-[#E5E0D8] px-3 py-1.5">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#6A635B] mr-1">
              Shade:
            </span>
            {availableColors.map((col) => (
              <button
                key={col.name}
                type="button"
                title={col.name}
                onClick={() => setSelectedColor(selectedColor === col.name ? '' : col.name)}
                className={`h-4 w-4 border transition-transform ${
                  selectedColor === col.name
                    ? 'scale-110 border-[#1F1D1B] ring-2 ring-[#8C4A32]'
                    : 'border-[#1F1D1B]/30 hover:scale-105'
                }`}
                style={{ backgroundColor: col.hex }}
              />
            ))}
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-[#8C4A32] underline underline-offset-4 hover:text-[#1F1D1B]"
            >
              Reset ({activeFilterCount})
            </button>
          )}
        </div>

        {/* Count & Sort */}
        <div className="flex items-center gap-4 ml-auto">
          <span className="text-xs text-[#6A635B]">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'dress' : 'dresses'}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort dresses"
            className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid or Editorial Lookbook 2-Column View */}
      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-editorial text-3xl text-[#1F1D1B]">
            {products.length === 0
              ? 'No dresses published yet.'
              : 'No dresses match this exact filter combination.'}
          </p>
          <p className="mt-2 text-xs text-[#6A635B]">
            {products.length === 0
              ? 'Add dresses and stock from the /admin dashboard.'
              : 'Try clearing a filter to see available pieces.'}
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-6 border border-[#1F1D1B] px-6 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : viewMode === 'lookbook' ? (
        <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currencySymbol={settings.currencySymbol}
              variant="lookbook"
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currencySymbol={settings.currencySymbol}
              variant="grid"
            />
          ))}
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close filter drawer"
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-[#1F1D1B]/40"
          />
          <div className="relative z-10 flex h-full w-11/12 max-w-sm flex-col justify-between bg-[#FAF8F5] p-6 overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
                <h3 className="font-editorial text-2xl">Filter Dresses</h3>
                <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                  <X className="h-5 w-5 stroke-[1.5]" />
                </button>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#6A635B] mb-2.5">
                  In-Stock Size Only
                </p>
                <div className="grid grid-cols-6 gap-1.5">
                  {SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
                      className={`border py-2 text-xs font-medium ${
                        selectedSize === sz
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] text-[#1F1D1B]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#6A635B] mb-2.5">
                  Fabric
                </p>
                <div className="flex flex-wrap gap-2">
                  {FABRICS.map((fab) => (
                    <button
                      key={fab}
                      type="button"
                      onClick={() => setSelectedFabric(selectedFabric === fab ? '' : fab)}
                      className={`border px-3 py-1.5 text-xs ${
                        selectedFabric === fab
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] text-[#1F1D1B]'
                      }`}
                    >
                      {fab}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#6A635B] mb-2.5">
                  Occasion
                </p>
                <div className="flex flex-wrap gap-2">
                  {OCCASIONS.map((occ) => (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setSelectedOccasion(selectedOccasion === occ ? '' : occ)}
                      className={`border px-3 py-1.5 text-xs ${
                        selectedOccasion === occ
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] text-[#1F1D1B]'
                      }`}
                    >
                      {occ}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#6A635B] mb-2.5">
                  Length
                </p>
                <div className="flex flex-wrap gap-2">
                  {LENGTHS.map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setSelectedLength(selectedLength === len ? '' : len)}
                      className={`border px-3 py-1.5 text-xs ${
                        selectedLength === len
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] text-[#1F1D1B]'
                      }`}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.15em] text-[#6A635B] mb-2.5">
                  Color Shade
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {availableColors.map((col) => (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => setSelectedColor(selectedColor === col.name ? '' : col.name)}
                      className={`inline-flex items-center gap-2 border px-2.5 py-1.5 text-xs ${
                        selectedColor === col.name
                          ? 'border-[#8C4A32] bg-[#F2EEE8]'
                          : 'border-[#E5E0D8]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 border border-[#1F1D1B]/30"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 flex gap-3 border-t border-[#E5E0D8] pt-4">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 border border-[#E5E0D8] py-3 text-xs uppercase tracking-[0.14em]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 bg-[#8C4A32] py-3 text-xs uppercase tracking-[0.14em] text-[#FAF8F5]"
              >
                Show ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
