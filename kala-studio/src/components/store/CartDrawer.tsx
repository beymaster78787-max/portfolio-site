'use client';

import React from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatINR } from '@/lib/format';

interface CartDrawerProps {
  freeShippingThreshold: number;
  standardShippingFee: number;
  currencySymbol?: string;
}

export function CartDrawer({
  freeShippingThreshold,
  standardShippingFee,
  currencySymbol = '₹',
}: CartDrawerProps) {
  const { items, subtotal, isCartOpen, closeCart, updateQuantity, removeItem } = useCart();

  if (!isCartOpen) return null;

  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / Math.max(1, freeShippingThreshold)) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close bag overlay"
        onClick={closeCart}
        className="fixed inset-0 bg-[#1F1D1B]/35 transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E5E0D8] bg-[#FAF8F5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E0D8] px-6 py-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#6A635B]">Your Bag</p>
            <h2 className="font-editorial text-2xl font-normal text-[#1F1D1B]">
              {items.length === 0
                ? 'Empty Bag'
                : `${items.reduce((a, b) => a + b.quantity, 0)} ${
                    items.reduce((a, b) => a + b.quantity, 0) === 1 ? 'Piece' : 'Pieces'
                  }`}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="p-2 text-[#1F1D1B] hover:text-[#8C4A32] transition-colors"
            aria-label="Close bag"
          >
            <X className="h-5 w-5 stroke-[1.5]" />
          </button>
        </div>

        {/* Free shipping progress strip */}
        {freeShippingThreshold > 0 && (
          <div className="border-b border-[#E5E0D8] bg-[#F2EEE8] px-6 py-3.5">
            <p className="text-xs text-[#1F1D1B]">
              {remainingForFree === 0 ? (
                <span>Complimentary shipping unlocked.</span>
              ) : (
                <span>
                  Add <strong className="font-medium">{formatINR(remainingForFree, currencySymbol)}</strong>{' '}
                  more for complimentary shipping
                  {standardShippingFee > 0
                    ? ` (else ${formatINR(standardShippingFee, currencySymbol)} flat)`
                    : ''}
                  .
                </span>
              )}
            </p>
            <div className="mt-2 h-[2px] w-full bg-[#E5E0D8]">
              <div
                className="h-full bg-[#8C4A32] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-8 w-8 stroke-[1.25] text-[#6A635B] mb-4" />
              <p className="font-editorial text-2xl text-[#1F1D1B]">Nothing in your bag yet.</p>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#6A635B]">
                Explore handloom cotton, rain-fed kala cotton, and pure linen pieces sewn in small batches.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-6 inline-block border border-[#1F1D1B] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5] transition-colors"
              >
                Browse Dresses
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E0D8]">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-5 first:pt-0">
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={closeCart}
                    className="h-28 w-20 flex-shrink-0 overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center"
                  >
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-[#6A635B]">No photo</span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={closeCart}
                          className="text-sm font-medium text-[#1F1D1B] hover:text-[#8C4A32] transition-colors"
                        >
                          {item.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="text-[#6A635B] hover:text-[#8C4A32] p-0.5"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                        </button>
                      </div>

                      <div className="mt-1 flex items-center gap-2 text-xs text-[#6A635B]">
                        <span
                          className="inline-block h-2.5 w-2.5 border border-[#1F1D1B]/20"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span>{item.colorName}</span>
                        <span>·</span>
                        <span>Size {item.size}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E5E0D8] bg-[#FAF8F5]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="px-2.5 py-1 text-[#1F1D1B] hover:bg-[#F2EEE8]"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-3 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="px-2.5 py-1 text-[#1F1D1B] hover:bg-[#F2EEE8] disabled:opacity-35"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="font-editorial text-lg text-[#1F1D1B]">
                        {formatINR(item.price * item.quantity, currencySymbol)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-[#E5E0D8] bg-[#FAF8F5] px-6 py-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-[0.15em] text-[#6A635B]">Subtotal</span>
              <span className="font-editorial text-2xl text-[#1F1D1B]">
                {formatINR(subtotal, currencySymbol)}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#6A635B]">
              Shipping & promo codes calculated at checkout.
            </p>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="mt-4 block w-full rounded-[2px] bg-[#8C4A32] py-3.5 text-center text-xs font-medium uppercase tracking-[0.18em] text-[#FAF8F5] hover:bg-[#723A26] transition-colors"
            >
              Proceed to Checkout
            </Link>
            <button
              type="button"
              onClick={closeCart}
              className="mt-2.5 block w-full py-2 text-center text-xs text-[#6A635B] underline underline-offset-4 hover:text-[#1F1D1B]"
            >
              Continue Browsing
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
