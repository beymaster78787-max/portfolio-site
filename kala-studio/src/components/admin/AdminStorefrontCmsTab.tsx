'use client';

import React, { useState } from 'react';
import { Check, Plus, Save, Trash2, Upload } from 'lucide-react';
import { Coupon, KalaDatabase, StoreSettings } from '@/lib/types';

export function AdminStorefrontCmsTab({
  db,
  onRefresh,
}: {
  db: KalaDatabase;
  onRefresh: () => Promise<void>;
}) {
  const [section, setSection] = useState<
    'brand' | 'homepage' | 'sizechart' | 'pages' | 'shipping' | 'coupons'
  >('homepage');

  const [draft, setDraft] = useState<StoreSettings>(() =>
    JSON.parse(JSON.stringify(db.settings))
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // New coupon draft
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<'percentage' | 'flat'>('percentage');
  const [newValue, setNewValue] = useState(0);
  const [newMinAmount, setNewMinAmount] = useState(0);
  const [newDesc, setNewDesc] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        await onRefresh();
        notify('Website content & central settings saved live');
      }
    } finally {
      setSaving(false);
    }
  };

  const uploadToField = async (file: File, onUrl: (url: string) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok && data.url) {
      onUrl(data.url);
      notify('Photo uploaded — click Save Changes to publish');
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;
    const payload: Coupon = {
      id: '',
      code: newCode.trim().toUpperCase(),
      type: newType,
      value: Number(newValue),
      minOrderAmount: Number(newMinAmount),
      description: newDesc.trim() || `${newCode.toUpperCase()} studio offer`,
      active: true,
      usageCount: 0,
    };
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setNewCode('');
      setNewDesc('');
      await onRefresh();
      notify('Promo code created');
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...coupon, active: !coupon.active }),
    });
    await onRefresh();
  };

  const handleDeleteCoupon = async (id: string) => {
    await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Sub-tabs + Sticky Save Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div className="flex flex-wrap border border-[#E5E0D8] bg-[#F2EEE8]">
          {[
            { id: 'homepage', label: 'Homepage & Lookbooks' },
            { id: 'brand', label: 'Brand & Announcement' },
            { id: 'sizechart', label: 'Size & Fit Chart' },
            { id: 'pages', label: 'Info Pages' },
            { id: 'shipping', label: 'Shipping, COD & Payments' },
            { id: 'coupons', label: 'Promo Codes' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as typeof section)}
              className={`px-3.5 py-2 text-xs uppercase tracking-[0.12em] transition-colors ${
                section === tab.id
                  ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                  : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {toast && (
            <span className="inline-flex items-center gap-1.5 bg-[#1F1D1B] px-3 py-1.5 text-xs text-[#FAF8F5]">
              <Check className="h-3.5 w-3.5 text-[#CBB9A3]" />
              <span>{toast}</span>
            </span>
          )}
          {section !== 'coupons' && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSettings}
              className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-5 py-2 text-xs uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#723A26]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Website Changes'}</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: HOMEPAGE & LOOKBOOKS */}
      {section === 'homepage' && (
        <div className="space-y-8 text-xs">
          {/* Hero Banner */}
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
            <h3 className="font-editorial text-2xl text-[#1F1D1B]">
              1. Homepage Hero Lookbook Banner
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <div className="aspect-video overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center">
                  {draft.hero.image ? (
                    <img
                      src={draft.hero.image}
                      alt="Hero preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-[#6A635B]">No hero image uploaded</span>
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={draft.hero.image}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, image: e.target.value } })
                    }
                    className="flex-1 border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1 border border-[#1F1D1B] px-3 py-1.5 hover:bg-[#1F1D1B] hover:text-[#FAF8F5]">
                    <Upload className="h-3 w-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          uploadToField(f, (url) =>
                            setDraft({ ...draft, hero: { ...draft.hero, image: url } })
                          );
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="md:col-span-7 space-y-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Eyebrow Label
                  </label>
                  <input
                    type="text"
                    value={draft.hero.eyebrow}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Editorial Hero Title
                  </label>
                  <input
                    type="text"
                    value={draft.hero.title}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, title: e.target.value } })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Hero Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={draft.hero.subtitle}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, subtitle: e.target.value } })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                      CTA Button Text
                    </label>
                    <input
                      type="text"
                      value={draft.hero.ctaText}
                      onChange={(e) =>
                        setDraft({ ...draft, hero: { ...draft.hero, ctaText: e.target.value } })
                      }
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                      CTA Target Path
                    </label>
                    <input
                      type="text"
                      value={draft.hero.ctaHref}
                      onChange={(e) =>
                        setDraft({ ...draft, hero: { ...draft.hero, ctaHref: e.target.value } })
                      }
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Shop by Silhouette Strip */}
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">
                2. &ldquo;Shop by Silhouette&rdquo; 3:4 Portrait Strip
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    silhouettes: [
                      ...draft.silhouettes,
                      {
                        id: `sil-${Date.now()}`,
                        name: 'Other',
                        label: 'Other Category',
                        subtitle: '',
                        image: '',
                        visible: true,
                      },
                    ],
                  })
                }
                className="border border-[#1F1D1B] px-3 py-1.5 text-xs hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
              >
                + Add Other Category Card
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {draft.silhouettes.map((sil, idx) => (
                <div key={sil.id} className="border border-[#E5E0D8] bg-[#F2EEE8]/45 p-3 space-y-2">
                  <div className="aspect-[3/4] overflow-hidden bg-[#E5E0D8] flex items-center justify-center">
                    {sil.image ? (
                      <img src={sil.image} alt={sil.label} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[11px] text-[#6A635B]">No photo</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sil.visible}
                        onChange={(e) => {
                          const next = [...draft.silhouettes];
                          next[idx] = { ...next[idx], visible: e.target.checked };
                          setDraft({ ...draft, silhouettes: next });
                        }}
                        className="accent-[#8C4A32]"
                      />
                      <span>Visible</span>
                    </label>
                    {draft.silhouettes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            silhouettes: draft.silhouettes.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-[10px] text-[#6A635B] hover:text-[#8C4A32]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={sil.label}
                    onChange={(e) => {
                      const next = [...draft.silhouettes];
                      next[idx] = {
                        ...next[idx],
                        label: e.target.value,
                        name: e.target.value || 'Other',
                      };
                      setDraft({ ...draft, silhouettes: next });
                    }}
                    placeholder="Category name (e.g. Kaftan)"
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1"
                  />
                  <input
                    type="text"
                    value={sil.subtitle}
                    onChange={(e) => {
                      const next = [...draft.silhouettes];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setDraft({ ...draft, silhouettes: next });
                    }}
                    placeholder="Fabric caption"
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1"
                  />
                  <label className="cursor-pointer flex items-center justify-center gap-1 border border-[#1F1D1B] bg-[#FAF8F5] py-1 text-[11px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]">
                    <Upload className="h-3 w-3" />
                    <span>Replace 3:4 Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          uploadToField(f, (url) => {
                            const next = [...draft.silhouettes];
                            next[idx] = { ...next[idx], image: url };
                            setDraft({ ...draft, silhouettes: next });
                          });
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Asymmetric 2-Column Brand Story Block */}
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
            <h3 className="font-editorial text-2xl text-[#1F1D1B]">
              3. Asymmetric 2-Column Editorial Story Block
            </h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="md:col-span-4">
                <div className="aspect-[3/4] max-w-[220px] overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8] flex items-center justify-center">
                  {draft.brandStoryBlock.image ? (
                    <img
                      src={draft.brandStoryBlock.image}
                      alt="Story block"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-[#6A635B]">No photo</span>
                  )}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={draft.brandStoryBlock.image}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brandStoryBlock: { ...draft.brandStoryBlock, image: e.target.value },
                      })
                    }
                    className="flex-1 border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1.5"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-1 border border-[#1F1D1B] px-2.5 py-1.5">
                    <Upload className="h-3 w-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          uploadToField(f, (url) =>
                            setDraft({
                              ...draft,
                              brandStoryBlock: { ...draft.brandStoryBlock, image: url },
                            })
                          );
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="md:col-span-8 space-y-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Eyebrow
                  </label>
                  <input
                    type="text"
                    value={draft.brandStoryBlock.eyebrow}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brandStoryBlock: { ...draft.brandStoryBlock, eyebrow: e.target.value },
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={draft.brandStoryBlock.heading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brandStoryBlock: { ...draft.brandStoryBlock, heading: e.target.value },
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Paragraph 1
                  </label>
                  <textarea
                    rows={2}
                    value={draft.brandStoryBlock.paragraph1}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brandStoryBlock: { ...draft.brandStoryBlock, paragraph1: e.target.value },
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Paragraph 2
                  </label>
                  <textarea
                    rows={2}
                    value={draft.brandStoryBlock.paragraph2}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brandStoryBlock: { ...draft.brandStoryBlock, paragraph2: e.target.value },
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                    Photo Caption
                  </label>
                  <input
                    type="text"
                    value={draft.brandStoryBlock.imageCaption}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        brandStoryBlock: { ...draft.brandStoryBlock, imageCaption: e.target.value },
                      })
                    }
                    className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: BRAND & ANNOUNCEMENT BAR */}
      {section === 'brand' && (
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-6 text-xs">
          <h3 className="font-editorial text-2xl text-[#1F1D1B]">
            Brand Identity, Contact & Top Announcement Bar
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Store Name
              </label>
              <input
                type="text"
                value={draft.storeName}
                onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Centered Header Wordmark
              </label>
              <input
                type="text"
                value={draft.wordmark}
                onChange={(e) => setDraft({ ...draft, wordmark: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Brand Tagline (Footer)
              </label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={draft.supportEmail}
                onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                WhatsApp Number (digits with country code)
              </label>
              <input
                type="text"
                value={draft.whatsappNumber}
                onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                WhatsApp Display Label
              </label>
              <input
                type="text"
                value={draft.whatsappDisplay}
                onChange={(e) => setDraft({ ...draft, whatsappDisplay: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Low-Stock Alert Threshold (shows &ldquo;Only X left&rdquo;)
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.lowStockThreshold}
                onChange={(e) =>
                  setDraft({ ...draft, lowStockThreshold: Number(e.target.value || 2) })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Studio Address (shown on Footer, Invoices & Return Labels)
              </label>
              <input
                type="text"
                value={draft.studioAddress}
                onChange={(e) => setDraft({ ...draft, studioAddress: e.target.value })}
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>
          </div>

          <div className="border-t border-[#E5E0D8] pt-5 space-y-3">
            <label className="inline-flex items-center gap-2 font-medium text-[#1F1D1B] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.announcement.enabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    announcement: { ...draft.announcement, enabled: e.target.checked },
                  })
                }
                className="accent-[#8C4A32]"
              />
              <span>Show Top Announcement Strip</span>
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[#6A635B] mb-1">Announcement Text</label>
                <input
                  type="text"
                  value={draft.announcement.text}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      announcement: { ...draft.announcement, text: e.target.value },
                    })
                  }
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6A635B] mb-1">Link Label</label>
                <input
                  type="text"
                  value={draft.announcement.linkText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      announcement: { ...draft.announcement, linkText: e.target.value },
                    })
                  }
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: SIZE & FIT CHART */}
      {section === 'sizechart' && (
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4 text-xs">
          <h3 className="font-editorial text-2xl text-[#1F1D1B]">
            Size & Fit Guide Chart (Inches — CM auto-calculated on Storefront)
          </h3>
          <div className="overflow-x-auto border border-[#E5E0D8]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F2EEE8] border-b border-[#E5E0D8] text-[11px] uppercase text-[#6A635B]">
                <tr>
                  <th className="px-3 py-2.5">Size</th>
                  <th className="px-3 py-2.5">UK Ref</th>
                  <th className="px-3 py-2.5">Bust (in)</th>
                  <th className="px-3 py-2.5">Waist (in)</th>
                  <th className="px-3 py-2.5">Hip (in)</th>
                  <th className="px-3 py-2.5">Midi Len (in)</th>
                  <th className="px-3 py-2.5">Maxi Len (in)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]">
                {draft.sizeChart.map((row, idx) => (
                  <tr key={row.size}>
                    <td className="px-3 py-2 font-medium">{row.size}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.ukSize}
                        onChange={(e) => {
                          const next = [...draft.sizeChart];
                          next[idx] = { ...next[idx], ukSize: e.target.value };
                          setDraft({ ...draft, sizeChart: next });
                        }}
                        className="w-20 border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1"
                      />
                    </td>
                    {(['bustIn', 'waistIn', 'hipIn', 'midiLengthIn', 'maxiLengthIn'] as const).map(
                      (field) => (
                        <td key={field} className="px-3 py-2">
                          <input
                            type="number"
                            step="0.5"
                            value={row[field]}
                            onChange={(e) => {
                              const next = [...draft.sizeChart];
                              next[idx] = {
                                ...next[idx],
                                [field]: Number(e.target.value || 0),
                              };
                              setDraft({ ...draft, sizeChart: next });
                            }}
                            className="w-20 border border-[#E5E0D8] bg-[#FAF8F5] px-2 py-1"
                          />
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
              Fitting Ease & Guidance Note
            </label>
            <textarea
              rows={2}
              value={draft.sizeGuideNote}
              onChange={(e) => setDraft({ ...draft, sizeGuideNote: e.target.value })}
              className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
            />
          </div>
        </div>
      )}

      {/* SECTION 4: INFO PAGES */}
      {section === 'pages' && (
        <div className="space-y-6 text-xs">
          {/* Our Story */}
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">Our Story Page (/our-story)</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    pages: {
                      ...draft.pages,
                      ourStory: {
                        ...draft.pages.ourStory,
                        sections: [
                          ...draft.pages.ourStory.sections,
                          { heading: '', body: '' },
                        ],
                      },
                    },
                  })
                }
                className="border border-[#1F1D1B] px-2.5 py-1 text-[11px]"
              >
                + Add Story Section
              </button>
            </div>
            <input
              type="text"
              value={draft.pages.ourStory.title}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  pages: {
                    ...draft.pages,
                    ourStory: { ...draft.pages.ourStory, title: e.target.value },
                  },
                })
              }
              className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
            />
            <textarea
              rows={2}
              value={draft.pages.ourStory.lead}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  pages: {
                    ...draft.pages,
                    ourStory: { ...draft.pages.ourStory, lead: e.target.value },
                  },
                })
              }
              className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
            />
            {draft.pages.ourStory.sections.map((sec, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 border-t border-[#E5E0D8] pt-3">
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) => {
                    const next = [...draft.pages.ourStory.sections];
                    next[idx] = { ...next[idx], heading: e.target.value };
                    setDraft({
                      ...draft,
                      pages: {
                        ...draft.pages,
                        ourStory: { ...draft.pages.ourStory, sections: next },
                      },
                    });
                  }}
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 font-medium"
                />
                <textarea
                  rows={2}
                  value={sec.body}
                  onChange={(e) => {
                    const next = [...draft.pages.ourStory.sections];
                    next[idx] = { ...next[idx], body: e.target.value };
                    setDraft({
                      ...draft,
                      pages: {
                        ...draft.pages,
                        ourStory: { ...draft.pages.ourStory, sections: next },
                      },
                    });
                  }}
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5"
                />
              </div>
            ))}
          </div>

          {/* Shipping & Returns */}
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">
                Shipping & Returns Page (/shipping-and-returns)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    pages: {
                      ...draft.pages,
                      shippingAndReturns: {
                        ...draft.pages.shippingAndReturns,
                        sections: [
                          ...draft.pages.shippingAndReturns.sections,
                          { heading: '', body: '' },
                        ],
                      },
                    },
                  })
                }
                className="border border-[#1F1D1B] px-2.5 py-1 text-[11px]"
              >
                + Add Policy Section
              </button>
            </div>
            <input
              type="text"
              value={draft.pages.shippingAndReturns.title}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  pages: {
                    ...draft.pages,
                    shippingAndReturns: {
                      ...draft.pages.shippingAndReturns,
                      title: e.target.value,
                    },
                  },
                })
              }
              className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
            />
            {draft.pages.shippingAndReturns.sections.map((sec, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 border-t border-[#E5E0D8] pt-3">
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) => {
                    const next = [...draft.pages.shippingAndReturns.sections];
                    next[idx] = { ...next[idx], heading: e.target.value };
                    setDraft({
                      ...draft,
                      pages: {
                        ...draft.pages,
                        shippingAndReturns: {
                          ...draft.pages.shippingAndReturns,
                          sections: next,
                        },
                      },
                    });
                  }}
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5 font-medium"
                />
                <textarea
                  rows={2}
                  value={sec.body}
                  onChange={(e) => {
                    const next = [...draft.pages.shippingAndReturns.sections];
                    next[idx] = { ...next[idx], body: e.target.value };
                    setDraft({
                      ...draft,
                      pages: {
                        ...draft.pages,
                        shippingAndReturns: {
                          ...draft.pages.shippingAndReturns,
                          sections: next,
                        },
                      },
                    });
                  }}
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-1.5"
                />
              </div>
            ))}
          </div>

          {/* Contact */}
          <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-3">
            <h3 className="font-editorial text-2xl text-[#1F1D1B]">Contact Page (/contact)</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-[#6A635B] mb-1">Studio Desk Hours</label>
                <input
                  type="text"
                  value={draft.pages.contact.hours}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pages: {
                        ...draft.pages,
                        contact: { ...draft.pages.contact, hours: e.target.value },
                      },
                    })
                  }
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6A635B] mb-1">
                  Custom Hemming / Appointment Note
                </label>
                <input
                  type="text"
                  value={draft.pages.contact.appointmentNote}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pages: {
                        ...draft.pages,
                        contact: { ...draft.pages.contact, appointmentNote: e.target.value },
                      },
                    })
                  }
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: SHIPPING, PINCODE, COD & PAYMENT RULES */}
      {section === 'shipping' && (
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-5 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">
                Shipping Fees, Pincode Serviceability, COD & Razorpay Gateway
              </h3>
              <p className="mt-1 text-[#6A635B]">
                For security, <code className="text-[#1F1D1B]">RAZORPAY_KEY_SECRET</code> and{' '}
                <code className="text-[#1F1D1B]">RAZORPAY_WEBHOOK_SECRET</code> stay server-only in{' '}
                <code className="text-[#1F1D1B]">.env.local</code>. Webhook URL:{' '}
                <code className="text-[#1F1D1B]">/api/store/payment/webhook</code>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                value={draft.shippingAndPayments.freeShippingThreshold}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      freeShippingThreshold: Number(e.target.value || 0),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Standard Shipping Fee (₹)
              </label>
              <input
                type="number"
                value={draft.shippingAndPayments.standardShippingFee}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      standardShippingFee: Number(e.target.value || 0),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Size Exchange Window (Days)
              </label>
              <input
                type="number"
                value={draft.shippingAndPayments.exchangeWindowDays}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      exchangeWindowDays: Number(e.target.value || 7),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                COD Handling Fee (₹)
              </label>
              <input
                type="number"
                value={draft.shippingAndPayments.codFee}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      codFee: Number(e.target.value || 0),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                COD Max Order Limit (₹)
              </label>
              <input
                type="number"
                value={draft.shippingAndPayments.codMaxAmount}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      codMaxAmount: Number(e.target.value || 0),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Merchant UPI ID (shown on UPI Gateway QR, optional)
              </label>
              <input
                type="text"
                value={draft.shippingAndPayments.merchantUpiId || ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      merchantUpiId: e.target.value,
                    },
                  })
                }
                placeholder="yourstore@upi"
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Razorpay Public Key ID (or set RAZORPAY_KEY_ID in .env.local)
              </label>
              <input
                type="text"
                value={draft.shippingAndPayments.razorpayKeyIdPlaceholder}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      razorpayKeyIdPlaceholder: e.target.value,
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 border-y border-[#E5E0D8] py-3.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.shippingAndPayments.upiEnabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      upiEnabled: e.target.checked,
                    },
                  })
                }
                className="accent-[#8C4A32]"
              />
              <span>Enable UPI Checkout</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.shippingAndPayments.cardEnabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      cardEnabled: e.target.checked,
                    },
                  })
                }
                className="accent-[#8C4A32]"
              />
              <span>Enable Credit / Debit Cards</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.shippingAndPayments.otherOnlineEnabled !== false}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      otherOnlineEnabled: e.target.checked,
                    },
                  })
                }
                className="accent-[#8C4A32]"
              />
              <span>Enable Netbanking & Other Online</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.shippingAndPayments.codEnabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      codEnabled: e.target.checked,
                    },
                  })
                }
                className="accent-[#8C4A32]"
              />
              <span>Enable Cash on Delivery (COD)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Express 2–4 Day Metro Pincode Prefixes (comma-separated)
              </label>
              <input
                type="text"
                value={draft.shippingAndPayments.expressMetroPrefixes.join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      expressMetroPrefixes: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1">
                Unserviceable Pincodes (comma-separated)
              </label>
              <input
                type="text"
                value={draft.shippingAndPayments.unserviceablePincodes.join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shippingAndPayments: {
                      ...draft.shippingAndPayments,
                      unserviceablePincodes: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  })
                }
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: PROMO CODES / COUPONS */}
      {section === 'coupons' && (
        <div className="space-y-6 text-xs">
          <form
            onSubmit={handleAddCoupon}
            className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4"
          >
            <h3 className="font-editorial text-2xl text-[#1F1D1B]">Create Promo Code</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="Promo Code"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 uppercase font-mono"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'percentage' | 'flat')}
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat INR (₹)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={newValue}
                onChange={(e) => setNewValue(Number(e.target.value))}
                placeholder="Value"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <input
                type="number"
                required
                min={0}
                value={newMinAmount}
                onChange={(e) => setNewMinAmount(Number(e.target.value))}
                placeholder="Min Order ₹"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 bg-[#8C4A32] px-4 py-2 text-xs uppercase tracking-wider text-[#FAF8F5]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create</span>
              </button>
            </div>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Description (optional)"
              className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
            />
          </form>

          <div className="border border-[#E5E0D8] bg-[#FAF8F5] divide-y divide-[#E5E0D8]">
            {db.coupons.map((cpn) => (
              <div key={cpn.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[#1F1D1B]">
                      {cpn.code}
                    </span>
                    <span className="border border-[#E5E0D8] bg-[#F2EEE8] px-2 py-0.5 text-[10px] uppercase">
                      {cpn.type === 'percentage' ? `${cpn.value}% OFF` : `₹${cpn.value} OFF`}
                    </span>
                    <span className="text-[#6A635B]">
                      Min ₹{cpn.minOrderAmount.toLocaleString('en-IN')} · Used {cpn.usageCount}×
                    </span>
                  </div>
                  <p className="mt-1 text-[#6A635B]">{cpn.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleCoupon(cpn)}
                    className={`border px-3 py-1 text-[11px] uppercase ${
                      cpn.active
                        ? 'border-[#5D634A] text-[#3F4431]'
                        : 'border-[#E5E0D8] text-[#6A635B]'
                    }`}
                  >
                    {cpn.active ? 'Active' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(cpn.id)}
                    className="p-1.5 text-[#6A635B] hover:text-[#8C4A32]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
