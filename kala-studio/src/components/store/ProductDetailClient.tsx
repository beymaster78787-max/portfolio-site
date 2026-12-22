'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, MapPin, Ruler, Truck } from 'lucide-react';
import { Product, SizeCode, StoreSettings } from '@/lib/types';
import { buildWhatsAppUrl, formatINR } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { SizeGuideModal } from './SizeGuideModal';

interface ProductDetailClientProps {
  product: Product;
  settings: StoreSettings;
}

interface PincodeCheckResult {
  serviceable: boolean;
  pincode?: string;
  windowLabel?: string;
  courierNote?: string;
  codAvailable?: boolean;
  codFee?: number;
  message?: string;
  error?: string;
}

export function ProductDetailClient({ product, settings }: ProductDetailClientProps) {
  const { addItem } = useCart();

  // Build deduplicated list of color options inside this same dress
  // Primary color always comes first with product.images; extra colors use their own images or fall back to product.images.
  const colorOptions = React.useMemo(() => {
    const list: Array<{ name: string; hex: string; images: Product['images'] }> = [];
    if (product.primaryColorName) {
      list.push({
        name: product.primaryColorName,
        hex: product.primaryColorHex,
        images: product.images,
      });
    }
    for (const sw of product.colorSwatches || []) {
      if (!sw.name) continue;
      if (list.some((c) => c.name.toLowerCase() === sw.name.toLowerCase())) continue;
      list.push({
        name: sw.name,
        hex: sw.hex,
        images:
          sw.images && sw.images.some((i) => i.url)
            ? sw.images.filter((i) => i.url)
            : product.images,
      });
    }
    if (list.length === 0) {
      list.push({ name: product.primaryColorName || 'Default', hex: product.primaryColorHex || '#1F1D1B', images: product.images });
    }
    return list;
  }, [product]);

  const firstAvailableSize =
    product.sizes.find((s) => s.stock > 0)?.size || product.sizes[0]?.size || 'M';

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<SizeCode>(firstAvailableSize);
  const [mobileImageIdx, setMobileImageIdx] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const activeColor = colorOptions[selectedColorIdx] || colorOptions[0];
  const displayImages =
    activeColor?.images && activeColor.images.some((i) => i.url)
      ? activeColor.images.filter((i) => i.url)
      : product.images;

  // Pincode checker state
  const [pincode, setPincode] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<PincodeCheckResult | null>(null);

  // Accordions
  const [openAccordion, setOpenAccordion] = useState<'fabric' | 'shipping' | 'fit' | null>('fabric');

  const selectedSizeEntry = product.sizes.find((s) => s.size === selectedSize);
  const currentStock = selectedSizeEntry?.stock ?? 0;
  const isLowStock = currentStock > 0 && currentStock <= settings.lowStockThreshold;

  const handleSelectColor = (idx: number) => {
    setSelectedColorIdx(idx);
    setMobileImageIdx(0);
  };

  const handleAddToBag = () => {
    if (!selectedSizeEntry || selectedSizeEntry.stock <= 0) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      colorName: activeColor.name,
      colorHex: activeColor.hex,
      size: selectedSizeEntry.size,
      sku: selectedSizeEntry.sku,
      price: product.price,
      maxStock: selectedSizeEntry.stock,
      quantity: 1,
      thumbnail: displayImages[0]?.url || product.images[0]?.url || '',
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinResult({ serviceable: false, error: 'Please enter a 6-digit Indian pincode.' });
      return;
    }
    setPinLoading(true);
    try {
      const res = await fetch(`/api/store/pincode?pin=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as PincodeCheckResult;
      setPinResult(data);
    } catch {
      setPinResult({ serviceable: false, error: 'Unable to check pincode right now.' });
    } finally {
      setPinLoading(false);
    }
  };

  const waFitAdviceUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.storeName}, I would like sizing advice on the ${product.title} (${activeColor.name}).`
  );

  // Determine dominant fit verdict position for the visual indicator bar
  const fit = product.fitFeedback;
  const markerPositionPct =
    fit.runsLargePct > fit.trueToSizePct && fit.runsLargePct > fit.runsSmallPct
      ? 85
      : fit.runsSmallPct > fit.trueToSizePct
      ? 15
      : 50;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* LEFT: Vertical Scrollable Photo Gallery on Desktop, Interactive Viewer on Mobile */}
        <div className="lg:col-span-7">
          {/* Mobile Main Frame + Thumbnails */}
          <div className="lg:hidden">
            <div className="aspect-[3/4] w-full overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center">
              {displayImages[mobileImageIdx]?.url || displayImages[0]?.url ? (
                <img
                  src={displayImages[mobileImageIdx]?.url || displayImages[0]?.url}
                  alt={displayImages[mobileImageIdx]?.label || product.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-editorial text-xl italic text-[#6A635B]">{product.title}</span>
              )}
            </div>
            {displayImages[mobileImageIdx]?.label && (
              <p className="mt-2 text-[11px] italic text-[#6A635B]">
                0{mobileImageIdx + 1} — {displayImages[mobileImageIdx].label}
              </p>
            )}
            {displayImages.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2">
                {displayImages.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setMobileImageIdx(idx)}
                    className={`aspect-[3/4] overflow-hidden border transition-all ${
                      mobileImageIdx === idx
                        ? 'border-[#8C4A32]'
                        : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop Vertical Scrollable Lookbook Stack */}
          <div className="hidden lg:flex lg:flex-col lg:gap-6">
            {displayImages.filter((i) => i.url).length === 0 ? (
              <div className="aspect-[3/4] w-full border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center font-editorial text-2xl italic text-[#6A635B]">
                {product.title}
              </div>
            ) : (
              displayImages
                .filter((i) => i.url)
                .map((img, index, arr) => (
                  <figure key={`${activeColor.name}-${img.url}-${index}`} className="w-full">
                    <div className="overflow-hidden bg-[#F2EEE8]">
                      <img
                        src={img.url}
                        alt={`${product.title} (${activeColor.name})${img.label ? ` — ${img.label}` : ''}`}
                        className="w-full object-cover"
                      />
                    </div>
                    <figcaption className="mt-2 flex items-center justify-between text-[11px] text-[#6A635B]">
                      <span className="italic">{img.label}</span>
                      <span className="uppercase tracking-[0.14em]">
                        Frame 0{index + 1} / 0{arr.length}
                      </span>
                    </figcaption>
                  </figure>
                ))
            )}
          </div>
        </div>

        {/* RIGHT: Sticky High-Trust Garment Specification & Purchase Column */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="border-b border-[#E5E0D8] pb-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#6A635B]">
                    {product.silhouette} · {product.fabricCategory}
                  </p>
                  <h1 className="mt-1.5 font-editorial text-3xl font-normal text-[#1F1D1B] sm:text-4xl">
                    {product.title}
                  </h1>
                </div>
                <div className="text-right">
                  <p className="font-editorial text-3xl text-[#1F1D1B]">
                    {formatINR(product.price, settings.currencySymbol)}
                  </p>
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <p className="font-editorial text-base text-[#6A635B] line-through">
                      {formatINR(product.compareAtPrice, settings.currencySymbol)}
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-2 text-xs text-[#6A635B]">
                Inclusive of taxes{selectedSizeEntry?.sku ? ` · SKU: ${selectedSizeEntry.sku}` : ''}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#1F1D1B]">{product.shortSpecs}</p>
            </div>

            {/* Color Swatches — swaps photos & selected color in place (no page navigation) */}
            <div className="mt-5">
              <p className="text-xs text-[#6A635B]">
                Shade: <strong className="font-medium text-[#1F1D1B]">{activeColor.name}</strong>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                {colorOptions.map((col, idx) => {
                  const isCurrent = idx === selectedColorIdx;
                  return (
                    <button
                      key={`${col.name}-${idx}`}
                      type="button"
                      onClick={() => handleSelectColor(idx)}
                      title={col.name}
                      aria-label={`Select color ${col.name}`}
                      aria-pressed={isCurrent}
                      className={`h-7 w-7 border p-0.5 transition-all ${
                        isCurrent
                          ? 'border-[#1F1D1B] ring-1 ring-[#8C4A32]'
                          : 'border-[#E5E0D8] hover:border-[#1F1D1B]'
                      }`}
                    >
                      <span
                        className="block h-full w-full"
                        style={{ backgroundColor: col.hex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector (XS–XXL) + Size Guide Modal Trigger */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.14em] text-[#1F1D1B]">
                  Select Size
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#1F1D1B] underline underline-offset-4 hover:text-[#8C4A32]"
                >
                  <Ruler className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>Size & Fit Guide (in/cm)</span>
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-6 gap-2">
                {product.sizes.map((sz) => {
                  const out = sz.stock <= 0;
                  const active = selectedSize === sz.size;
                  return (
                    <button
                      key={sz.size}
                      type="button"
                      disabled={out}
                      onClick={() => setSelectedSize(sz.size)}
                      className={`relative rounded-[2px] border py-3 text-xs font-medium tracking-wider transition-colors ${
                        out
                          ? 'border-[#E5E0D8] bg-[#F2EEE8]/60 text-[#6A635B]/45 line-through cursor-not-allowed'
                          : active
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B] hover:border-[#1F1D1B]'
                      }`}
                    >
                      {sz.size}
                    </button>
                  );
                })}
              </div>

              {/* Low-stock indicator */}
              <div className="mt-2 min-h-[18px] text-xs">
                {currentStock === 0 ? (
                  <span className="text-[#6A635B]">
                    Size {selectedSize} is currently sold out in this loom batch.
                  </span>
                ) : isLowStock ? (
                  <span className="font-medium text-[#8C4A32]">
                    Only {currentStock} left in {selectedSize}.
                  </span>
                ) : (
                  <span className="text-[#6A635B]">
                    In stock in {selectedSize}.
                  </span>
                )}
              </div>

              {/* Model & Fit Note directly under sizes */}
              <div className="mt-3 border-l-2 border-[#E5E0D8] pl-3 py-0.5 text-xs leading-relaxed text-[#6A635B]">
                {product.modelFitNote}
              </div>
            </div>

            {/* Primary Add to Bag CTA */}
            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={handleAddToBag}
                className="flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#8C4A32] py-4 text-xs font-medium uppercase tracking-[0.2em] text-[#FAF8F5] hover:bg-[#723A26] disabled:bg-[#E5E0D8] disabled:text-[#6A635B] transition-colors"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added to Bag</span>
                  </>
                ) : currentStock <= 0 ? (
                  <span>Out of Stock in {selectedSize}</span>
                ) : (
                  <span>
                    Add to Bag — {formatINR(product.price, settings.currencySymbol)}
                  </span>
                )}
              </button>

              {settings.whatsappNumber.trim() && (
                <a
                  href={waFitAdviceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full rounded-[2px] border border-[#E5E0D8] py-3 text-center text-xs text-[#1F1D1B] hover:border-[#1F1D1B] transition-colors"
                >
                  Unsure between two sizes? Ask on WhatsApp
                </a>
              )}
            </div>

            {/* Pincode Delivery & COD Availability Checker */}
            <div className="mt-7 border border-[#E5E0D8] bg-[#F2EEE8]/65 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1F1D1B]">
                <MapPin className="h-3.5 w-3.5 text-[#8C4A32]" />
                <span>Check Estimated Delivery & COD</span>
              </div>
              <form onSubmit={handleCheckPincode} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Enter 6-digit pincode"
                  className="flex-1 rounded-[2px] border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] placeholder:text-[#6A635B] focus:border-[#8C4A32] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={pinLoading}
                  className="rounded-[2px] border border-[#1F1D1B] bg-[#1F1D1B] px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-[#FAF8F5] hover:bg-[#8C4A32] hover:border-[#8C4A32] transition-colors"
                >
                  {pinLoading ? '...' : 'Check'}
                </button>
              </form>

              {pinResult && (
                <div className="mt-3 text-xs">
                  {pinResult.error || !pinResult.serviceable ? (
                    <p className="text-[#8C4A32]">{pinResult.error || pinResult.message}</p>
                  ) : (
                    <div className="space-y-1 text-[#1F1D1B]">
                      <p className="flex items-center gap-1.5 font-medium">
                        <Truck className="h-3.5 w-3.5 text-[#8C4A32]" />
                        <span>Estimated arrival: {pinResult.windowLabel}</span>
                      </p>
                      <p className="text-[#6A635B]">
                        {pinResult.courierNote} ·{' '}
                        {pinResult.codAvailable
                          ? `Cash on Delivery available (+₹${pinResult.codFee} handling)`
                          : 'Prepaid orders only'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Editorial Description */}
            <div className="mt-6 text-xs leading-relaxed text-[#1F1D1B]/90">
              <p>{product.description}</p>
            </div>

            {/* 3 High-Trust Accordions */}
            <div className="mt-6 divide-y divide-[#E5E0D8] border-y border-[#E5E0D8]">
              {/* 1. Fabric & Care */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(openAccordion === 'fabric' ? null : 'fabric')
                  }
                  className="flex w-full items-center justify-between py-4 text-left text-xs font-medium uppercase tracking-[0.14em] text-[#1F1D1B]"
                >
                  <span>Fabric, Seam Specs & Wash Care</span>
                  <ChevronDown
                    className={`h-4 w-4 stroke-[1.5] transition-transform ${
                      openAccordion === 'fabric' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAccordion === 'fabric' && (
                  <div className="pb-5 text-xs leading-relaxed text-[#6A635B] space-y-3">
                    <ul className="list-disc pl-4 space-y-1.5 text-[#1F1D1B]/85">
                      {product.garmentDetails.map((detail, i) => (
                        <li key={i}>{detail}</li>
                      ))}
                    </ul>
                    <div className="border-t border-[#E5E0D8] pt-3">
                      <p className="font-medium text-[#1F1D1B] mb-1">Care Instructions:</p>
                      {product.fabricAndCare.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Shipping & 7-Day Easy Size Exchange */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setOpenAccordion(openAccordion === 'shipping' ? null : 'shipping')
                  }
                  className="flex w-full items-center justify-between py-4 text-left text-xs font-medium uppercase tracking-[0.14em] text-[#1F1D1B]"
                >
                  <span>
                    Shipping & {settings.shippingAndPayments.exchangeWindowDays}-Day Easy Size
                    Exchange
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 stroke-[1.5] transition-transform ${
                      openAccordion === 'shipping' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAccordion === 'shipping' && (
                  <div className="pb-5 text-xs leading-relaxed text-[#6A635B] space-y-2">
                    {settings.dispatchHoursNote && <p>{settings.dispatchHoursNote}</p>}
                    {settings.shippingAndPayments.freeShippingThreshold > 0 && (
                      <p>
                        Complimentary shipping on orders above{' '}
                        {formatINR(
                          settings.shippingAndPayments.freeShippingThreshold,
                          settings.currencySymbol
                        )}
                        {settings.shippingAndPayments.standardShippingFee > 0
                          ? ` (${formatINR(
                              settings.shippingAndPayments.standardShippingFee,
                              settings.currencySymbol
                            )} below threshold)`
                          : ''}
                        .
                      </p>
                    )}
                    <p>
                      Size exchange window: {settings.shippingAndPayments.exchangeWindowDays} days
                      from delivery.
                    </p>
                  </div>
                )}
              </div>

              {/* 3. Verified Buyer Fit Notes ("Runs Small / True to Size / Runs Large" visual bar) */}
              <div>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'fit' ? null : 'fit')}
                  className="flex w-full items-center justify-between py-4 text-left text-xs font-medium uppercase tracking-[0.14em] text-[#1F1D1B]"
                >
                  <span>Verified Buyer Fit Notes ({fit.reviewCount})</span>
                  <ChevronDown
                    className={`h-4 w-4 stroke-[1.5] transition-transform ${
                      openAccordion === 'fit' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAccordion === 'fit' && (
                  <div className="pb-5 text-xs space-y-4">
                    {/* Visual Fit Scale Bar */}
                    <div className="border border-[#E5E0D8] bg-[#F2EEE8]/70 p-3.5">
                      <div className="flex justify-between text-[11px] text-[#6A635B] mb-2">
                        <span>Runs Small ({fit.runsSmallPct}%)</span>
                        <span className="font-medium text-[#1F1D1B]">
                          True to Size ({fit.trueToSizePct}%)
                        </span>
                        <span>Runs Large ({fit.runsLargePct}%)</span>
                      </div>
                      <div className="relative h-1.5 w-full bg-[#E5E0D8]">
                        <div
                          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 bg-[#8C4A32]"
                          style={{ left: `${markerPositionPct}%` }}
                        />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[#1F1D1B]">
                        {fit.summaryNote}
                      </p>
                    </div>

                    {/* Buyer Fit Reviews */}
                    {product.buyerNotes.length > 0 && (
                      <div className="space-y-3">
                        {product.buyerNotes.map((note) => (
                          <div key={note.id} className="border-b border-[#E5E0D8] pb-3 last:border-b-0">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-medium text-[#1F1D1B]">
                                {note.author} · {note.city}
                              </span>
                              <span className="text-[#8C4A32]">{note.fitVerdict}</span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#6A635B]">
                              Height {note.height} · Purchased Size {note.sizeBought}
                            </p>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#1F1D1B]/90">
                              &ldquo;{note.comment}&rdquo;
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Size & Fit Guide Drawer */}
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        sizeChart={settings.sizeChart}
        sizeGuideNote={settings.sizeGuideNote}
      />
    </div>
  );
}
