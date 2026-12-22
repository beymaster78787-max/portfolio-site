import React from 'react';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { InlineSizeTable } from '@/components/store/InlineSizeTable';

export const dynamic = 'force-dynamic';

export default async function SizeAndCarePage() {
  const db = await getDb();
  const { settings } = db;
  const page = settings.pages.sizeAndCare;
  const activeProducts = db.products.filter((p) => p.active);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <StoreHeader settings={settings} products={activeProducts} />

      <main className="flex-1 mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-10">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#8C4A32]">{page.eyebrow}</p>
        <h1 className="mt-3 font-editorial text-4xl font-normal text-[#1F1D1B] sm:text-5xl">
          {page.title}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#6A635B]">{page.lead}</p>

        <div className="mt-10">
          <InlineSizeTable sizeChart={settings.sizeChart} note={settings.sizeGuideNote} />
        </div>

        {page.careGuides.length > 0 && (
          <div className="mt-14 border-t border-[#E5E0D8] pt-10">
            <h2 className="font-editorial text-3xl text-[#1F1D1B]">Wash Care Guide</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {page.careGuides.map((item, idx) => (
                <div key={idx} className="border border-[#E5E0D8] bg-[#F2EEE8]/55 p-5">
                  <h3 className="font-editorial text-xl text-[#1F1D1B]">{item.fabric}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#6A635B]">{item.instructions}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
