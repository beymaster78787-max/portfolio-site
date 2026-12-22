import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { ProductDetailClient } from '@/components/store/ProductDetailClient';
import { ProductCard } from '@/components/store/ProductCard';

export const dynamic = 'force-dynamic';

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await getDb();
  const activeProducts = db.products.filter((p) => p.active);
  const product = db.products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const related = activeProducts
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.silhouette === product.silhouette) - Number(a.silhouette === product.silhouette))
    .slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <StoreHeader settings={db.settings} products={activeProducts} />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-10">
          <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
            <Link href="/" className="hover:text-[#1F1D1B]">
              Home
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-[#1F1D1B]">
              Dresses
            </Link>
            <span>/</span>
            <Link
              href={`/shop?silhouette=${encodeURIComponent(product.silhouette)}`}
              className="hover:text-[#1F1D1B]"
            >
              {product.silhouette}
            </Link>
            <span>/</span>
            <span className="text-[#1F1D1B] truncate">{product.title}</span>
          </nav>
        </div>

        <ProductDetailClient product={product} settings={db.settings} />

        {/* Related Silhouettes */}
        {related.length > 0 && (
          <section className="mx-auto max-w-7xl border-t border-[#E5E0D8] px-4 py-16 sm:px-6 lg:px-10">
            <div className="flex items-end justify-between pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#6A635B]">
                  Companion Pieces
                </p>
                <h2 className="mt-1 font-editorial text-3xl font-normal text-[#1F1D1B]">
                  Cut from Companion Looms
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.14em] underline underline-offset-4 hover:text-[#8C4A32]"
              >
                View All
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {related.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  currencySymbol={db.settings.currencySymbol}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <StoreFooter settings={db.settings} />
    </div>
  );
}
