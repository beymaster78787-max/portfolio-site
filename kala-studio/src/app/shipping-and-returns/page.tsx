import React from 'react';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ExchangeRequestForm } from '@/components/store/ExchangeRequestForm';

export const dynamic = 'force-dynamic';

export default async function ShippingAndReturnsPage() {
  const db = await getDb();
  const { settings } = db;
  const page = settings.pages.shippingAndReturns;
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

        <div className="mt-10 divide-y divide-[#E5E0D8] border-y border-[#E5E0D8]">
          {page.sections.map((sec, idx) => (
            <div key={idx} className="py-7">
              <h2 className="font-editorial text-2xl text-[#1F1D1B]">{sec.heading}</h2>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#6A635B]">{sec.body}</p>
            </div>
          ))}
        </div>

        <div id="exchange-form" className="mt-12">
          <ExchangeRequestForm />
        </div>
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
