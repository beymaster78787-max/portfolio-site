import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteProduct, mutateDb, updateProductSizes } from '@/lib/db';
import { isSafeHttpOrRelativeUrl, sanitizeText, verifySameOrigin } from '@/lib/security';
import { Product, SizeVariant } from '@/lib/types';

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const payload = (await request.json()) as Product & {
      placeInSilhouetteStrip?: boolean;
      silhouetteSubtitle?: string;
    };

    const { placeInSilhouetteStrip, silhouetteSubtitle, ...product } = payload;

    product.title = sanitizeText(product.title, 180);
    if (!product.title) {
      return NextResponse.json({ error: 'Dress title is required.' }, { status: 400 });
    }
    if (!Number.isFinite(product.price) || product.price < 0 || product.price > 5000000) {
      return NextResponse.json({ error: 'Invalid dress price.' }, { status: 400 });
    }

    product.silhouette = sanitizeText(product.silhouette, 60) || 'Other';
    product.fabricCategory = sanitizeText(product.fabricCategory, 60) || 'Other';
    product.occasion = sanitizeText(product.occasion, 60) || 'Everyday';
    product.length = sanitizeText(product.length, 60) || 'Mid-Calf';

    for (const img of product.images || []) {
      if (img.url && !isSafeHttpOrRelativeUrl(img.url)) {
        return NextResponse.json(
          { error: 'Unsafe product image URL detected.' },
          { status: 400 }
        );
      }
    }

    // Validate & sanitize color swatches + per-color images
    product.colorSwatches = (product.colorSwatches || [])
      .map((sw) => ({
        name: sanitizeText(sw.name, 60),
        hex: /^#[0-9a-fA-F]{3,8}$/.test((sw.hex || '').trim())
          ? sw.hex.trim()
          : '#1F1D1B',
        productSlug: sw.productSlug ? sanitizeText(sw.productSlug, 120) : undefined,
        images: Array.isArray(sw.images)
          ? sw.images
              .filter((img) => img && typeof img.url === 'string' && isSafeHttpOrRelativeUrl(img.url))
              .map((img) => ({
                url: img.url.trim(),
                label: sanitizeText(img.label, 120),
              }))
              .filter((img) => Boolean(img.url))
          : undefined,
      }))
      .filter((sw) => Boolean(sw.name));

    for (const sw of product.colorSwatches) {
      if (sw.images) {
        for (const img of sw.images) {
          if (img.url && !isSafeHttpOrRelativeUrl(img.url)) {
            return NextResponse.json(
              { error: 'Unsafe color image URL detected.' },
              { status: 400 }
            );
          }
        }
      }
    }

    if (!product.id) {
      product.id = `prod-${Date.now()}`;
    }
    if (!product.slug) {
      product.slug =
        product.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || product.id;
    }
    if (!product.createdAt) {
      product.createdAt = new Date().toISOString();
    }

    product.sizes = (product.sizes || [])
      .map((s) => ({
        size: sanitizeText(s.size, 24).toUpperCase() || 'FREE',
        sku: sanitizeText(s.sku, 64),
        stock: Math.max(0, Math.min(100000, Math.floor(Number(s.stock) || 0))),
      }))
      .filter((s, idx, arr) => arr.findIndex((x) => x.size === s.size) === idx);

    const saved = await mutateDb((db) => {
      const idx = db.products.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        db.products[idx] = product;
      } else {
        db.products.unshift(product);
      }

      // Optionally place custom/selected silhouette directly on Homepage "Shop by Silhouette" strip
      if (placeInSilhouetteStrip && product.silhouette) {
        const existingSil = db.settings.silhouettes.find(
          (s) => s.name.toLowerCase() === product.silhouette.toLowerCase()
        );
        const coverImg = product.images.find((i) => i.url)?.url || '';
        if (existingSil) {
          existingSil.visible = true;
          if (!existingSil.image && coverImg) existingSil.image = coverImg;
          if (silhouetteSubtitle) {
            existingSil.subtitle = sanitizeText(silhouetteSubtitle, 100);
          }
        } else {
          db.settings.silhouettes.push({
            id: `sil-${Date.now()}`,
            name: product.silhouette,
            label: product.silhouette,
            subtitle:
              sanitizeText(silhouetteSubtitle, 100) ||
              sanitizeText(product.fabricCategory, 80),
            image: coverImg,
            visible: true,
          });
        }
      }

      return product;
    });

    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, product: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save product' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { productId: string; sizes: SizeVariant[] };
    const updated = await updateProductSizes(body.productId, body.sizes);
    if (!updated) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, product: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update stock' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden cross-origin request.' }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing product id' }, { status: 400 });
  }
  await deleteProduct(id);
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
