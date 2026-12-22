'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Product } from '@/lib/types';
import { formatINR } from '@/lib/format';
import { useCart } from '@/context/CartContext';

interface ProductCardProps {
  product: Product;
  currencySymbol?: string;
  variant?: 'grid' | 'lookbook';
}

export function ProductCard({
  product,
  currencySymbol = '₹',
  variant = 'grid',
}: ProductCardProps) {
  const { addItem } = useCart();

  // Deduplicated colors inside this same dress (primary color + extra colors)
  const colorOptions = useMemo(() => {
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
      list.push({
        name: product.primaryColorName || 'Default',
        hex: product.primaryColorHex || '#1F1D1B',
        images: product.images,
      });
    }
    return list;
  }, [product]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const activeColor = colorOptions[selectedColorIdx] || colorOptions[0];
  const displayImages =
    activeColor?.images && activeColor.images.some((i) => i.url)
      ? activeColor.images.filter((i) => i.url)
      : product.images;

  const primaryImage = displayImages[0]?.url || '';
  const secondaryImage = displayImages[1]?.url || primaryImage;

  const handleQuickAdd = (
    e: React.MouseEvent,
    sizeObj: { size: Product['sizes'][number]['size']; sku: string; stock: number }
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (sizeObj.stock <= 0) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      colorName: activeColor.name,
      colorHex: activeColor.hex,
      size: sizeObj.size,
      sku: sizeObj.sku,
      price: product.price,
      maxStock: sizeObj.stock,
      quantity: 1,
      thumbnail: primaryImage,
    });
  };

  if (variant === 'lookbook') {
    return (
      <article className="group flex flex-col">
        <Link
          href={`/product/${product.slug}`}
          className="relative block aspect-[3/4] w-full overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8]"
        >
          {primaryImage ? (
            <>
              <img
                src={primaryImage}
                alt={`${product.title} (${activeColor.name})`}
                className="h-full w-full object-cover transition-opacity duration-500 group-hover:opacity-0"
              />
              <img
                src={secondaryImage}
                alt={`${product.title} (${activeColor.name}) alternate view`}
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center font-editorial text-lg italic text-[#6A635B]">
              {product.title}
            </div>
          )}
          {product.isNew && (
            <span className="absolute left-3 top-3 bg-[#FAF8F5]/95 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#1F1D1B]">
              New
            </span>
          )}
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="max-w-md">
            <Link
              href={`/product/${product.slug}`}
              className="font-editorial text-2xl text-[#1F1D1B] hover:text-[#8C4A32] transition-colors"
            >
              {product.title}
            </Link>
            <p className="mt-1 text-xs leading-relaxed text-[#6A635B]">{product.shortSpecs}</p>

            {/* Color swatches swap photo & selected color right in place */}
            <div className="mt-3 flex items-center gap-2">
              {colorOptions.map((col, idx) => {
                const active = idx === selectedColorIdx;
                return (
                  <button
                    key={`${col.name}-${idx}`}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    title={col.name}
                    aria-label={`Select color ${col.name}`}
                    className={`h-3.5 w-3.5 border transition-transform hover:scale-110 ${
                      active
                        ? 'border-[#1F1D1B] ring-1 ring-[#FAF8F5] ring-inset'
                        : 'border-[#1F1D1B]/25'
                    }`}
                    style={{ backgroundColor: col.hex }}
                  />
                );
              })}
              <span className="ml-1 text-[11px] text-[#6A635B]">{activeColor.name}</span>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="font-editorial text-2xl text-[#1F1D1B]">
              {formatINR(product.price, currencySymbol)}
            </p>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <p className="font-editorial text-sm text-[#6A635B] line-through">
                {formatINR(product.compareAtPrice, currencySymbol)}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap gap-1.5 sm:justify-end">
              {product.sizes.map((sz) => (
                <button
                  key={sz.size}
                  type="button"
                  disabled={sz.stock <= 0}
                  onClick={(e) => handleQuickAdd(e, sz)}
                  title={
                    sz.stock <= 0
                      ? `${sz.size} — Sold out`
                      : `Quick add size ${sz.size} (${sz.stock} left)`
                  }
                  className={`px-2 py-0.5 text-[10px] tracking-[0.08em] border transition-colors ${
                    sz.stock <= 0
                      ? 'border-transparent text-[#6A635B]/40 line-through cursor-not-allowed'
                      : 'border-[#E5E0D8] text-[#1F1D1B] hover:border-[#8C4A32] hover:bg-[#8C4A32] hover:text-[#FAF8F5]'
                  }`}
                >
                  {sz.size}
                </button>
              ))}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EEE8]">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          {primaryImage ? (
            <>
              <img
                src={primaryImage}
                alt={`${product.title} (${activeColor.name})`}
                className="h-full w-full object-cover transition-opacity duration-500 group-hover:opacity-0"
              />
              <img
                src={secondaryImage}
                alt={`${product.title} (${activeColor.name}) alternate view`}
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center border border-[#E5E0D8] font-editorial text-base italic text-[#6A635B]">
              {product.title}
            </div>
          )}
        </Link>

        {product.isNew && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 bg-[#FAF8F5]/92 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-[#1F1D1B]">
            New
          </span>
        )}

        {/* Quick-size hover strip on desktop */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-[#FAF8F5]/95 px-2.5 py-2 transition-transform duration-200 group-hover:translate-y-0 hidden sm:block border-t border-[#E5E0D8]">
          <div className="flex items-center justify-between gap-1">
            {product.sizes.map((sz) => (
              <button
                key={sz.size}
                type="button"
                disabled={sz.stock <= 0}
                onClick={(e) => handleQuickAdd(e, sz)}
                title={sz.stock <= 0 ? 'Sold out' : `Quick add ${sz.size}`}
                className={`flex-1 py-1 text-[10px] font-medium tracking-wider transition-colors ${
                  sz.stock <= 0
                    ? 'text-[#6A635B]/35 line-through cursor-not-allowed'
                    : 'text-[#1F1D1B] hover:bg-[#8C4A32] hover:text-[#FAF8F5]'
                }`}
              >
                {sz.size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Borderless meta below photo */}
      <div className="pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <Link
            href={`/product/${product.slug}`}
            className="text-sm font-normal text-[#1F1D1B] hover:text-[#8C4A32] transition-colors leading-snug"
          >
            {product.title}
          </Link>
          <span className="font-editorial text-lg text-[#1F1D1B] whitespace-nowrap">
            {formatINR(product.price, currencySymbol)}
          </span>
        </div>

        <p className="mt-0.5 text-[11px] text-[#6A635B] truncate">
          {activeColor.name}
          {product.subtitle ? ` · ${product.subtitle}` : ''}
        </p>

        {/* Subtle quick-size availability + color swatches (swaps image in place!) */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {colorOptions.map((col, idx) => {
              const active = idx === selectedColorIdx;
              return (
                <button
                  key={`${col.name}-${idx}`}
                  type="button"
                  onClick={() => setSelectedColorIdx(idx)}
                  title={col.name}
                  aria-label={`Preview color ${col.name}`}
                  className={`h-3 w-3 border transition-transform hover:scale-110 ${
                    active ? 'border-[#1F1D1B] ring-1 ring-[#8C4A32]' : 'border-[#1F1D1B]/25'
                  }`}
                  style={{ backgroundColor: col.hex }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] tracking-wider text-[#6A635B]">
            {product.sizes.map((sz) => (
              <span
                key={sz.size}
                className={
                  sz.stock <= 0 ? 'text-[#6A635B]/35 line-through' : 'text-[#6A635B]'
                }
              >
                {sz.size}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
