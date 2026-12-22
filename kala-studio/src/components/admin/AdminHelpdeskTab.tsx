'use client';

import React, { useMemo, useState } from 'react';
import { Check, Mail, MessageCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { HelpdeskTicket, HelpdeskTicketStatus, KalaDatabase } from '@/lib/types';
import { buildWhatsAppUrl, formatDateShort, formatDateTime } from '@/lib/format';

const STATUSES: HelpdeskTicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

function statusBadgeClass(st: HelpdeskTicketStatus): string {
  switch (st) {
    case 'Open':
      return 'border-[#8C4A32] bg-[#8C4A32]/10 text-[#8C4A32]';
    case 'In Progress':
      return 'border-[#1F1D1B] bg-[#F2EEE8] text-[#1F1D1B]';
    case 'Resolved':
      return 'border-[#5D634A] bg-[#5D634A]/15 text-[#3F4431]';
    case 'Closed':
      return 'border-[#E5E0D8] bg-[#E5E0D8]/60 text-[#6A635B]';
  }
}

export function AdminHelpdeskTab({
  db,
  onRefresh,
}: {
  db: KalaDatabase;
  onRefresh: () => Promise<void>;
}) {
  const tickets = db.helpdeskTickets || [];

  const [statusFilter, setStatusFilter] = useState<'ALL' | HelpdeskTicketStatus>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // Manual ticket modal (for logging WhatsApp / phone inquiries)
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newOrderNum, setNewOrderNum] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        (t.orderNumber || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, search]);

  const selected = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId]
  );

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const openTicket = (t: HelpdeskTicket) => {
    setSelectedId(t.id);
    setReplyDraft(t.replyText || '');
    setNoteDraft(t.adminNote || '');
  };

  const patchTicket = async (
    ticketId: string,
    payload: { status?: HelpdeskTicketStatus; adminNote?: string; replyText?: string },
    msg = 'Ticket updated'
  ) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/helpdesk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, ...payload }),
      });
      if (res.ok) {
        await onRefresh();
        notify(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, ticketNumber: string) => {
    if (!window.confirm(`Delete ticket ${ticketNumber}?`)) return;
    await fetch(`/api/admin/helpdesk?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (selectedId === id) setSelectedId(null);
    await onRefresh();
    notify('Ticket deleted');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/helpdesk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          phone: newPhone,
          orderNumber: newOrderNum,
          subject: newSubject,
          message: newMessage,
        }),
      });
      if (res.ok) {
        setNewOpen(false);
        setNewName('');
        setNewEmail('');
        setNewPhone('');
        setNewOrderNum('');
        setNewSubject('');
        setNewMessage('');
        await onRefresh();
        notify('Support ticket logged');
      }
    } finally {
      setSaving(false);
    }
  };

  const openCount = tickets.filter((t) => t.status === 'Open').length;
  const inProgressCount = tickets.filter((t) => t.status === 'In Progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;

  return (
    <div className="space-y-6 text-xs">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
        <div>
          <h2 className="font-editorial text-2xl text-[#1F1D1B]">Customer Helpdesk</h2>
          <p className="text-[#6A635B]">
            Messages submitted from the Contact page and inquiries logged manually from WhatsApp or phone.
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
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-4 py-2 uppercase tracking-[0.14em] text-[#FAF8F5] hover:bg-[#723A26]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Log Ticket</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6A635B]">Open</p>
          <p className="mt-1 font-editorial text-2xl text-[#8C4A32]">{openCount}</p>
        </div>
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6A635B]">In Progress</p>
          <p className="mt-1 font-editorial text-2xl text-[#1F1D1B]">{inProgressCount}</p>
        </div>
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#6A635B]">Resolved / Closed</p>
          <p className="mt-1 font-editorial text-2xl text-[#3F4431]">{resolvedCount}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6A635B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket ID, customer, subject, order..."
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] pl-9 pr-3 py-2 focus:border-[#8C4A32] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | HelpdeskTicketStatus)}
          className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
        >
          <option value="ALL">Status: All ({tickets.length})</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Tickets Table */}
      <div className="overflow-x-auto border border-[#E5E0D8] bg-[#FAF8F5]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
            <tr>
              <th className="px-4 py-3 font-medium">Ticket</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Subject</th>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Date</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D8]">
            {filtered.map((t) => (
              <tr
                key={t.id}
                onClick={() => openTicket(t)}
                className="cursor-pointer hover:bg-[#F2EEE8]/55"
              >
                <td className="px-4 py-3.5 font-mono text-[11px] font-medium text-[#1F1D1B]">
                  {t.ticketNumber}
                </td>
                <td className="px-4 py-3.5">
                  <div className="font-medium text-[#1F1D1B]">{t.name}</div>
                  <div className="text-[11px] text-[#6A635B]">
                    {t.phone || t.email || '—'}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-[#1F1D1B] max-w-[260px] truncate">
                  {t.subject}
                </td>
                <td className="px-4 py-3.5 text-[#6A635B]">{t.orderNumber || '—'}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${statusBadgeClass(
                      t.status
                    )}`}
                  >
                    {t.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right text-[#6A635B] whitespace-nowrap">
                  {formatDateShort(t.createdAt)}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openTicket(t);
                    }}
                    className="border border-[#1F1D1B] px-2.5 py-1 text-[11px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(t.id, t.ticketNumber);
                    }}
                    className="inline-flex items-center border border-[#E5E0D8] p-1.5 text-[#6A635B] hover:border-[#8C4A32] hover:text-[#8C4A32]"
                    title="Delete ticket"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-[#6A635B]">
                  {tickets.length === 0
                    ? 'No helpdesk tickets yet. Customer messages from /contact appear here automatically.'
                    : 'No tickets match your current filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Ticket Detail Slide-Over */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close ticket drawer"
            onClick={() => setSelectedId(null)}
            className="fixed inset-0 bg-[#1F1D1B]/35"
          />
          <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#E5E0D8] bg-[#FAF8F5] shadow-2xl overflow-y-auto">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-6 py-4">
              <div>
                <p className="font-mono text-[11px] text-[#6A635B]">{selected.ticketNumber}</p>
                <h3 className="font-editorial text-2xl text-[#1F1D1B]">{selected.subject}</h3>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Status Switcher */}
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/65 p-4 space-y-2.5">
                <p className="text-[11px] uppercase tracking-wider text-[#6A635B]">Ticket Status</p>
                <div className="flex flex-wrap gap-1.5">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={saving}
                      onClick={() => patchTicket(selected.id, { status: st }, `Marked ${st}`)}
                      className={`border px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors ${
                        selected.status === st
                          ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]'
                          : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B] hover:border-[#1F1D1B]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Details + Quick Reply Links */}
              <div className="border border-[#E5E0D8] p-4 space-y-2">
                <p className="font-medium text-sm text-[#1F1D1B]">{selected.name}</p>
                <p className="text-[#6A635B]">
                  Received {formatDateTime(selected.createdAt)}
                  {selected.orderNumber ? ` · Order ${selected.orderNumber}` : ''}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {selected.phone && (
                    <a
                      href={buildWhatsAppUrl(
                        selected.phone,
                        replyDraft.trim() ||
                          `Hello ${selected.name}, replying from ${db.settings.storeName} regarding your message (${selected.ticketNumber}: ${selected.subject}).`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 border border-[#8C4A32] px-3 py-1.5 text-[11px] text-[#8C4A32] hover:bg-[#8C4A32] hover:text-[#FAF8F5]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Reply on WhatsApp ({selected.phone})</span>
                    </a>
                  )}
                  {selected.email && (
                    <a
                      href={`mailto:${selected.email}?subject=${encodeURIComponent(
                        `Re: ${selected.subject} [${selected.ticketNumber}]`
                      )}&body=${encodeURIComponent(replyDraft)}`}
                      className="inline-flex items-center gap-1.5 border border-[#1F1D1B] px-3 py-1.5 text-[11px] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Reply by Email</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Customer Message */}
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/40 p-4 space-y-1.5">
                <p className="text-[11px] uppercase tracking-wider text-[#6A635B]">
                  Customer Message
                </p>
                <p className="leading-relaxed text-[#1F1D1B] whitespace-pre-wrap">
                  {selected.message}
                </p>
              </div>

              {/* Reply Record */}
              <div className="space-y-2">
                <label className="block text-[11px] uppercase tracking-wider text-[#6A635B]">
                  Response / Reply Log (pre-fills Email & WhatsApp buttons above)
                </label>
                <textarea
                  rows={3}
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Write your reply to save in history and send via WhatsApp or Email..."
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
                />
                {selected.repliedAt && (
                  <p className="text-[11px] text-[#6A635B]">
                    Last reply saved {formatDateTime(selected.repliedAt)}
                  </p>
                )}
              </div>

              {/* Internal Note */}
              <div className="space-y-2">
                <label className="block text-[11px] uppercase tracking-wider text-[#6A635B]">
                  Internal Note (Private)
                </label>
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Notes for your team..."
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchTicket(
                      selected.id,
                      { replyText: replyDraft, adminNote: noteDraft },
                      'Reply & notes saved'
                    )
                  }
                  className="bg-[#1F1D1B] px-4 py-2 text-[11px] uppercase tracking-wider text-[#FAF8F5] hover:bg-[#8C4A32]"
                >
                  Save Reply & Notes
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchTicket(
                      selected.id,
                      {
                        replyText: replyDraft,
                        adminNote: noteDraft,
                        status: 'Resolved',
                      },
                      'Saved & marked Resolved'
                    )
                  }
                  className="bg-[#8C4A32] px-4 py-2 text-[11px] uppercase tracking-wider text-[#FAF8F5] hover:bg-[#723A26]"
                >
                  Save & Resolve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Log Ticket Modal */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1D1B]/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg border border-[#E5E0D8] bg-[#FAF8F5] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">Log Helpdesk Ticket</h3>
              <button type="button" onClick={() => setNewOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Customer Name *"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <input
                type="text"
                value={newOrderNum}
                onChange={(e) => setNewOrderNum(e.target.value)}
                placeholder="Order Number (optional)"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone / WhatsApp"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email"
                className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject *"
                className="sm:col-span-2 border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
              <textarea
                rows={3}
                required
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Customer inquiry details *"
                className="sm:col-span-2 border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="border border-[#E5E0D8] px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#8C4A32] px-5 py-2 uppercase tracking-wider text-[#FAF8F5]"
              >
                {saving ? 'Saving...' : 'Create Ticket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
