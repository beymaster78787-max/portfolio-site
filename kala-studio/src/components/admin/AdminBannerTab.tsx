'use client';

import React, { useState } from 'react';
import { Check, Save, Upload } from 'lucide-react';
import { KalaDatabase, StoreSettings } from '@/lib/types';

const inputCls =
  'w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs focus:border-[#8C4A32] focus:outline-none';
const labelCls = 'block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1';

export function AdminBannerTab({
  db,
  onRefresh,
}: {
  db: KalaDatabase;
  onRefresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<StoreSettings>(() => JSON.parse(JSON.stringify(db.settings)));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const hero = draft.hero;
  const overlay = hero.overlayPercent ?? 70;

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const setHero = (patch: Partial<StoreSettings['hero']>) =>
    setDraft({ ...draft, hero: { ...draft.hero, ...patch } });

  const upload = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Upload failed.');
      else {
        setHero({ image: data.url });
        notify('Photo uploaded — click Save Banner to publish');
      }
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Could not save.');
      else {
        await onRefresh();
        notify('Banner saved — live on the first page');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <h2 className="font-editorial text-2xl text-[#1F1D1B]">Homepage Banner</h2>
          <p className="text-[#6A635B]">
            The big photo at the top of the first page, plus the thin announcement strip above the
            menu.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {toast && (
            <span className="inline-flex items-center gap-1.5 bg-[#1F1D1B] px-3 py-1.5 text-[#FAF8F5]">
              <Check className="h-3.5 w-3.5 text-[#CBB9A3]" />
              <span>{toast}</span>
            </span>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-5 py-2 uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#723A26]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Banner'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-3 text-[#8C4A32]">{error}</div>
      )}

      {/* Live preview */}
      <div>
        <p className={labelCls}>Live Preview</p>
        <div className="relative h-64 w-full overflow-hidden border border-[#E5E0D8] bg-[#F2EEE8]">
          {hero.image && (
            <>
              <img src={hero.image} alt="Banner preview" className="h-full w-full object-cover" />
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#1F1D1B]/90 via-[#1F1D1B]/40 to-transparent"
                style={{ opacity: overlay / 100 }}
              />
            </>
          )}
          <div
            className={`absolute inset-0 flex items-center px-8 ${
              hero.image ? 'text-[#FAF8F5]' : 'text-[#1F1D1B]'
            }`}
          >
            <div className="max-w-sm">
              {hero.eyebrow && (
                <p className="text-[10px] uppercase tracking-[0.2em] opacity-80">{hero.eyebrow}</p>
              )}
              <p className="mt-1 font-editorial text-3xl leading-tight">{hero.title || 'Title'}</p>
              {hero.subtitle && <p className="mt-2 text-[11px] opacity-85">{hero.subtitle}</p>}
              <span className="mt-4 inline-block bg-[#FAF8F5] px-4 py-2 text-[10px] uppercase tracking-[0.16em] text-[#1F1D1B]">
                {hero.ctaText || 'Shop the Edit'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
        <h3 className="font-editorial text-xl text-[#1F1D1B]">Banner Photo & Text</h3>

        <div>
          <label className={labelCls}>Banner Photo (wide landscape works best, 16:9)</label>
          <div className="flex gap-2">
            <input
              className={inputCls}
              value={hero.image}
              onChange={(e) => setHero({ image: e.target.value })}
              placeholder="/images/... or https://..."
            />
            <label className="cursor-pointer inline-flex items-center gap-1 border border-[#1F1D1B] px-4 py-2 whitespace-nowrap hover:bg-[#1F1D1B] hover:text-[#FAF8F5]">
              <Upload className="h-3 w-3" />
              <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload(f);
                }}
              />
            </label>
            {hero.image && (
              <button
                type="button"
                onClick={() => setHero({ image: '' })}
                className="border border-[#E5E0D8] px-3 py-2 text-[#6A635B] hover:text-[#8C4A32]"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        <div>
          <label className={labelCls}>Photo Darkness Behind Text ({overlay}%)</label>
          <input
            type="range"
            min={0}
            max={100}
            value={overlay}
            onChange={(e) => setHero({ overlayPercent: Number(e.target.value) })}
            className="w-full accent-[#8C4A32]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Small Label Above Title</label>
            <input
              className={inputCls}
              value={hero.eyebrow}
              onChange={(e) => setHero({ eyebrow: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Banner Title</label>
            <input
              className={inputCls}
              value={hero.title}
              onChange={(e) => setHero({ title: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Banner Subtitle</label>
            <textarea
              rows={2}
              className={inputCls}
              value={hero.subtitle}
              onChange={(e) => setHero({ subtitle: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Button Text</label>
            <input
              className={inputCls}
              value={hero.ctaText}
              onChange={(e) => setHero({ ctaText: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Button Links To</label>
            <input
              className={inputCls}
              value={hero.ctaHref}
              onChange={(e) => setHero({ ctaHref: e.target.value })}
              placeholder="/shop"
            />
          </div>
        </div>
      </div>

      <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
        <h3 className="font-editorial text-xl text-[#1F1D1B]">Top Announcement Strip</h3>
        <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[#1F1D1B]">
          <input
            type="checkbox"
            className="accent-[#8C4A32]"
            checked={draft.announcement.enabled}
            onChange={(e) =>
              setDraft({
                ...draft,
                announcement: { ...draft.announcement, enabled: e.target.checked },
              })
            }
          />
          <span>Show the strip above the menu</span>
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className={labelCls}>Announcement Text</label>
            <input
              className={inputCls}
              value={draft.announcement.text}
              onChange={(e) =>
                setDraft({ ...draft, announcement: { ...draft.announcement, text: e.target.value } })
              }
            />
          </div>
          <div>
            <label className={labelCls}>Link Label</label>
            <input
              className={inputCls}
              value={draft.announcement.linkText}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  announcement: { ...draft.announcement, linkText: e.target.value },
                })
              }
            />
          </div>
          <div>
            <label className={labelCls}>Link Goes To</label>
            <input
              className={inputCls}
              value={draft.announcement.linkHref}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  announcement: { ...draft.announcement, linkHref: e.target.value },
                })
              }
              placeholder="/shop"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
