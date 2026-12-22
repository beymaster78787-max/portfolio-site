import React from 'react';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';

export const dynamic = 'force-dynamic';

export default async function OurStoryPage() {
  const db = await getDb();
  const { settings } = db;
  const page = settings.pages.ourStory;
  const activeProducts = db.products.filter((p) => p.active);
  const storyImage = page.heroImage || settings.brandStoryBlock.image;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <StoreHeader settings={settings} products={activeProducts} />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-10">
          {page.eyebrow && (
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#8C4A32]">{page.eyebrow}</p>
          )}
          <h1 className="mt-3 max-w-2xl font-editorial text-4xl font-normal leading-[1.15] text-[#1F1D1B] sm:text-5xl">
            {page.title || settings.storeName}
          </h1>
          {page.lead && (
            <p className="mt-6 max-w-2xl text-sm leading-relaxed text-[#6A635B]">{page.lead}</p>
          )}

          {!storyImage && page.sections.length === 0 && !page.atelierAddressNote ? (
            <div className="mt-10 border border-[#E5E0D8] bg-[#F2EEE8]/50 p-8 text-xs text-[#6A635B]">
              Our story is coming soon.
            </div>
          ) : (
            <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-12 md:items-start">
              {storyImage && (
                <div className="md:col-span-5">
                  <div className="aspect-[3/4] overflow-hidden bg-[#F2EEE8]">
                    <img src={storyImage} alt={page.title} className="h-full w-full object-cover" />
                  </div>
                  {settings.brandStoryBlock.imageCaption && (
                    <p className="mt-3 text-[11px] italic text-[#6A635B]">
                      {settings.brandStoryBlock.imageCaption}
                    </p>
                  )}
                </div>
              )}

              <div className={`${storyImage ? 'md:col-span-7 md:pl-6' : 'md:col-span-12'} space-y-8`}>
                {page.sections.map((sec, idx) => (
                  <div key={idx} className="border-b border-[#E5E0D8] pb-7 last:border-b-0">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#8C4A32]">
                      0{idx + 1}
                    </p>
                    <h2 className="mt-1.5 font-editorial text-2xl text-[#1F1D1B]">{sec.heading}</h2>
                    <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#6A635B]">
                      {sec.body}
                    </p>
                  </div>
                ))}

                {page.atelierAddressNote && (
                  <div className="border border-[#E5E0D8] bg-[#F2EEE8] p-5 text-xs leading-relaxed text-[#1F1D1B]">
                    {page.atelierAddressNote}
                  </div>
                )}

                <Link
                  href="/shop"
                  className="inline-block bg-[#8C4A32] px-7 py-3.5 text-xs uppercase tracking-[0.16em] text-[#FAF8F5] hover:bg-[#723A26] transition-colors"
                >
                  Browse Collection
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
