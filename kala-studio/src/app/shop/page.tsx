import React, { Suspense } from 'react';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ShopClient } from '@/components/store/ShopClient';

export const dynamic = 'force-dynamic';

export default async function ShopPage() {
  const db = await getDb();
  const activeProducts = db.products.filter((p) => p.active);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <StoreHeader settings={db.settings} products={activeProducts} />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-6 py-16 text-xs text-[#6A635B]">
              Loading collection...
            </div>
          }
        >
          <ShopClient products={activeProducts} settings={db.settings} />
        </Suspense>
      </main>
      <StoreFooter settings={db.settings} />
    </div>
  );
}
