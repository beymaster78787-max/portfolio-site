'use client';

import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  ALL_SIZES,
  DEFAULT_FABRICS,
  DEFAULT_LENGTHS,
  DEFAULT_OCCASIONS,
  DEFAULT_SILHOUETTES,
  KalaDatabase,
  Product,
  SizeVariant,
} from '@/lib/types';
import { formatINR } from '@/lib/format';

const OTHER_SENTINEL = '__OTHER__';

function createBlankProduct(): Product {
  return {
    id: '',
    slug: '',
    title: '',
    subtitle: '',
    price: 0,
    silhouette: 'A-Line',
    fabric: '',
    fabricCategory: 'Handloom Cotton',
    occasion: 'Everyday',
    length: 'Mid-Calf',
    primaryColorName: '',
    primaryColorHex: '#8C4A32',
    colorSwatches: [],
    images: [{ url: '', label: 'Front view' }],
    shortSpecs: '',
    description: '',
    garmentDetails: [],
    modelFitNote: '',
    fabricAndCare: [],
    fitFeedback: {
      runsSmallPct: 10,
      trueToSizePct: 80,
      runsLargePct: 10,
      reviewCount: 0,
      summaryNote: 'Fits true to size.',
    },
    buyerNotes: [],
    sizes: ALL_SIZES.map((sz) => ({
      size: sz,
      sku: '',
      stock: 0,
    })),
    featured: true,
    isNew: true,
    active: true,
    soldCount: 0,
    createdAt: new Date().toISOString(),
  };
}

interface SelectWithOtherProps {
  label: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
  otherPlaceholder: string;
}

function SelectWithOther({
  label,
  options,
  value,
  onChange,
  otherPlaceholder,
}: SelectWithOtherProps) {
  const isCustomInitial = Boolean(value && !options.includes(value));
  const [otherActive, setOtherActive] = useState(isCustomInitial);

  const selectVal = otherActive ? OTHER_SENTINEL : options.includes(value) ? value : OTHER_SENTINEL;

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] uppercase tracking-wider text-[#6A635B]">
        {label}
      </label>
      <select
        value={selectVal}
        onChange={(e) => {
          if (e.target.value === OTHER_SENTINEL) {
            setOtherActive(true);
            if (options.includes(value)) onChange('');
          } else {
            setOtherActive(false);
            onChange(e.target.value);
          }
        }}
        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs focus:border-[#8C4A32] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
        <option value={OTHER_SENTINEL}>Other (Add Custom...)</option>
      </select>

      {(otherActive || selectVal === OTHER_SENTINEL) && (
        <input
          type="text"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={otherPlaceholder}
          className="w-full border border-[#8C4A32] bg-[#FAF8F5] px-3 py-2 text-xs focus:outline-none"
        />
      )}
    </div>
  );
}

