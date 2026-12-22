'use client';

import React, { useMemo, useState } from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import { Customer, KalaDatabase, Order } from '@/lib/types';
import { buildWhatsAppUrl, formatDateShort, formatINR } from '@/lib/format';

export function AdminCustomersTab({
  db,
  onSelectOrder,
  onRefresh,
}: {
  db: KalaDatabase;
  onSelectOrder: (order: Order) => void;
  onRefresh: () => Promise<void>;
}) {
  const sym = db.settings.currencySymbol;
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return db.customers;
    return db.customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.pincode.includes(q)
    );
  }, [db.customers, search]);

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return db.orders.filter(
      (o) =>
        o.customerId === selectedCustomer.id ||
        o.address.email.toLowerCase() === selectedCustomer.email.toLowerCase() ||
        o.address.phone === selectedCustomer.phone
    );
  }, [db.orders, selectedCustomer]);

  const openCustomer = (c: Customer) => {
    setSelectedCustomer(c);
    setNotesDraft(c.notes || '');
  };

  const handleSaveNotes = async () => {
    if (!selectedCustomer) return;
    setSaving(true);
    try {
      await fetch('/api/admin/customers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: selectedCustomer.id, notes: notesDraft }),
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial text-2xl text-[#1F1D1B]">
            Client Directory & Fit History ({db.customers.length})
          </h2>
          <p className="text-xs text-[#6A635B]">
            Every guest or repeat shopper is automatically indexed with lifetime spend, preferred
            size, and tailoring notes.
          </p>
        </div>

        <div className="relative min-w-[250px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6A635B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, city, phone, email..."
            className="w-full border border-[#E5E0D8] bg-[#FAF8F5] pl-9 pr-3 py-2 text-xs focus:border-[#8C4A32] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto border border-[#E5E0D8] bg-[#FAF8F5]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">City & Pincode</th>
              <th className="px-4 py-3 font-medium">Usual Size</th>
              <th className="px-4 py-3 font-medium text-center">Orders</th>
              <th className="px-4 py-3 font-medium text-right">Lifetime Spend</th>
              <th className="px-4 py-3 font-medium text-right">Last Order</th>
              <th className="px-4 py-3 font-medium text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D8]">
            {filtered.map((cust) => (
              <tr
                key={cust.id}
                onClick={() => openCustomer(cust)}
                className="cursor-pointer hover:bg-[#F2EEE8]/55"
              >
                <td className="px-4 py-3.5 font-medium text-[#1F1D1B]">{cust.name}</td>
                <td className="px-4 py-3.5 text-[#6A635B]">
                  <div>{cust.phone}</div>
                  <div className="text-[11px]">{cust.email}</div>
                </td>
                <td className="px-4 py-3.5 text-[#1F1D1B]">
                  {cust.city}, {cust.state} · <span className="text-[#6A635B]">{cust.pincode}</span>
                </td>
                <td className="px-4 py-3.5">
                  {cust.preferredSize ? (
                    <span className="border border-[#E5E0D8] bg-[#F2EEE8] px-2 py-0.5 text-[11px]">
                      Size {cust.preferredSize}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-3.5 text-center font-medium">{cust.totalOrders}</td>
                <td className="px-4 py-3.5 text-right font-editorial text-base font-medium text-[#1F1D1B]">
                  {formatINR(cust.totalSpent, sym)}
                </td>
                <td className="px-4 py-3.5 text-right text-[#6A635B]">
                  {formatDateShort(cust.lastOrderAt)}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCustomer(cust);
                    }}
                    className="border border-[#1F1D1B] px-2.5 py-1 text-[11px] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                  >
                    History
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-[#6A635B]">
                  No customers recorded yet. Customers are added automatically as orders are placed.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Customer Detail & Order History Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close customer profile"
            onClick={() => setSelectedCustomer(null)}
            className="fixed inset-0 bg-[#1F1D1B]/35"
          />
          <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#E5E0D8] bg-[#FAF8F5] p-6 overflow-y-auto space-y-6 text-xs">
            <div className="flex items-start justify-between border-b border-[#E5E0D8] pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
                  Client Fit & Order Card
                </p>
                <h3 className="font-editorial text-2xl text-[#1F1D1B]">{selectedCustomer.name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedCustomer(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border border-[#E5E0D8] bg-[#F2EEE8]/55 p-4 space-y-1.5">
              <p>
                <strong>Address:</strong> {selectedCustomer.addressLine1}, {selectedCustomer.city},{' '}
                {selectedCustomer.state} — {selectedCustomer.pincode}
              </p>
              <p>
                <strong>Phone:</strong> {selectedCustomer.phone} · <strong>Email:</strong>{' '}
                {selectedCustomer.email}
              </p>
              <p>
                <strong>Orders:</strong> {selectedCustomer.totalOrders} ·{' '}
                <strong>Lifetime Spend:</strong> {formatINR(selectedCustomer.totalSpent, sym)}
              </p>
              <a
                href={buildWhatsAppUrl(
                  selectedCustomer.phone,
                  `Hello ${selectedCustomer.name}, writing from ${db.settings.storeName}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-[#8C4A32] underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Open Direct WhatsApp Thread</span>
              </a>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] uppercase tracking-wider text-[#6A635B]">
                Client Fit & Studio CRM Notes
              </label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Internal client notes"
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
              />
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveNotes}
                className="bg-[#1F1D1B] px-4 py-2 text-[11px] uppercase tracking-wider text-[#FAF8F5] hover:bg-[#8C4A32]"
              >
                {saving ? 'Saving...' : 'Save Client Note'}
              </button>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#6A635B] mb-2.5">
                Order History ({customerOrders.length})
              </p>
              <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8]">
                {customerOrders.map((ord) => (
                  <div key={ord.id} className="flex items-center justify-between p-3">
                    <div>
                      <p className="font-medium text-[#1F1D1B]">{ord.orderNumber}</p>
                      <p className="text-[11px] text-[#6A635B]">
                        {formatDateShort(ord.createdAt)} · {ord.fulfillmentStatus}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-editorial text-base">{formatINR(ord.total, sym)}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCustomer(null);
                          onSelectOrder(ord);
                        }}
                        className="text-[11px] text-[#8C4A32] underline"
                      >
                        Inspect Order
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
