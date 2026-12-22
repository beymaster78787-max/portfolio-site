import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ProductCard } from '@/components/store/ProductCard';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const db = await getDb();
  const { settings } = db;
  const activeProducts = db.products.filter((p) => p.active);

  const newArrivals = activeProducts.filter((p) => p.isNew || p.featured).slice(0, 4);
  const displayArrivals = newArrivals.length > 0 ? newArrivals : activeProducts.slice(0, 4);
  const moreFromEdit = activeProducts
    .filter((p) => !displayArrivals.some((na) => na.id === p.id))
    .slice(0, 4);

  const visibleSilhouettes = settings.silhouettes.filter((s) => s.visible);
  const hasBrandStory = Boolean(
    settings.brandStoryBlock.image ||
      settings.brandStoryBlock.heading ||
      settings.brandStoryBlock.paragraph1 ||
      settings.brandStoryBlock.paragraph2
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <StoreHeader settings={settings} products={activeProducts} />

      <main className="flex-1">
        {/* 1. Full-Bleed Hero Lookbook Banner */}
        <section className="relative w-full overflow-hidden border-b border-[#E5E0D8] bg-[#F2EEE8]">
          <div className="relative h-[64vh] min-h-[440px] max-h-[780px] w-full">
            {settings.hero.image ? (
              <>
                <img
                  src={settings.hero.image}
                  alt={settings.hero.title || settings.storeName}
                  className="h-full w-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#1F1D1B]/90 via-[#1F1D1B]/40 to-transparent"
                  style={{
                    opacity: Math.min(100, Math.max(0, settings.hero.overlayPercent ?? 70)) / 100,
                  }}
                />
              </>
            ) : null}

            <div className="absolute inset-0 mx-auto flex max-w-7xl items-end px-4 pb-12 sm:items-center sm:px-6 sm:pb-0 lg:px-10">
              <div className={`max-w-lg ${settings.hero.image ? 'text-[#FAF8F5]' : 'text-[#1F1D1B]'}`}>
                {settings.hero.eyebrow && (
                  <p className="text-[11px] uppercase tracking-[0.22em] opacity-80">
                    {settings.hero.eyebrow}
                  </p>
                )}
                <h1 className="mt-2 font-editorial text-4xl font-normal leading-[1.1] sm:text-5xl lg:text-[56px]">
                  {settings.hero.title || settings.storeName}
                </h1>
                {settings.hero.subtitle && (
                  <p className="mt-4 max-w-md text-xs sm:text-sm leading-relaxed opacity-85">
                    {settings.hero.subtitle}
                  </p>
                )}
                <div className="mt-7 flex items-center gap-6">
                  <Link
                    href={settings.hero.ctaHref || '/shop'}
                    className={`inline-flex items-center gap-2.5 rounded-[2px] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] transition-colors ${
                      settings.hero.image
                        ? 'bg-[#FAF8F5] text-[#1F1D1B] hover:bg-[#8C4A32] hover:text-[#FAF8F5]'
                        : 'bg-[#8C4A32] text-[#FAF8F5] hover:bg-[#723A26]'
                    }`}
                  >
                    <span>{settings.hero.ctaText || 'Shop the Edit'}</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. "Shop by Silhouette" Horizontal Strip */}
        {visibleSilhouettes.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
            <div className="flex items-end justify-between border-b border-[#E5E0D8] pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#6A635B]">
                  Silhouettes
                </p>
                <h2 className="mt-1 font-editorial text-3xl font-normal text-[#1F1D1B]">
                  Shop by Silhouette
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.15em] text-[#1F1D1B] underline underline-offset-4 hover:text-[#8C4A32]"
              >
                All Dresses
              </Link>
            </div>

            <div className="mt-7 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory md:grid md:grid-cols-5 md:gap-5 md:overflow-visible">
              {visibleSilhouettes.map((sil) => (
                <Link
                  key={sil.id}
                  href={`/shop?silhouette=${encodeURIComponent(sil.name)}`}
                  className="group w-[62vw] max-w-[240px] flex-shrink-0 snap-start md:w-auto md:max-w-none"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center">
                    {sil.image ? (
                      <img
                        src={sil.image}
                        alt={sil.label}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="font-editorial text-xl italic text-[#6A635B]">
                        {sil.label}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <h3 className="font-editorial text-xl text-[#1F1D1B] group-hover:text-[#8C4A32] transition-colors">
                      {sil.label}
                    </h3>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#6A635B]">
                      Explore →
                    </span>
                  </div>
                  {sil.subtitle && <p className="mt-0.5 text-xs text-[#6A635B]">{sil.subtitle}</p>}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 3. "New Arrivals" Grid */}
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          <div className="flex items-end justify-between border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#6A635B]">Collection</p>
              <h2 className="mt-1 font-editorial text-3xl font-normal text-[#1F1D1B]">
                New Arrivals
              </h2>
            </div>
            {activeProducts.length > 0 && (
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.15em] text-[#1F1D1B] underline underline-offset-4 hover:text-[#8C4A32]"
              >
                View All ({activeProducts.length})
              </Link>
            )}
          </div>

          {displayArrivals.length === 0 ? (
            <div className="mt-8 border border-[#E5E0D8] bg-[#F2EEE8]/50 px-6 py-16 text-center">
              <p className="font-editorial text-2xl text-[#1F1D1B]">No dresses added yet.</p>
              <p className="mt-2 text-xs text-[#6A635B]">New dresses will appear here soon.</p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {displayArrivals.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currencySymbol={settings.currencySymbol}
                />
              ))}
            </div>
          )}
        </section>

        {/* 4. Asymmetric 2-Column Feature Block (rendered once configured in /admin) */}
        {hasBrandStory && (
          <section className="my-16 border-y border-[#E5E0D8] bg-[#F2EEE8]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-6">
                  <div className="aspect-[3/4] w-full max-w-lg overflow-hidden border border-[#E5E0D8] bg-[#E5E0D8] flex items-center justify-center">
                    {settings.brandStoryBlock.image ? (
                      <img
                        src={settings.brandStoryBlock.image}
                        alt={settings.brandStoryBlock.heading || settings.storeName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-editorial text-xl italic text-[#6A635B]">
                        {settings.storeName}
                      </span>
                    )}
                  </div>
                  {settings.brandStoryBlock.imageCaption && (
                    <p className="mt-3 max-w-md text-[11px] italic text-[#6A635B]">
                      {settings.brandStoryBlock.imageCaption}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-5 lg:col-start-8">
                  {settings.brandStoryBlock.eyebrow && (
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#8C4A32]">
                      {settings.brandStoryBlock.eyebrow}
                    </p>
                  )}
                  {settings.brandStoryBlock.heading && (
                    <h2 className="mt-3 font-editorial text-3xl font-normal leading-[1.18] text-[#1F1D1B] sm:text-4xl">
                      {settings.brandStoryBlock.heading}
                    </h2>
                  )}
                  {settings.brandStoryBlock.paragraph1 && (
                    <p className="mt-5 text-sm leading-relaxed text-[#1F1D1B]/85">
                      {settings.brandStoryBlock.paragraph1}
                    </p>
                  )}
                  {settings.brandStoryBlock.paragraph2 && (
                    <p className="mt-4 text-sm leading-relaxed text-[#6A635B]">
                      {settings.brandStoryBlock.paragraph2}
                    </p>
                  )}

                  {settings.brandStoryBlock.ctaText && (
                    <Link
                      href={settings.brandStoryBlock.ctaHref || '/our-story'}
                      className="mt-8 inline-flex items-center gap-2 border border-[#1F1D1B] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5] transition-colors"
                    >
                      <span>{settings.brandStoryBlock.ctaText}</span>
                      <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 5. Additional Dresses Grid */}
        {moreFromEdit.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
            <div className="flex items-end justify-between border-b border-[#E5E0D8] pb-4">
              <h2 className="font-editorial text-3xl font-normal text-[#1F1D1B]">More Dresses</h2>
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.15em] text-[#1F1D1B] underline underline-offset-4 hover:text-[#8C4A32]"
              >
                Shop All
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {moreFromEdit.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currencySymbol={settings.currencySymbol}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
