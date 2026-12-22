'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { Product, StoreSettings } from '@/lib/types';
import { formatINR } from '@/lib/format';
import { CartDrawer } from './CartDrawer';

interface StoreHeaderProps {
  settings: StoreSettings;
  products: Product[];
}

export function StoreHeader({ settings, products }: StoreHeaderProps) {
  const { itemCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.silhouette.toLowerCase().includes(q) ||
        p.primaryColorName.toLowerCase().includes(q) ||
        p.occasion.toLowerCase().includes(q)
    );
  }, [products, query]);

  return (
    <>
      {settings.announcement.enabled && settings.announcement.text && (
        <div className="border-b border-[#E5E0D8] bg-[#F2EEE8] px-4 py-2 text-center text-[11px] tracking-[0.06em] text-[#1F1D1B]">
          <span>{settings.announcement.text}</span>
          {settings.announcement.linkText && (
            <Link
              href={settings.announcement.linkHref || '/shop'}
              className="ml-2 font-medium text-[#8C4A32] underline underline-offset-4 hover:text-[#1F1D1B]"
            >
              {settings.announcement.linkText}
            </Link>
          )}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF8F5]/95 backdrop-blur-[2px]">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-3 items-center px-4 sm:px-6 lg:px-10">
          {/* Left Navigation */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1 text-[#1F1D1B] md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5 stroke-[1.5]" />
            </button>

            <nav className="hidden md:flex items-center gap-7 text-xs uppercase tracking-[0.16em] text-[#1F1D1B]">
              <Link href="/shop?filter=new" className="hover:text-[#8C4A32] transition-colors">
                New
              </Link>
              <Link href="/shop" className="hover:text-[#8C4A32] transition-colors">
                Dresses
              </Link>
              <Link
                href="/shop?occasion=Intimate+Festive"
                className="hover:text-[#8C4A32] transition-colors"
              >
                Occasion
              </Link>
              <Link href="/our-story" className="hidden lg:inline hover:text-[#8C4A32] transition-colors text-[#6A635B]">
                Our Story
              </Link>
            </nav>
          </div>

          {/* Centered Editorial Wordmark */}
          <div className="text-center">
            <Link
              href="/"
              className="font-editorial text-xl sm:text-2xl tracking-[0.22em] text-[#1F1D1B] uppercase"
            >
              {settings.wordmark}
            </Link>
          </div>

          {/* Right Icons */}
          <div className="flex items-center justify-end gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 text-[#1F1D1B] hover:text-[#8C4A32] transition-colors"
              aria-label="Search dresses"
            >
              <Search className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="p-1.5 text-[#1F1D1B] hover:text-[#8C4A32] transition-colors"
              aria-label="Orders & studio access"
            >
              <User className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={openCart}
              className="inline-flex items-center gap-1.5 p-1.5 text-xs uppercase tracking-[0.14em] text-[#1F1D1B] hover:text-[#8C4A32] transition-colors"
              aria-label="Open shopping bag"
            >
              <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
              <span className="font-medium">({itemCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Close mobile menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#1F1D1B]/35"
          />
          <div className="relative z-10 flex h-full w-4/5 max-w-xs flex-col justify-between border-r border-[#E5E0D8] bg-[#FAF8F5] p-6">
            <div>
              <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
                <span className="font-editorial text-lg tracking-[0.2em] uppercase">
                  {settings.wordmark}
                </span>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1">
                  <X className="h-5 w-5 stroke-[1.5]" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col space-y-4 text-sm uppercase tracking-[0.15em]">
                <Link href="/shop?filter=new" onClick={() => setMobileMenuOpen(false)}>
                  New Arrivals
                </Link>
                <Link href="/shop" onClick={() => setMobileMenuOpen(false)}>
                  All Dresses
                </Link>
                <Link
                  href="/shop?occasion=Intimate+Festive"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Occasion & Chanderi
                </Link>
                <Link href="/shop?silhouette=Wrap" onClick={() => setMobileMenuOpen(false)}>
                  Wrap Dresses
                </Link>
                <Link href="/shop?silhouette=Linen+Midi" onClick={() => setMobileMenuOpen(false)}>
                  Washed Linen Midis
                </Link>
              </nav>

              <div className="mt-8 border-t border-[#E5E0D8] pt-6 flex flex-col space-y-3 text-xs text-[#6A635B]">
                <Link href="/our-story" onClick={() => setMobileMenuOpen(false)}>
                  Our Story
                </Link>
                <Link href="/size-and-care" onClick={() => setMobileMenuOpen(false)}>
                  Size & Wash Care Guide
                </Link>
                <Link href="/shipping-and-returns" onClick={() => setMobileMenuOpen(false)}>
                  Shipping & 7-Day Size Exchange
                </Link>
                <Link href="/contact" onClick={() => setMobileMenuOpen(false)}>
                  Contact
                </Link>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#6A635B]">{settings.studioAddress}</p>
          </div>
        </div>
      )}

      {/* Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F5]/98">
          <div className="mx-auto w-full max-w-4xl px-6 py-8">
            <div className="flex items-center justify-between border-b border-[#1F1D1B] pb-3">
              <div className="flex flex-1 items-center gap-3">
                <Search className="h-4 w-4 text-[#6A635B]" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dresses by title, silhouette, fabric, or color..."
                  className="w-full bg-transparent text-sm text-[#1F1D1B] placeholder:text-[#6A635B] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1.5 text-[#1F1D1B] hover:text-[#8C4A32]"
              >
                <X className="h-5 w-5 stroke-[1.5]" />
              </button>
            </div>

            <div className="mt-6">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#6A635B] mb-4">
                {query.trim() ? `Matches (${searchResults.length})` : `Dresses (${searchResults.length})`}
              </p>
              {searchResults.length === 0 ? (
                <p className="text-xs text-[#6A635B]">No dresses found.</p>
              ) : (
                <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
                  {searchResults.slice(0, 8).map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="group block"
                    >
                      <div className="aspect-[3/4] overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center">
                        {p.images[0]?.url ? (
                          <img
                            src={p.images[0].url}
                            alt={p.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <span className="font-editorial text-sm italic text-[#6A635B]">No photo</span>
                        )}
                      </div>
                      <p className="mt-2.5 text-xs font-medium text-[#1F1D1B] group-hover:text-[#8C4A32]">
                        {p.title}
                      </p>
                      <p className="font-editorial text-base text-[#6A635B]">
                        {formatINR(p.price, settings.currencySymbol)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Account / Order Help / Studio Admin Quick Drawer */}
      {accountOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close account modal"
            onClick={() => setAccountOpen(false)}
            className="fixed inset-0 bg-[#1F1D1B]/30"
          />
          <div className="relative z-10 flex h-full w-full max-w-sm flex-col justify-between border-l border-[#E5E0D8] bg-[#FAF8F5] p-6">
            <div>
              <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
                <h3 className="font-editorial text-2xl">Client & Studio Desk</h3>
                <button type="button" onClick={() => setAccountOpen(false)} className="p-1">
                  <X className="h-5 w-5 stroke-[1.5]" />
                </button>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#6A635B]">
                Kala Studio supports fast guest checkout without mandatory passwords. Track orders,
                request a 7-day doorstep size exchange.
              </p>

              <div className="mt-6 space-y-3">
                <Link
                  href="/shipping-and-returns#exchange-form"
                  onClick={() => setAccountOpen(false)}
                  className="block border border-[#E5E0D8] bg-[#F2EEE8] p-4 hover:border-[#1F1D1B] transition-colors"
                >
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#1F1D1B]">
                    Request 7-Day Size Exchange
                  </p>
                  <p className="mt-1 text-xs text-[#6A635B]">
                    Submit your order number to request a doorstep size exchange or return.
                  </p>
                </Link>

                <Link
                  href="/contact"
                  onClick={() => setAccountOpen(false)}
                  className="block border border-[#E5E0D8] p-4 hover:border-[#1F1D1B] transition-colors"
                >
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#1F1D1B]">
                    Contact & Fitting Help
                  </p>
                  {settings.whatsappDisplay && (
                    <p className="mt-1 text-xs text-[#6A635B]">{settings.whatsappDisplay}</p>
                  )}
                </Link>

              </div>
            </div>

            <p className="text-[11px] text-[#6A635B]">{settings.dispatchHoursNote}</p>
          </div>
        </div>
      )}

      {/* Global Slide-Out Cart Drawer */}
      <CartDrawer
        freeShippingThreshold={settings.shippingAndPayments.freeShippingThreshold}
        standardShippingFee={settings.shippingAndPayments.standardShippingFee}
        currencySymbol={settings.currencySymbol}
      />
    </>
  );
}
