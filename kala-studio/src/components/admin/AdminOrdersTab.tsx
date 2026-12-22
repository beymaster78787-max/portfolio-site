'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileText,
  PackageCheck,
  Printer,
  RefreshCcw,
  Search,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import {
  FULFILLMENT_STATUSES,
  FulfillmentStatus,
  KalaDatabase,
  Order,
  PaymentStatus,
  ReturnExchangeRequest,
} from '@/lib/types';
import { buildWhatsAppUrl, formatDateShort, formatDateTime, formatINR } from '@/lib/format';

interface AdminOrdersTabProps {
  db: KalaDatabase;
  initialSelectedOrder?: Order | null;
  defaultSubView?: 'orders' | 'returns';
  onRefresh: () => Promise<void>;
}

const COURIER_PRESETS = [
  'BlueDart Express',
  'Delhivery Air',
  'DTDC Plus',
  'India Post Speed Post',
  'Ecom Express',
];

const RETURN_STATUSES: ReturnExchangeRequest['status'][] = [
  'Pending Review',
  'Approved - Pickup Scheduled',
  'Exchange Dispatched',
  'Completed / Refunded',
  'Declined',
];

export function AdminOrdersTab({
  db,
  initialSelectedOrder,
  defaultSubView = 'orders',
  onRefresh,
}: AdminOrdersTabProps) {
  const sym = db.settings.currencySymbol;

  const [subView, setSubView] = useState<'orders' | 'returns'>(defaultSubView);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PREPAID' | 'COD'>('ALL');

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialSelectedOrder?.id || null
  );
  const [printModal, setPrintModal] = useState<'invoice' | 'label' | null>(null);

  useEffect(() => {
    if (initialSelectedOrder) {
      setSelectedOrderId(initialSelectedOrder.id);
      setSubView('orders');
    }
  }, [initialSelectedOrder]);

  useEffect(() => {
    setSubView(defaultSubView);
  }, [defaultSubView]);

  const selectedOrder = useMemo(
    () => db.orders.find((o) => o.id === selectedOrderId) || null,
    [db.orders, selectedOrderId]
  );

  // Editable tracking & admin note fields for selected order
  const [courierName, setCourierName] = useState('');
  const [awbNumber, setAwbNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [ndrReason, setNdrReason] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [savedToast, setSavedToast] = useState('');

  useEffect(() => {
    if (selectedOrder) {
      setCourierName(selectedOrder.tracking.courierName || '');
      setAwbNumber(selectedOrder.tracking.awbNumber || '');
      setTrackingUrl(selectedOrder.tracking.trackingUrl || '');
      setNdrReason(selectedOrder.tracking.ndrReason || '');
      setAdminNote(selectedOrder.adminNote || '');
    }
  }, [selectedOrder]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.orders.filter((ord) => {
      if (statusFilter !== 'ALL' && ord.fulfillmentStatus !== statusFilter) return false;
      if (paymentFilter === 'COD' && ord.paymentMode !== 'COD') return false;
      if (paymentFilter === 'PREPAID' && ord.paymentMode === 'COD') return false;
      if (q) {
        const hay = [
          ord.orderNumber,
          ord.address.fullName,
          ord.address.phone,
          ord.address.pincode,
          ord.address.city,
          ord.tracking.awbNumber,
          ...ord.items.map((i) => `${i.title} ${i.sku}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.orders, search, statusFilter, paymentFilter]);

  const patchOrder = async (
    orderId: string,
    payload: Record<string, unknown>,
    toastMsg = 'Order updated'
  ) => {
    setSavingOrder(true);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...payload }),
      });
      if (res.ok) {
        await onRefresh();
        setSavedToast(toastMsg);
        setTimeout(() => setSavedToast(''), 2200);
      }
    } finally {
      setSavingOrder(false);
    }
  };

  const handleUpdateReturn = async (
    requestId: string,
    patch: { status?: ReturnExchangeRequest['status']; resolutionNote?: string; restockNow?: boolean }
  ) => {
    await fetch('/api/admin/returns', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, ...patch }),
    });
    await onRefresh();
  };

  const statusBadgeClass = (st: FulfillmentStatus) => {
    switch (st) {
      case 'Confirmed':
        return 'border-[#8C4A32]/40 bg-[#8C4A32]/10 text-[#8C4A32]';
      case 'Packed':
        return 'border-[#1F1D1B]/30 bg-[#F2EEE8] text-[#1F1D1B]';
      case 'Shipped':
      case 'Out for Delivery':
        return 'border-[#1F1D1B] bg-[#1F1D1B] text-[#FAF8F5]';
      case 'Delivered':
        return 'border-[#5D634A] bg-[#5D634A]/15 text-[#3F4431]';
      case 'NDR':
        return 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5]';
      case 'Cancelled':
      case 'Returned':
        return 'border-[#E5E0D8] bg-[#E5E0D8]/60 text-[#6A635B]';
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation: Orders vs Return & Size Exchange Queue */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
        <div className="inline-flex border border-[#E5E0D8] bg-[#F2EEE8]">
          <button
            type="button"
            onClick={() => setSubView('orders')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition-colors ${
              subView === 'orders'
                ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
            }`}
          >
            All Orders ({db.orders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('returns')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition-colors ${
              subView === 'returns'
                ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
            }`}
          >
            Returns & Size Exchanges ({db.returnRequests.length})
          </button>
        </div>

        {savedToast && (
          <span className="inline-flex items-center gap-1.5 bg-[#1F1D1B] px-3 py-1.5 text-xs text-[#FAF8F5]">
            <Check className="h-3.5 w-3.5 text-[#CBB9A3]" />
            <span>{savedToast}</span>
          </span>
        )}
      </div>

      {subView === 'returns' ? (
        /* RETURN & SIZE EXCHANGE MANAGEMENT */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl text-[#1F1D1B]">
                Return & 7-Day Size Exchange Requests
              </h2>
              <p className="text-xs text-[#6A635B]">
                Approve reverse pickups, dispatch replacement sizes, and restock inspected garments
                in one click.
              </p>
            </div>
          </div>

          {db.returnRequests.length === 0 ? (
            <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-10 text-center text-xs text-[#6A635B]">
              No return or size-exchange requests logged yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E0D8] border border-[#E5E0D8] bg-[#FAF8F5]">
              {db.returnRequests.map((req) => {
                const waCustomer = buildWhatsAppUrl(
                  req.customerPhone,
                  `Hello ${req.customerName}, writing from ${db.settings.storeName} regarding your ${req.type} request on order ${req.orderNumber} (${req.itemTitle}).`
                );
                return (
                  <div key={req.id} className="p-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-xs text-[#1F1D1B]">
                          {req.orderNumber}
                        </span>
                        <span className="border border-[#8C4A32]/40 bg-[#8C4A32]/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#8C4A32]">
                          {req.type}
                        </span>
                        <span className="border border-[#E5E0D8] bg-[#F2EEE8] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#1F1D1B]">
                          {req.status}
                        </span>
                        <span className="text-[11px] text-[#6A635B]">
                          Logged {formatDateShort(req.createdAt)}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-[#1F1D1B]">
                        {req.itemTitle}{' '}
                        <span className="text-xs font-normal text-[#6A635B]">({req.sku})</span>
                      </p>

                      <p className="text-xs text-[#1F1D1B]">
                        Ordered Size: <strong>{req.originalSize}</strong>
                        {req.requestedSize && (
                          <>
                            {' '}
                            → Requested Exchange Size:{' '}
                            <strong className="text-[#8C4A32]">{req.requestedSize}</strong>
                          </>
                        )}
                      </p>

                      <p className="text-xs text-[#6A635B]">
                        Customer: <strong className="text-[#1F1D1B]">{req.customerName}</strong> ·{' '}
                        <a
                          href={waCustomer}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#8C4A32] underline"
                        >
                          {req.customerPhone} (WhatsApp)
                        </a>
                      </p>

                      <p className="text-xs italic text-[#1F1D1B]/85">
                        &ldquo;{req.reason}&rdquo;
                      </p>
                      {req.resolutionNote && (
                        <p className="text-xs text-[#6A635B]">
                          Studio Note: {req.resolutionNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                      <select
                        value={req.status}
                        onChange={(e) =>
                          handleUpdateReturn(req.id, {
                            status: e.target.value as ReturnExchangeRequest['status'],
                          })
                        }
                        className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
                      >
                        {RETURN_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={req.restocked}
                        onClick={() => handleUpdateReturn(req.id, { restockNow: true })}
                        className="inline-flex items-center gap-1.5 border border-[#1F1D1B] px-3 py-2 text-xs text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <RefreshCcw className="h-3.5 w-3.5" />
                        <span>
                          {req.restocked
                            ? 'SKU Restocked'
                            : `Restock ${req.originalSize} (+1)`}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ALL ORDERS TABLE + FULL ORDER DETAIL WORKFLOW */
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[230px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6A635B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Order ID, customer, phone, pincode, AWB, SKU..."
                className="w-full border border-[#E5E0D8] bg-[#FAF8F5] pl-9 pr-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
            >
              <option value="ALL">Fulfillment: All Statuses</option>
              {FULFILLMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as typeof paymentFilter)}
              className="border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1F1D1B] focus:border-[#8C4A32] focus:outline-none"
            >
              <option value="ALL">Payment Mode: All</option>
              <option value="PREPAID">Prepaid (UPI / Card)</option>
              <option value="COD">Cash on Delivery (COD)</option>
            </select>
          </div>

          {/* High-Density Orders Table */}
          <div className="overflow-x-auto border border-[#E5E0D8] bg-[#FAF8F5]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E0D8] bg-[#F2EEE8] text-[11px] uppercase tracking-[0.1em] text-[#6A635B]">
                <tr>
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Pay Status</th>
                  <th className="px-4 py-3 font-medium">Fulfillment</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-4 py-3 font-medium text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]">
                {filteredOrders.map((ord) => {
                  const isPrepaid = ord.paymentMode !== 'COD';
                  return (
                    <tr
                      key={ord.id}
                      onClick={() => setSelectedOrderId(ord.id)}
                      className={`cursor-pointer transition-colors hover:bg-[#F2EEE8]/65 ${
                        selectedOrderId === ord.id ? 'bg-[#F2EEE8]' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5 font-medium text-[#1F1D1B]">
                        <div>{ord.orderNumber}</div>
                        <div className="text-[10px] font-normal text-[#6A635B]">
                          {ord.items.length} {ord.items.length === 1 ? 'piece' : 'pieces'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#6A635B] whitespace-nowrap">
                        {formatDateShort(ord.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#1F1D1B]">{ord.address.fullName}</div>
                        <div className="text-[11px] text-[#6A635B]">
                          {ord.address.city} · {ord.address.pincode}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#6A635B] whitespace-nowrap">
                        {ord.address.phone}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                            isPrepaid
                              ? 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B]'
                              : 'border-[#8C4A32]/40 bg-[#F2EEE8] text-[#8C4A32]'
                          }`}
                        >
                          {isPrepaid ? `Prepaid (${ord.paymentMode})` : 'COD'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#1F1D1B]">{ord.paymentStatus}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${statusBadgeClass(
                            ord.fulfillmentStatus
                          )}`}
                        >
                          {ord.fulfillmentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-editorial text-base font-medium text-[#1F1D1B]">
                        {formatINR(ord.total, sym)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOrderId(ord.id);
                          }}
                          className="border border-[#1F1D1B] px-2.5 py-1 text-[11px] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-[#6A635B]">
                      No orders match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FULL ORDER DETAIL SLIDE-OVER WORKSPACE */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <button
            type="button"
            aria-label="Close order detail"
            onClick={() => setSelectedOrderId(null)}
            className="fixed inset-0 bg-[#1F1D1B]/35"
          />

          <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E5E0D8] bg-[#FAF8F5] shadow-2xl overflow-y-auto">
            {/* Sticky Top Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-6 py-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-editorial text-2xl text-[#1F1D1B]">
                    {selectedOrder.orderNumber}
                  </h3>
                  <span
                    className={`border px-2 py-0.5 text-[10px] uppercase tracking-wider ${statusBadgeClass(
                      selectedOrder.fulfillmentStatus
                    )}`}
                  >
                    {selectedOrder.fulfillmentStatus}
                  </span>
                </div>
                <p className="text-[11px] text-[#6A635B]">
                  Placed {formatDateTime(selectedOrder.createdAt)} · Ref:{' '}
                  {selectedOrder.paymentReferenceId}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintModal('invoice')}
                  className="inline-flex items-center gap-1.5 border border-[#E5E0D8] bg-[#F2EEE8] px-3 py-1.5 text-xs text-[#1F1D1B] hover:border-[#1F1D1B]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintModal('label')}
                  className="inline-flex items-center gap-1.5 border border-[#1F1D1B] px-3 py-1.5 text-xs text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Shipping Label</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="p-1.5 text-[#1F1D1B] hover:text-[#8C4A32]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* 1. ONE-CLICK STATUS WORKFLOW */}
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/65 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1F1D1B]">
                    One-Click Fulfillment Workflow
                  </span>
                  <span className="text-[11px] text-[#6A635B]">
                    {savingOrder ? 'Saving...' : 'Updates timeline & stock automatically'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FULFILLMENT_STATUSES.map((st) => {
                    const active = selectedOrder.fulfillmentStatus === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={savingOrder}
                        onClick={() =>
                          patchOrder(
                            selectedOrder.id,
                            { fulfillmentStatus: st },
                            `Order moved to ${st}`
                          )
                        }
                        className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.08em] border transition-colors ${
                          active
                            ? 'border-[#8C4A32] bg-[#8C4A32] text-[#FAF8F5] font-medium'
                            : 'border-[#E5E0D8] bg-[#FAF8F5] text-[#1F1D1B] hover:border-[#1F1D1B]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. EXACT ITEMS ORDERED (Thumbnail, Color, Size, SKU) */}
              <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6A635B] mb-3">
                  Garments to Pack ({selectedOrder.items.reduce((a, b) => a + b.quantity, 0)})
                </p>
                <div className="divide-y divide-[#E5E0D8]">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="h-20 w-14 object-cover bg-[#F2EEE8] border border-[#E5E0D8]"
                        />
                      ) : (
                        <div className="h-20 w-14 border border-[#E5E0D8] bg-[#F2EEE8]" />
                      )}
                      <div className="flex-1 text-xs space-y-1">
                        <p className="font-medium text-sm text-[#1F1D1B]">{item.title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-[#6A635B]">
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="inline-block h-2.5 w-2.5 border border-[#1F1D1B]/25"
                              style={{ backgroundColor: item.colorHex }}
                            />
                            {item.colorName}
                          </span>
                          <span>·</span>
                          <span className="font-medium text-[#1F1D1B]">Size {item.size}</span>
                          <span>·</span>
                          <span className="font-mono text-[11px]">SKU: {item.sku}</span>
                        </div>
                        <p className="text-[#6A635B]">
                          Qty: <strong className="text-[#1F1D1B]">{item.quantity}</strong> ×{' '}
                          {formatINR(item.price, sym)}
                        </p>
                      </div>
                      <div className="font-editorial text-xl text-[#1F1D1B]">
                        {formatINR(item.price * item.quantity, sym)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="mt-4 border-t border-[#E5E0D8] pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#6A635B]">
                    <span>Subtotal</span>
                    <span>{formatINR(selectedOrder.subtotal, sym)}</span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-[#8C4A32]">
                      <span>Discount ({selectedOrder.discountCode})</span>
                      <span>−{formatINR(selectedOrder.discountAmount, sym)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6A635B]">
                    <span>Shipping</span>
                    <span>
                      {selectedOrder.shippingFee === 0
                        ? 'Complimentary'
                        : formatINR(selectedOrder.shippingFee, sym)}
                    </span>
                  </div>
                  {selectedOrder.codFee > 0 && (
                    <div className="flex justify-between text-[#6A635B]">
                      <span>COD Fee</span>
                      <span>{formatINR(selectedOrder.codFee, sym)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E5E0D8] pt-2 font-medium text-[#1F1D1B]">
                    <span>Order Total ({selectedOrder.paymentMode})</span>
                    <span className="font-editorial text-xl">
                      {formatINR(selectedOrder.total, sym)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. DELIVERY ADDRESS, PAYMENT & CUSTOMER NOTES */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border border-[#E5E0D8] p-4 text-xs space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6A635B]">
                    Delivery Address & Pincode
                  </p>
                  <p className="font-medium text-sm text-[#1F1D1B]">
                    {selectedOrder.address.fullName}
                  </p>
                  <p className="text-[#1F1D1B]">{selectedOrder.address.line1}</p>
                  {selectedOrder.address.line2 && (
                    <p className="text-[#6A635B]">{selectedOrder.address.line2}</p>
                  )}
                  <p className="text-[#1F1D1B]">
                    {selectedOrder.address.city}, {selectedOrder.address.state} —{' '}
                    <strong className="bg-[#F2EEE8] px-1.5 py-0.5">
                      {selectedOrder.address.pincode}
                    </strong>
                  </p>
                  <p className="pt-1 text-[#6A635B]">Phone: {selectedOrder.address.phone}</p>
                  <p className="text-[#6A635B]">Email: {selectedOrder.address.email}</p>
                  <a
                    href={buildWhatsAppUrl(
                      selectedOrder.address.phone,
                      `Hello ${selectedOrder.address.fullName}, writing from ${db.settings.storeName} regarding your order ${selectedOrder.orderNumber}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block pt-1 text-[#8C4A32] underline underline-offset-4"
                  >
                    Message Customer on WhatsApp →
                  </a>
                </div>

                <div className="border border-[#E5E0D8] p-4 text-xs space-y-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6A635B]">
                      Payment Details
                    </p>
                    <p className="mt-1 text-[#1F1D1B]">
                      Mode: <strong>{selectedOrder.paymentMode}</strong> (
                      {selectedOrder.paymentMode === 'COD' ? 'COD' : 'Prepaid'})
                    </p>
                    <p className="mt-0.5 text-[#6A635B] break-all">
                      Ref ID: <span className="font-mono">{selectedOrder.paymentReferenceId}</span>
                    </p>
                    <div className="mt-2">
                      <label className="block text-[10px] uppercase tracking-wider text-[#6A635B] mb-1">
                        Payment Status
                      </label>
                      <select
                        value={selectedOrder.paymentStatus}
                        onChange={(e) =>
                          patchOrder(
                            selectedOrder.id,
                            { paymentStatus: e.target.value as PaymentStatus },
                            'Payment status updated'
                          )
                        }
                        className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-2.5 py-1.5 text-xs"
                      >
                        <option value="Paid">Paid</option>
                        <option value="COD Pending">COD Pending</option>
                        <option value="Refunded">Refunded</option>
                        <option value="Failed">Failed</option>
                      </select>
                    </div>
                  </div>

                  {selectedOrder.customerNote && (
                    <div className="border-t border-[#E5E0D8] pt-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-[#8C4A32]">
                        Customer Delivery / Hem Note
                      </p>
                      <p className="mt-1 italic text-[#1F1D1B]">
                        &ldquo;{selectedOrder.customerNote}&rdquo;
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. COURIER, AWB TRACKING & SHIPPING LABEL */}
              <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#1F1D1B]">
                    <Truck className="h-3.5 w-3.5 text-[#8C4A32]" />
                    <span>Courier & AWB Shipping Tracking</span>
                  </p>
                  {selectedOrder.tracking.trackingUrl && (
                    <a
                      href={selectedOrder.tracking.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#8C4A32] underline"
                    >
                      <span>Open Live Tracking</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#6A635B] mb-1">Courier Name</label>
                    <input
                      list="kala-couriers"
                      type="text"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="BlueDart Express / Delhivery Air"
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
                    />
                    <datalist id="kala-couriers">
                      {COURIER_PRESETS.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#6A635B] mb-1">
                      AWB Tracking Number
                    </label>
                    <input
                      type="text"
                      value={awbNumber}
                      onChange={(e) => setAwbNumber(e.target.value)}
                      placeholder="AWB number"
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 font-mono focus:border-[#8C4A32] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[#6A635B] mb-1">Tracking Link</label>
                    <input
                      type="url"
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
                    />
                  </div>

                  {selectedOrder.fulfillmentStatus === 'NDR' && (
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] text-[#8C4A32] mb-1">
                        NDR Exception / Undelivered Reason
                      </label>
                      <input
                        type="text"
                        value={ndrReason}
                        onChange={(e) => setNdrReason(e.target.value)}
                        placeholder="e.g. Customer unreachable, re-attempt tomorrow morning"
                        className="w-full border border-[#8C4A32]/50 bg-[#FAF8F5] px-3 py-2 focus:border-[#8C4A32] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() =>
                      patchOrder(
                        selectedOrder.id,
                        { courierName, awbNumber, trackingUrl, ndrReason },
                        'Tracking details saved'
                      )
                    }
                    className="bg-[#1F1D1B] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#FAF8F5] hover:bg-[#8C4A32]"
                  >
                    Save Tracking
                  </button>

                  {selectedOrder.fulfillmentStatus !== 'Shipped' &&
                    selectedOrder.fulfillmentStatus !== 'Delivered' && (
                      <button
                        type="button"
                        disabled={savingOrder || !awbNumber.trim()}
                        onClick={() =>
                          patchOrder(
                            selectedOrder.id,
                            {
                              courierName,
                              awbNumber,
                              trackingUrl,
                              fulfillmentStatus: 'Shipped',
                              timelineNote: `Dispatched via ${courierName || 'Courier'} (AWB: ${awbNumber})`,
                            },
                            'Saved AWB & marked Shipped'
                          )
                        }
                        className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#FAF8F5] hover:bg-[#723A26] disabled:opacity-40"
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                        <span>Save AWB & Mark Shipped</span>
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() => setPrintModal('label')}
                    className="ml-auto inline-flex items-center gap-1.5 border border-[#E5E0D8] px-3 py-2 text-xs text-[#1F1D1B] hover:border-[#1F1D1B]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print Shipping Label</span>
                  </button>
                </div>
              </div>

              {/* 5. INTERNAL ADMIN NOTES */}
              <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 space-y-2.5">
                <label className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#6A635B]">
                  Internal Studio & Tailoring Notes (Private)
                </label>
                <textarea
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="QC tailor initials, custom hem adjustment notes, repeat-buyer preferences..."
                  className="w-full border border-[#E5E0D8] bg-[#FAF8F5] px-3 py-2 text-xs focus:border-[#8C4A32] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    patchOrder(selectedOrder.id, { adminNote }, 'Internal studio note saved')
                  }
                  className="border border-[#1F1D1B] px-4 py-1.5 text-xs uppercase tracking-[0.12em] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                >
                  Save Note
                </button>
              </div>

              {/* 6. TIMELINE LOG */}
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/45 p-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6A635B] mb-3">
                  Order Activity Timeline
                </p>
                <ol className="space-y-2.5 border-l border-[#D6CFC4] pl-4 text-xs">
                  {selectedOrder.timeline.map((ev, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2 w-2 bg-[#8C4A32]" />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <strong className="font-medium text-[#1F1D1B]">{ev.status}</strong>
                        <span className="text-[11px] text-[#6A635B]">
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </div>
                      {ev.note && <p className="text-[#6A635B] mt-0.5">{ev.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE GST RETAIL INVOICE OR 4x6 SHIPPING LABEL MODAL */}
      {selectedOrder && printModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F1D1B]/60 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl border border-[#E5E0D8] bg-white p-8 text-[#1F1D1B] shadow-2xl">
            <div className="no-print mb-6 flex items-center justify-between border-b border-[#E5E0D8] pb-4">
              <span className="text-xs uppercase tracking-[0.16em] text-[#6A635B]">
                {printModal === 'invoice'
                  ? 'Printable Retail Tax Invoice'
                  : '4×6 Courier Manifest Shipping Label'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 bg-[#8C4A32] px-4 py-2 text-xs uppercase tracking-[0.14em] text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintModal(null)}
                  className="border border-[#E5E0D8] px-3 py-2 text-xs"
                >
                  Close
                </button>
              </div>
            </div>

            {printModal === 'invoice' ? (
              /* RETAIL TAX INVOICE */
              <div className="space-y-6 text-xs">
                <div className="flex items-start justify-between border-b border-[#1F1D1B] pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl tracking-[0.2em] uppercase">
                      {db.settings.wordmark}
                    </h2>
                    <p className="mt-1 text-[#6A635B] max-w-xs">{db.settings.studioAddress}</p>
                    <p className="text-[#6A635B]">{db.settings.supportEmail}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold uppercase tracking-wider">Tax Invoice</p>
                    <p className="mt-1">Order: {selectedOrder.orderNumber}</p>
                    <p>Date: {formatDateShort(selectedOrder.createdAt)}</p>
                    <p>
                      Payment: {selectedOrder.paymentMode} ({selectedOrder.paymentStatus})
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#6A635B]">Billed & Shipped To</p>
                  <p className="mt-1 font-semibold">{selectedOrder.address.fullName}</p>
                  <p>{selectedOrder.address.line1}</p>
                  {selectedOrder.address.line2 && <p>{selectedOrder.address.line2}</p>}
                  <p>
                    {selectedOrder.address.city}, {selectedOrder.address.state} —{' '}
                    {selectedOrder.address.pincode}
                  </p>
                  <p>Phone: {selectedOrder.address.phone}</p>
                </div>

                <table className="w-full border-collapse border border-[#E5E0D8] text-xs">
                  <thead className="bg-[#F2EEE8]">
                    <tr>
                      <th className="border border-[#E5E0D8] px-3 py-2 text-left">Garment & SKU</th>
                      <th className="border border-[#E5E0D8] px-3 py-2 text-center">Size</th>
                      <th className="border border-[#E5E0D8] px-3 py-2 text-center">Qty</th>
                      <th className="border border-[#E5E0D8] px-3 py-2 text-right">Rate</th>
                      <th className="border border-[#E5E0D8] px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="border border-[#E5E0D8] px-3 py-2">
                          <div className="font-medium">{it.title}</div>
                          <div className="text-[10px] text-[#6A635B]">
                            {it.colorName} · {it.sku}
                          </div>
                        </td>
                        <td className="border border-[#E5E0D8] px-3 py-2 text-center">{it.size}</td>
                        <td className="border border-[#E5E0D8] px-3 py-2 text-center">
                          {it.quantity}
                        </td>
                        <td className="border border-[#E5E0D8] px-3 py-2 text-right">
                          {formatINR(it.price, sym)}
                        </td>
                        <td className="border border-[#E5E0D8] px-3 py-2 text-right">
                          {formatINR(it.price * it.quantity, sym)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="ml-auto max-w-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatINR(selectedOrder.subtotal, sym)}</span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between">
                      <span>Discount ({selectedOrder.discountCode})</span>
                      <span>−{formatINR(selectedOrder.discountAmount, sym)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{formatINR(selectedOrder.shippingFee, sym)}</span>
                  </div>
                  {selectedOrder.codFee > 0 && (
                    <div className="flex justify-between">
                      <span>COD Handling</span>
                      <span>{formatINR(selectedOrder.codFee, sym)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#1F1D1B] pt-2 text-sm font-bold">
                    <span>Grand Total (incl. {db.settings.shippingAndPayments.gstPercentage}% GST)</span>
                    <span>{formatINR(selectedOrder.total, sym)}</span>
                  </div>
                </div>
              </div>
            ) : (
              /* 4x6 SHIPPING LABEL PLACEHOLDER */
              <div className="mx-auto max-w-md border-2 border-[#1F1D1B] p-5 text-xs space-y-4">
                <div className="flex items-center justify-between border-b-2 border-[#1F1D1B] pb-3">
                  <div>
                    <p className="font-bold text-base uppercase">
                      {selectedOrder.tracking.courierName || 'BLUEDART / DELHIVERY AIR'}
                    </p>
                    <p className="text-[11px]">Order: {selectedOrder.orderNumber}</p>
                  </div>
                  <div className="border-2 border-[#1F1D1B] px-3 py-1 text-center font-bold uppercase">
                    {selectedOrder.paymentMode === 'COD'
                      ? `COD: COLLECT ${formatINR(selectedOrder.total, sym)}`
                      : 'PREPAID — DO NOT COLLECT'}
                  </div>
                </div>

                {/* Simulated crisp AWB barcode bars */}
                <div className="border-b border-[#1F1D1B] pb-3 text-center">
                  <div
                    className="mx-auto h-12 w-64"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, #1F1D1B 0 2px, transparent 2px 5px, #1F1D1B 5px 9px, transparent 9px 12px)',
                    }}
                  />
                  <p className="mt-1 font-mono text-sm font-bold tracking-widest">
                    AWB: {selectedOrder.tracking.awbNumber || 'PENDING-MANIFEST-AWB'}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#6A635B]">Deliver To:</p>
                  <p className="text-base font-bold">{selectedOrder.address.fullName}</p>
                  <p className="mt-0.5">{selectedOrder.address.line1}</p>
                  {selectedOrder.address.line2 && <p>{selectedOrder.address.line2}</p>}
                  <p className="mt-1 text-sm font-bold">
                    {selectedOrder.address.city}, {selectedOrder.address.state} — PIN:{' '}
                    {selectedOrder.address.pincode}
                  </p>
                  <p className="mt-1 font-semibold">Tel: {selectedOrder.address.phone}</p>
                </div>

                <div className="border-t border-[#1F1D1B] pt-3">
                  <p className="font-semibold">Contents:</p>
                  {selectedOrder.items.map((i, idx) => (
                    <p key={idx}>
                      {i.quantity}× {i.title} ({i.size}) [{i.sku}]
                    </p>
                  ))}
                </div>

                <div className="border-t border-[#1F1D1B] pt-2 text-[10px] text-[#6A635B]">
                  <strong>If undelivered, return to:</strong> {db.settings.storeName},{' '}
                  {db.settings.studioAddress} · Tel: {db.settings.whatsappDisplay}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