export function AdminProductsTab({
  db,
  onRefresh,
}: {
  db: KalaDatabase;
  onRefresh: () => Promise<void>;
}) {
  const sym = db.settings.currencySymbol;
  const threshold = db.settings.lowStockThreshold;

  const [mode, setMode] = useState<'catalog' | 'matrix'>('catalog');
  const [search, setSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [placeInSilhouetteStrip, setPlaceInSilhouetteStrip] = useState(false);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [uploadingColorKey, setUploadingColorKey] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const [stockDrafts, setStockDrafts] = useState<Record<string, SizeVariant[]>>({});

  // Merge standard options + any custom "Other" options already saved across the catalog
  const silhouetteOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_SILHOUETTES);
    db.settings.silhouettes.forEach((s) => s.name && set.add(s.name));
    db.products.forEach((p) => p.silhouette && set.add(p.silhouette));
    return Array.from(set);
  }, [db.products, db.settings.silhouettes]);

  const fabricOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_FABRICS);
    db.products.forEach((p) => p.fabricCategory && set.add(p.fabricCategory));
    return Array.from(set);
  }, [db.products]);

  const occasionOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_OCCASIONS);
    db.products.forEach((p) => p.occasion && set.add(p.occasion));
    return Array.from(set);
  }, [db.products]);

  const lengthOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_LENGTHS);
    db.products.forEach((p) => p.length && set.add(p.length));
    return Array.from(set);
  }, [db.products]);

  const allMatrixSizeColumns = useMemo(() => {
    const set = new Set<string>(ALL_SIZES);
    db.products.forEach((p) => p.sizes.forEach((s) => set.add(s.size)));
    return Array.from(set);
  }, [db.products]);

  const filtered = db.products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.silhouette.toLowerCase().includes(q) ||
      p.fabricCategory.toLowerCase().includes(q) ||
      p.sizes.some((s) => s.sku.toLowerCase().includes(q))
    );
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const openEditor = (prod: Product) => {
    setSaveError('');
    setPlaceInSilhouetteStrip(false);
    setCustomSizeInput('');
    setEditingProduct(JSON.parse(JSON.stringify(prod)));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSaveError('');
    setSaving(true);
    try {
      const primaryName = editingProduct.primaryColorName.trim();
      const extraColors = (editingProduct.colorSwatches || [])
        .filter(
          (sw) =>
            sw.name.trim() &&
            sw.name.trim().toLowerCase() !== primaryName.toLowerCase()
        )
        .map((sw) => ({
          name: sw.name.trim(),
          hex: sw.hex || '#1F1D1B',
          images: (sw.images || []).filter((img) => img.url && img.url.trim()),
        }));

      const mergedSwatches = primaryName
        ? [
            { name: primaryName, hex: editingProduct.primaryColorHex || '#1F1D1B' },
            ...extraColors,
          ]
        : extraColors;

      const payload = {
        ...editingProduct,
        colorSwatches: mergedSwatches,
        placeInSilhouetteStrip,
      };
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Could not save dress.');
      } else {
        await onRefresh();
        setEditingProduct(null);
        notify('Dress saved & placed on storefront');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}" permanently from Kala Studio?`)) return;
    await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await onRefresh();
    notify('Dress removed');
  };

  const handleSaveMatrixRow = async (productId: string, fallbackSizes: SizeVariant[]) => {
    const sizes = stockDrafts[productId] || fallbackSizes;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, sizes }),
      });
      if (res.ok) {
        await onRefresh();
        notify('Size stock updated');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (file: File, imageIndex: number) => {
    if (!editingProduct) return;
    setUploadingIdx(imageIndex);
    setSaveError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Image upload failed.');
      } else if (data.url) {
        const nextImages = [...editingProduct.images];
        nextImages[imageIndex] = { ...nextImages[imageIndex], url: data.url };
        setEditingProduct({ ...editingProduct, images: nextImages });
      }
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleUploadColorImage = async (file: File, colorIdx: number, imgIdx: number) => {
    if (!editingProduct) return;
    const key = `${colorIdx}-${imgIdx}`;
    setUploadingColorKey(key);
    setSaveError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Color image upload failed.');
      } else if (data.url) {
        const nextSwatches = [...(editingProduct.colorSwatches || [])];
        const target = nextSwatches[colorIdx];
        if (!target) return;
        const nextImages = [...(target.images || [])];
        nextImages[imgIdx] = {
          url: data.url,
          label: nextImages[imgIdx]?.label || `${target.name} view`,
        };
        nextSwatches[colorIdx] = { ...target, images: nextImages };
        setEditingProduct({ ...editingProduct, colorSwatches: nextSwatches });
      }
    } finally {
      setUploadingColorKey(null);
    }
  };

  const handleAddCustomSize = () => {
    if (!editingProduct) return;
    const clean = customSizeInput.trim().toUpperCase();
    if (!clean) return;
    if (editingProduct.sizes.some((s) => s.size.toUpperCase() === clean)) {
      setCustomSizeInput('');
      return;
    }
    setEditingProduct({
      ...editingProduct,
      sizes: [...editingProduct.sizes, { size: clean, sku: '', stock: 1 }],
    });
    setCustomSizeInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
        <div className="inline-flex border border-[#E5E0D8] bg-[#F2EEE8]">
          <button
            type="button"
            onClick={() => setMode('catalog')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] ${
              mode === 'catalog' ? 'bg-[#1F1D1B] text-[#FAF8F5]' : 'text-[#1F1D1B]'
            }`}
          >
            Dresses Catalog ({db.products.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('matrix')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] ${
              mode === 'matrix' ? 'bg-[#1F1D1B] text-[#FAF8F5]' : 'text-[#1F1D1B]'
            }`}
          >
            Fast Size-Stock Matrix
          </button>
        </div>

        <div className="flex items-center gap-3">
          {toast && (
            <span className="inline-flex items-center gap-1.5 bg-[#1F1D1B] px-3 py-1.5 text-xs text-[#FAF8F5]">
              <Check className="h-3.5 w-3.5 text-[#CBB9A3]" />
              <span>{toast}</span>
            </span>
          )}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter dresses or SKU..."
            className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs focus:border-[#8C4A32] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => openEditor(createBlankProduct())}
            className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#FAF8F5] hover:bg-[#723A26]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add New Dress</span>
          </button>
        </div>
      </div>

      {mode === 'matrix' ? (
        <div className="overflow-x-auto border border-[#E5E0D8] bg-[#FAF8F5]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
              <tr>
                <th className="px-4 py-3 font-medium">Dress</th>
                {allMatrixSizeColumns.map((sz) => (
                  <th key={sz} className="px-2.5 py-3 text-center font-medium">
                    {sz}
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {filtered.map((prod) => {
                const currentSizes = stockDrafts[prod.id] || prod.sizes;
                const totalUnits = currentSizes.reduce((s, x) => s + x.stock, 0);
                return (
                  <tr key={prod.id} className="hover:bg-[#F2EEE8]/45">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {prod.images[0]?.url ? (
                          <img
                            src={prod.images[0].url}
                            alt={prod.title}
                            className="h-12 w-9 object-cover bg-[#F2EEE8]"
                          />
                        ) : (
                          <div className="h-12 w-9 border border-[#E5E0D8] bg-[#F2EEE8]" />
                        )}
                        <div>
                          <p className="font-medium text-[#1F1D1B]">{prod.title}</p>
                          <p className="text-[11px] text-[#6A635B]">
                            {prod.primaryColorName} · {formatINR(prod.price, sym)}
                          </p>
                        </div>
                      </div>
                    </td>
                    {allMatrixSizeColumns.map((szCode) => {
                      const entry = currentSizes.find((s) => s.size === szCode);
                      if (!entry) {
                        return (
                          <td key={szCode} className="px-2 py-3 text-center text-[#6A635B]">
                            —
                          </td>
                        );
                      }
                      const isLow = entry.stock <= threshold;
                      return (
                        <td key={szCode} className="px-2 py-3 text-center">
                          <input
                            type="number"
                            min={0}
                            value={entry.stock}
                            onChange={(e) => {
                              const nextVal = Math.max(0, parseInt(e.target.value || '0', 10));
                              const updated = currentSizes.map((item) =>
                                item.size === szCode ? { ...item, stock: nextVal } : item
                              );
                              setStockDrafts((prev) => ({ ...prev, [prod.id]: updated }));
                            }}
                            className={`w-14 border px-2 py-1.5 text-center text-xs font-medium focus:outline-none ${
                              entry.stock === 0
                                ? 'border-[#1F1D1B] bg-[#1F1D1B]/10 text-[#1F1D1B]'
                                : isLow
                                ? 'border-[#8C4A32] bg-[#8C4A32]/10 text-[#8C4A32]'
                                : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B]'
                            }`}
                          />
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right font-medium text-[#1F1D1B]">
                      {totalUnits} pcs
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveMatrixRow(prod.id, prod.sizes)}
                        className="bg-[#1F1D1B] px-3 py-1.5 text-[11px] uppercase tracking-wider text-[#FAF8F5] hover:bg-[#8C4A32]"
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#E5E0D8] bg-[#FAF8F5]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
              <tr>
                <th className="px-4 py-3 font-medium">Dress</th>
                <th className="px-4 py-3 font-medium">Category & Fibre</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Sizes & Stock</th>
                <th className="px-4 py-3 font-medium">Placement</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]">
              {filtered.map((prod) => (
                <tr key={prod.id} className="hover:bg-[#F2EEE8]/50">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3.5">
                      {prod.images[0]?.url ? (
                        <img
                          src={prod.images[0].url}
                          alt={prod.title}
                          className="h-14 w-10 object-cover bg-[#F2EEE8]"
                        />
                      ) : (
                        <div className="h-14 w-10 border border-[#E5E0D8] bg-[#F2EEE8]" />
                      )}
                      <div>
                        <p className="font-medium text-sm text-[#1F1D1B]">{prod.title}</p>
                        <p className="text-[11px] text-[#6A635B]">{prod.subtitle}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-[#1F1D1B]">{prod.silhouette}</div>
                    <div className="text-[11px] text-[#6A635B]">{prod.fabricCategory}</div>
                  </td>
                  <td className="px-4 py-3.5 font-editorial text-lg text-[#1F1D1B]">
                    {formatINR(prod.price, sym)}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {prod.sizes.map((sz) => (
                        <span
                          key={sz.size}
                          className={`border px-1.5 py-0.5 text-[10px] ${
                            sz.stock === 0
                              ? 'border-[#E5E0D8] text-[#6A635B]/50 line-through'
                              : sz.stock <= threshold
                              ? 'border-[#8C4A32] bg-[#8C4A32]/10 text-[#8C4A32] font-medium'
                              : 'border-[#E5E0D8] text-[#1F1D1B]'
                          }`}
                        >
                          {sz.size}:{sz.stock}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 space-y-1">
                    <span
                      className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                        prod.active
                          ? 'border-[#5D634A] bg-[#5D634A]/10 text-[#3F4431]'
                          : 'border-[#E5E0D8] text-[#6A635B]'
                      }`}
                    >
                      {prod.active ? 'Published' : 'Draft'}
                    </span>
                    <div className="text-[10px] text-[#6A635B]">
                      {[
                        prod.isNew ? 'New Arrivals' : '',
                        prod.featured ? 'Homepage Featured' : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Shop Grid'}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditor(prod)}
                      className="inline-flex items-center gap-1 border border-[#1F1D1B] px-2.5 py-1 text-[11px] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(prod.id, prod.title)}
                      className="inline-flex items-center border border-[#E5E0D8] p-1.5 text-[#6A635B] hover:border-[#8C4A32] hover:text-[#8C4A32]"
                      title="Delete dress"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#6A635B]">
                    No dresses added yet. Click &ldquo;Add New Dress&rdquo; to create your first product.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* FULL DRESS EDITOR DRAWER WITH "OTHER" CUSTOM INPUTS & STOREFRONT PLACEMENT */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close product editor"
            onClick={() => setEditingProduct(null)}
            className="fixed inset-0 bg-[#1F1D1B]/40"
          />

          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 flex h-full w-full max-w-3xl flex-col border-l border-[#E5E0D8] bg-[#FAF8F5] shadow-2xl overflow-y-auto"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-6 py-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
                  {editingProduct.id ? 'Edit Dress & Placement' : 'Add New Dress'}
                </p>
                <h3 className="font-editorial text-2xl text-[#1F1D1B]">
                  {editingProduct.title || 'New Dress'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#8C4A32] px-5 py-2 text-xs uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#723A26]"
                >
                  {saving ? 'Saving...' : 'Save & Place Dress'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="p-1.5 text-[#1F1D1B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6 text-xs">
              {saveError && (
                <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-3 text-xs text-[#8C4A32]">
                  {saveError}
                </div>
              )}

              {/* Basic Info + "Other" Enabled Dropdowns */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Dress Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.title}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, title: e.target.value })
                    }
                    placeholder="Dress name"
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Subtitle (Color · Fabric Note)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.subtitle}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, subtitle: e.target.value })
                    }
                    placeholder="e.g. Burnt Terracotta · Handloom Linen"
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Price ({sym}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: Number(e.target.value || 0),
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Compare-At Price ({sym}, optional)
                  </label>
                  <input
                    type="number"
                    value={editingProduct.compareAtPrice || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                {/* Silhouette with Other option */}
                <SelectWithOther
                  label="Silhouette / Category (includes Other)"
                  options={silhouetteOptions}
                  value={editingProduct.silhouette}
                  onChange={(val) =>
                    setEditingProduct({ ...editingProduct, silhouette: val })
                  }
                  otherPlaceholder="Enter custom silhouette (e.g. Kaftan, Shirt Dress, Anarkali, Co-ord)"
                />

                {/* Fabric Category with Other option */}
                <SelectWithOther
                  label="Fabric Category (includes Other)"
                  options={fabricOptions}
                  value={editingProduct.fabricCategory}
                  onChange={(val) =>
                    setEditingProduct({ ...editingProduct, fabricCategory: val })
                  }
                  otherPlaceholder="Enter custom fabric (e.g. Mulmul Cotton, Organza, Raw Silk)"
                />

                {/* Occasion with Other option */}
                <SelectWithOther
                  label="Occasion (includes Other)"
                  options={occasionOptions}
                  value={editingProduct.occasion}
                  onChange={(val) =>
                    setEditingProduct({ ...editingProduct, occasion: val })
                  }
                  otherPlaceholder="Enter custom occasion (e.g. Resort, Party, Bridal, Casual)"
                />

                {/* Length with Other option */}
                <SelectWithOther
                  label="Garment Length (includes Other)"
                  options={lengthOptions}
                  value={editingProduct.length}
                  onChange={(val) =>
                    setEditingProduct({ ...editingProduct, length: val })
                  }
                  otherPlaceholder="Enter custom length (e.g. Mini, Knee-Length, Floor-Length)"
                />

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Primary Color Name
                  </label>
                  <input
                    type="text"
                    value={editingProduct.primaryColorName}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        primaryColorName: e.target.value,
                      })
                    }
                    placeholder="e.g. Burnt Terracotta"
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Primary Swatch Hex
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editingProduct.primaryColorHex || '#8C4A32'}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          primaryColorHex: e.target.value,
                        })
                      }
                      className="h-9 w-12 border border-[#E5E0D8] bg-transparent"
                    />
                    <input
                      type="text"
                      value={editingProduct.primaryColorHex}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          primaryColorHex: e.target.value,
                        })
                      }
                      className="flex-1 border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* EXTRA COLORS & PER-COLOR PHOTOS (NO DUPLICATE DRESS SLOTS NEEDED) */}
              <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1F1D1B]">
                      Extra Colors & Photos (Same Dress)
                    </p>
                    <p className="text-[11px] text-[#6A635B]">
                      Add other colors right here with their own photos. Tapping a color on the
                      product page swaps only the photos and records the chosen color on the order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        colorSwatches: [
                          ...(editingProduct.colorSwatches || []),
                          {
                            name: '',
                            hex: '#5D634A',
                            images: [{ url: '', label: 'Front view' }],
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 border border-[#1F1D1B] bg-[#FAF8F5] px-3 py-1.5 text-[11px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Extra Color</span>
                  </button>
                </div>

                {(() => {
                  const primaryLower = (editingProduct.primaryColorName || '').trim().toLowerCase();
                  const extraEntries = (editingProduct.colorSwatches || [])
                    .map((sw, rawIdx) => ({ sw, rawIdx }))
                    .filter(
                      ({ sw }) =>
                        !(primaryLower && sw.name.trim().toLowerCase() === primaryLower)
                    );

                  if (extraEntries.length === 0) {
                    return (
                      <p className="text-[11px] italic text-[#6A635B]">
                        No extra colors added yet. Click &ldquo;Add Extra Color&rdquo; to attach a
                        second or third shade to this dress.
                      </p>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      {extraEntries.map(({ sw, rawIdx }) => {
                        const swImages =
                          sw.images && sw.images.length > 0
                            ? sw.images
                            : [{ url: '', label: 'Front view' }];
                        return (
                          <div
                            key={rawIdx}
                            className="border border-[#E5E0D8] bg-[#F2EEE8]/50 p-3.5 space-y-3"
                          >
                            <div className="flex flex-wrap items-end gap-3">
                              <div className="flex-1 min-w-[160px]">
                                <label className="block text-[10px] uppercase tracking-wider text-[#6A635B] mb-1">
                                  Color Name *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={sw.name}
                                  onChange={(e) => {
                                    const next = [...(editingProduct.colorSwatches || [])];
                                    next[rawIdx] = { ...next[rawIdx], name: e.target.value };
                                    setEditingProduct({
                                      ...editingProduct,
                                      colorSwatches: next,
                                    });
                                  }}
                                  placeholder="e.g. Moss Olive, Indigo, Ecru"
                                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] uppercase tracking-wider text-[#6A635B] mb-1">
                                  Swatch Hex
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="color"
                                    value={sw.hex || '#5D634A'}
                                    onChange={(e) => {
                                      const next = [...(editingProduct.colorSwatches || [])];
                                      next[rawIdx] = { ...next[rawIdx], hex: e.target.value };
                                      setEditingProduct({
                                        ...editingProduct,
                                        colorSwatches: next,
                                      });
                                    }}
                                    className="h-8 w-10 border border-[#E5E0D8] bg-transparent"
                                  />
                                  <input
                                    type="text"
                                    value={sw.hex}
                                    onChange={(e) => {
                                      const next = [...(editingProduct.colorSwatches || [])];
                                      next[rawIdx] = { ...next[rawIdx], hex: e.target.value };
                                      setEditingProduct({
                                        ...editingProduct,
                                        colorSwatches: next,
                                      });
                                    }}
                                    className="w-24 border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1.5 font-mono text-[11px]"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingProduct({
                                    ...editingProduct,
                                    colorSwatches: (editingProduct.colorSwatches || []).filter(
                                      (_, i) => i !== rawIdx
                                    ),
                                  })
                                }
                                className="inline-flex items-center gap-1 border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5 text-[11px] text-[#6A635B] hover:border-[#8C4A32] hover:text-[#8C4A32]"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Remove</span>
                              </button>
                            </div>

                            {/* Photos for this extra color */}
                            <div className="space-y-2 border-t border-[#E5E0D8] pt-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] uppercase tracking-wider text-[#6A635B]">
                                  Photos for {sw.name || 'this color'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...(editingProduct.colorSwatches || [])];
                                    next[rawIdx] = {
                                      ...next[rawIdx],
                                      images: [
                                        ...swImages,
                                        { url: '', label: `${sw.name || 'Color'} view` },
                                      ],
                                    };
                                    setEditingProduct({
                                      ...editingProduct,
                                      colorSwatches: next,
                                    });
                                  }}
                                  className="text-[11px] text-[#8C4A32] underline"
                                >
                                  + Add Photo
                                </button>
                              </div>

                              {swImages.map((img, imgIdx) => (
                                <div
                                  key={imgIdx}
                                  className="flex flex-wrap items-center gap-2.5 bg-[#FAF8F5] border border-[#E5E0D8] p-2"
                                >
                                  {img.url ? (
                                    <img
                                      src={img.url}
                                      alt={img.label || 'Color preview'}
                                      className="h-12 w-9 object-cover bg-[#E5E0D8]"
                                    />
                                  ) : (
                                    <div className="h-12 w-9 border border-[#E5E0D8] bg-[#E5E0D8] flex items-center justify-center text-[8px] text-[#6A635B]">
                                      Empty
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-[160px] space-y-1">
                                    <input
                                      type="text"
                                      value={img.url}
                                      onChange={(e) => {
                                        const next = [...(editingProduct.colorSwatches || [])];
                                        const imgs = [...swImages];
                                        imgs[imgIdx] = { ...imgs[imgIdx], url: e.target.value };
                                        next[rawIdx] = { ...next[rawIdx], images: imgs };
                                        setEditingProduct({
                                          ...editingProduct,
                                          colorSwatches: next,
                                        });
                                      }}
                                      placeholder="/images/... or https://..."
                                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1 text-[11px]"
                                    />
                                    <input
                                      type="text"
                                      value={img.label}
                                      onChange={(e) => {
                                        const next = [...(editingProduct.colorSwatches || [])];
                                        const imgs = [...swImages];
                                        imgs[imgIdx] = { ...imgs[imgIdx], label: e.target.value };
                                        next[rawIdx] = { ...next[rawIdx], images: imgs };
                                        setEditingProduct({
                                          ...editingProduct,
                                          colorSwatches: next,
                                        });
                                      }}
                                      placeholder="Caption (optional)"
                                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1 text-[11px]"
                                    />
                                  </div>
                                  <label className="cursor-pointer inline-flex items-center gap-1 border border-[#1F1D1B] px-2.5 py-1 text-[10px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]">
                                    <Upload className="h-3 w-3" />
                                    <span>
                                      {uploadingColorKey === `${rawIdx}-${imgIdx}`
                                        ? 'Uploading...'
                                        : 'Upload'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleUploadColorImage(f, rawIdx, imgIdx);
                                      }}
                                    />
                                  </label>
                                  {swImages.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...(editingProduct.colorSwatches || [])];
                                        next[rawIdx] = {
                                          ...next[rawIdx],
                                          images: swImages.filter((_, i) => i !== imgIdx),
                                        };
                                        setEditingProduct({
                                          ...editingProduct,
                                          colorSwatches: next,
                                        });
                                      }}
                                      className="p-1 text-[#6A635B] hover:text-[#8C4A32]"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* WHERE TO PLACE ON WEBSITE */}
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/65 p-4 space-y-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1F1D1B]">
                  Where to Place This Dress on the Website
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.active}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, active: e.target.checked })
                      }
                      className="accent-[#8C4A32]"
                    />
                    <span>Publish Live in Shop Collection (/shop)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.isNew}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isNew: e.target.checked })
                      }
                      className="accent-[#8C4A32]"
                    />
                    <span>Place in Homepage &ldquo;New Arrivals&rdquo;</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.featured}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, featured: e.target.checked })
                      }
                      className="accent-[#8C4A32]"
                    />
                    <span>Feature at Top of Default Sort</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#8C4A32] font-medium">
                    <input
                      type="checkbox"
                      checked={placeInSilhouetteStrip}
                      onChange={(e) => setPlaceInSilhouetteStrip(e.target.checked)}
                      className="accent-[#8C4A32]"
                    />
                    <span>
                      Also Place &ldquo;{editingProduct.silhouette || 'Category'}&rdquo; Card in
                      Homepage Silhouette Strip
                    </span>
                  </label>
                </div>
              </div>

              {/* Gallery Images + Direct Upload */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#1F1D1B]">
                    Gallery Photos (Front, Back, Weave Close-Up, Movement)
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        images: [...editingProduct.images, { url: '', label: '' }],
                      })
                    }
                    className="border border-[#1F1D1B] px-2.5 py-1 text-[11px]"
                  >
                    + Add Photo Slot
                  </button>
                </div>

                {editingProduct.images.map((img, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center gap-3 border border-[#E5E0D8] bg-[#F2EEE8]/45 p-3"
                  >
                    {img.url ? (
                      <img
                        src={img.url}
                        alt={img.label || 'Preview'}
                        className="h-16 w-12 object-cover bg-[#E5E0D8]"
                      />
                    ) : (
                      <div className="h-16 w-12 border border-[#E5E0D8] bg-[#E5E0D8] flex items-center justify-center text-[9px] text-[#6A635B]">
                        Empty
                      </div>
                    )}
                    <div className="flex-1 min-w-[200px] space-y-1.5">
                      <input
                        type="text"
                        value={img.url}
                        onChange={(e) => {
                          const next = [...editingProduct.images];
                          next[idx] = { ...next[idx], url: e.target.value };
                          setEditingProduct({ ...editingProduct, images: next });
                        }}
                        placeholder="/images/... or https://..."
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5"
                      />
                      <input
                        type="text"
                        value={img.label}
                        onChange={(e) => {
                          const next = [...editingProduct.images];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setEditingProduct({ ...editingProduct, images: next });
                        }}
                        placeholder="Caption (e.g. Back view)"
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5"
                      />
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1 border border-[#1F1D1B] bg-[#FAF8F5] px-3 py-1.5 text-[11px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]">
                      <Upload className="h-3 w-3" />
                      <span>{uploadingIdx === idx ? 'Uploading...' : 'Upload File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadImage(f, idx);
                        }}
                      />
                    </label>
                    {editingProduct.images.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            images: editingProduct.images.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-[#6A635B] hover:text-[#8C4A32]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Per-Size Stock & SKUs + Add Custom "Other" Size */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#1F1D1B]">
                    Sizes, Stock & SKUs (XS–XXL or Add Custom / Free Size)
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customSizeInput}
                      onChange={(e) => setCustomSizeInput(e.target.value)}
                      placeholder="Other size (e.g. FREE SIZE, 3XL)"
                      className="border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSize}
                      className="border border-[#1F1D1B] px-2.5 py-1 text-[11px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                    >
                      + Add Other Size
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {editingProduct.sizes.map((sz, idx) => (
                    <div key={sz.size} className="border border-[#E5E0D8] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <strong className="text-xs">Size {sz.size}</strong>
                        {editingProduct.sizes.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                sizes: editingProduct.sizes.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-[10px] text-[#6A635B] hover:text-[#8C4A32]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="number"
                        min={0}
                        value={sz.stock}
                        onChange={(e) => {
                          const next = [...editingProduct.sizes];
                          next[idx] = {
                            ...next[idx],
                            stock: Math.max(0, parseInt(e.target.value || '0', 10)),
                          };
                          setEditingProduct({ ...editingProduct, sizes: next });
                        }}
                        placeholder="Stock qty"
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1"
                      />
                      <input
                        type="text"
                        value={sz.sku}
                        onChange={(e) => {
                          const next = [...editingProduct.sizes];
                          next[idx] = { ...next[idx], sku: e.target.value };
                          setEditingProduct({ ...editingProduct, sizes: next });
                        }}
                        placeholder="SKU"
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1 font-mono text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Copy & Specs */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    1-Line Garment Specs
                  </label>
                  <input
                    type="text"
                    value={editingProduct.shortSpecs}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, shortSpecs: e.target.value })
                    }
                    placeholder="e.g. 100% handloom cotton, French seams, side pockets, hits mid-calf."
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Model & Fit Note
                  </label>
                  <input
                    type="text"
                    value={editingProduct.modelFitNote}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, modelFitNote: e.target.value })
                    }
                    placeholder='e.g. Model is 5&apos;6" wearing size S. Relaxed fit.'
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={editingProduct.description}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Construction & Fabric Bullet Points (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={editingProduct.garmentDetails.join('\n')}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        garmentDetails: e.target.value.split('\n').filter((x) => x.trim()),
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Wash & Care Instructions (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={editingProduct.fabricAndCare.join('\n')}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        fabricAndCare: e.target.value.split('\n').filter((x) => x.trim()),
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
