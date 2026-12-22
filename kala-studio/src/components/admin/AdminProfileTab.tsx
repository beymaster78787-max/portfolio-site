'use client';

import React, { useState } from 'react';
import { Check, Save } from 'lucide-react';
import { KalaDatabase, StoreSettings } from '@/lib/types';

const inputCls =
  'w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs focus:border-[#8C4A32] focus:outline-none';
const labelCls = 'block text-[11px] uppercase tracking-wider text-[#6A635B] mb-1';

export function AdminProfileTab({
  db,
  adminEmail,
  onRefresh,
  onEmailChanged,
}: {
  db: KalaDatabase;
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onEmailChanged: (email: string) => void;
}) {
  const [draft, setDraft] = useState<StoreSettings>(() => JSON.parse(JSON.stringify(db.settings)));
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acctSaving, setAcctSaving] = useState(false);
  const [acctMsg, setAcctMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const footer = draft.footer || { heading: '', text: '', bottomNote: '' };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const saveStore = async () => {
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save.');
      } else {
        await onRefresh();
        notify('Store profile saved — live on the website');
      }
    } finally {
      setSaving(false);
    }
  };

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAcctMsg(null);
    if (newPassword && newPassword !== confirmPassword) {
      setAcctMsg({ ok: false, text: 'New password and confirmation do not match.' });
      return;
    }
    setAcctSaving(true);
    try {
      const res = await fetch('/api/admin/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newEmail: newEmail.trim() || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAcctMsg({ ok: false, text: data.error || 'Could not update account.' });
      } else {
        setAcctMsg({ ok: true, text: 'Admin account updated.' });
        onEmailChanged(data.email);
        setCurrentPassword('');
        setNewEmail('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setAcctSaving(false);
    }
  };

  return (
    <div className="space-y-8 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
        <div>
          <h2 className="font-editorial text-2xl text-[#1F1D1B]">Store Profile</h2>
          <p className="text-[#6A635B]">
            Store name, contact details, front-page footer content and your admin login.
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
            onClick={saveStore}
            disabled={saving}
            className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-5 py-2 uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#723A26]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Store Profile'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-[#8C4A32] bg-[#8C4A32]/10 p-3 text-[#8C4A32]">{error}</div>
      )}

      {/* Store identity */}
      <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
        <h3 className="font-editorial text-xl text-[#1F1D1B]">Store Name & Contact</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Store Name</label>
            <input
              className={inputCls}
              value={draft.storeName}
              onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Header Wordmark (shown in the centre of the top bar)</label>
            <input
              className={inputCls}
              value={draft.wordmark}
              onChange={(e) => setDraft({ ...draft, wordmark: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Tagline</label>
            <input
              className={inputCls}
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Support Email</label>
            <input
              type="email"
              className={inputCls}
              value={draft.supportEmail}
              onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Instagram Handle</label>
            <input
              className={inputCls}
              value={draft.instagramHandle}
              onChange={(e) => setDraft({ ...draft, instagramHandle: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>WhatsApp Number (digits with country code)</label>
            <input
              className={inputCls}
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>WhatsApp Display Text</label>
            <input
              className={inputCls}
              value={draft.whatsappDisplay}
              onChange={(e) => setDraft({ ...draft, whatsappDisplay: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Studio Address</label>
            <input
              className={inputCls}
              value={draft.studioAddress}
              onChange={(e) => setDraft({ ...draft, studioAddress: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Dispatch Note (footer, &ldquo;Studio&rdquo; column)</label>
            <input
              className={inputCls}
              value={draft.dispatchHoursNote}
              onChange={(e) => setDraft({ ...draft, dispatchHoursNote: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Front page footer content */}
      <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4">
        <h3 className="font-editorial text-xl text-[#1F1D1B]">Front Page Footer Content</h3>
        <p className="text-[#6A635B]">Appears at the bottom of every page on the website.</p>
        <div>
          <label className={labelCls}>Footer Heading</label>
          <input
            className={inputCls}
            value={footer.heading}
            onChange={(e) => setDraft({ ...draft, footer: { ...footer, heading: e.target.value } })}
            placeholder="e.g. Made slowly, worn often"
          />
        </div>
        <div>
          <label className={labelCls}>Footer Paragraph</label>
          <textarea
            rows={3}
            className={inputCls}
            value={footer.text}
            onChange={(e) => setDraft({ ...draft, footer: { ...footer, text: e.target.value } })}
            placeholder="A short note about your studio, craft or care promise."
          />
        </div>
        <div>
          <label className={labelCls}>Bottom Line (after the © year and store name)</label>
          <input
            className={inputCls}
            value={footer.bottomNote}
            onChange={(e) =>
              setDraft({ ...draft, footer: { ...footer, bottomNote: e.target.value } })
            }
            placeholder="e.g. All garments cut and finished in India."
          />
        </div>
      </div>

      {/* Admin account */}
      <form
        onSubmit={saveAccount}
        className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4"
      >
        <h3 className="font-editorial text-xl text-[#1F1D1B]">Admin Login Profile</h3>
        <p className="text-[#6A635B]">
          Signed in as <strong className="text-[#1F1D1B]">{adminEmail}</strong>. Enter your current
          password to change your login email or password.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelCls}>Current Password *</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              className={inputCls}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>New Login Email (leave blank to keep)</label>
            <input
              type="email"
              autoComplete="off"
              className={inputCls}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>New Password (8+ chars, letter + number)</label>
            <input
              type="password"
              autoComplete="new-password"
              className={inputCls}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Confirm New Password</label>
            <input
              type="password"
              autoComplete="new-password"
              className={inputCls}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
        </div>
        {acctMsg && (
          <div
            className={`border p-3 ${
              acctMsg.ok
                ? 'border-[#5D634A] bg-[#5D634A]/10 text-[#3F4431]'
                : 'border-[#8C4A32] bg-[#8C4A32]/10 text-[#8C4A32]'
            }`}
          >
            {acctMsg.text}
          </div>
        )}
        <button
          type="submit"
          disabled={acctSaving}
          className="bg-[#1F1D1B] px-5 py-2 uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#8C4A32]"
        >
          {acctSaving ? 'Updating...' : 'Update Admin Login'}
        </button>
      </form>
    </div>
  );
}
