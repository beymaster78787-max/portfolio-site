'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Package,
  RefreshCcw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { KalaDatabase, Order } from '@/lib/types';
import { buildWhatsAppUrl, formatINR } from '@/lib/format';

interface AdminOverviewTabProps {
  db: KalaDatabase;
  onNavigateTab: (tab: 'orders' | 'products' | 'returns' | 'customers') => void;
  onSelectOrder: (order: Order) => void;
  onQuickMarkPacked: (orderId: string) => Promise<void>;
}

export function AdminOverviewTab({
  db,
  onNavigateTab,
  onSelectOrder,
  onQuickMarkPacked,
}: AdminOverviewTabProps) {
  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const sym = db.settings.currencySymbol;
  const threshold = db.settings.lowStockThreshold;

  const validOrders = useMemo(
    () => db.orders.filter((o) => o.fulfillmentStatus !== 'Cancelled'),
    [db.orders]
  );

  // Today's revenue (matches current date OR latest order day if viewing on another date)
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === todayStr);
  const todaysRevenue = todaysOrders.reduce((sum, o) => sum + o.total, 0);
  const totalGrossRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);

  const pendingToPack = db.orders.filter((o) => o.fulfillmentStatus === 'Confirmed');
  const ndrOrders = db.orders.filter((o) => o.fulfillmentStatus === 'NDR');

  const lowStockVariants = useMemo(() => {
    const alerts: Array<{
      productId: string;
      title: string;
      size: string;
      sku: string;
      stock: number;
    }> = [];
    for (const p of db.products) {
      if (!p.active) continue;
      for (const s of p.sizes) {
        if (s.stock <= threshold) {
          alerts.push({
            productId: p.id,
            title: p.title,
            size: s.size,
            sku: s.sku,
            stock: s.stock,
          });
        }
      }
    }
    return alerts.sort((a, b) => a.stock - b.stock);
  }, [db.products, threshold]);

  const activeReturnRequests = db.returnRequests.filter(
    (r) => r.status !== 'Completed / Refunded' && r.status !== 'Declined'
  );

  // Clean editorial sales chart series
  const chartData = useMemo(() => {
    if (chartRange === 'daily') {
      // Last 7 days anchored to latest order or today
      const anchor = db.orders[0] ? new Date(db.orders[0].createdAt) : new Date();
      const buckets: Array<{ label: string; value: number; count: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(anchor);
        d.setDate(anchor.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const dayOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === key);
        buckets.push({
          label,
          value: dayOrders.reduce((s, o) => s + o.total, 0),
          count: dayOrders.length,
        });
      }
      return buckets;
    }

    if (chartRange === 'weekly') {
      const anchor = db.orders[0] ? new Date(db.orders[0].createdAt) : new Date();
      const buckets: Array<{ label: string; value: number; count: number }> = [];
      for (let w = 3; w >= 0; w--) {
        const end = new Date(anchor);
        end.setDate(anchor.getDate() - w * 7);
        const start = new Date(end);
        start.setDate(end.getDate() - 6);
        const wkOrders = validOrders.filter((o) => {
          const t = new Date(o.createdAt).getTime();
          return t >= start.setHours(0, 0, 0, 0) && t <= end.setHours(23, 59, 59, 999);
        });
        buckets.push({
          label: `${start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`,
          value: wkOrders.reduce((s, o) => s + o.total, 0),
          count: wkOrders.length,
        });
      }
      return buckets;
    }

    // Monthly (last 4 months)
    const anchor = db.orders[0] ? new Date(db.orders[0].createdAt) : new Date();
    const buckets: Array<{ label: string; value: number; count: number }> = [];
    for (let m = 3; m >= 0; m--) {
      const d = new Date(anchor.getFullYear(), anchor.getMonth() - m, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const mOrders = validOrders.filter((o) => o.createdAt.startsWith(ym));
      buckets.push({
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        value: mOrders.reduce((s, o) => s + o.total, 0),
        count: mOrders.length,
      });
    }
    return buckets;
  }, [chartRange, db.orders, validOrders]);

  const maxChartVal = Math.max(1000, ...chartData.map((d) => d.value));

  const topDresses = useMemo(
    () => [...db.products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 5),
    [db.products]
  );

  return (
    <div className="space-y-8">
      {/* 1. Six Calm, High-Density KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-4">
          <div className="flex items-center justify-between text-[#6A635B]">
            <span className="text-[11px] uppercase tracking-[0.12em]">Today&apos;s Revenue</span>
            <TrendingUp className="h-3.5 w-3.5 text-[#8C4A32]" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-medium text-[#1F1D1B]">
            {formatINR(todaysRevenue, sym)}
          </p>
          <p className="mt-1 text-[11px] text-[#6A635B]">
            {todaysOrders.length} {todaysOrders.length === 1 ? 'order' : 'orders'} today
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 text-left hover:border-[#1F1D1B] transition-colors"
        >
          <div className="flex items-center justify-between text-[#6A635B]">
            <span className="text-[11px] uppercase tracking-[0.12em]">Total Orders</span>
            <ShoppingBag className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-medium text-[#1F1D1B]">
            {db.orders.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6A635B]">
            Gross {formatINR(totalGrossRevenue, sym)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 text-left hover:border-[#8C4A32] transition-colors"
        >
          <div className="flex items-center justify-between text-[#6A635B]">
            <span className="text-[11px] uppercase tracking-[0.12em]">Pending to Pack</span>
            <Package className="h-3.5 w-3.5 text-[#8C4A32]" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-medium text-[#8C4A32]">
            {pendingToPack.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6A635B]">
            {ndrOrders.length > 0 ? `+ ${ndrOrders.length} NDR follow-up` : 'Ready for QC'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('products')}
          className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 text-left hover:border-[#8C4A32] transition-colors"
        >
          <div className="flex items-center justify-between text-[#6A635B]">
            <span className="text-[11px] uppercase tracking-[0.12em]">Low-Stock Alerts</span>
            <AlertTriangle className="h-3.5 w-3.5 text-[#8C4A32]" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-medium text-[#1F1D1B]">
            {lowStockVariants.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6A635B]">SKUs ≤ {threshold} pcs</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('returns')}
          className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 text-left hover:border-[#1F1D1B] transition-colors"
        >
          <div className="flex items-center justify-between text-[#6A635B]">
            <span className="text-[11px] uppercase tracking-[0.12em]">Exchanges / Returns</span>
            <RefreshCcw className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-medium text-[#1F1D1B]">
            {activeReturnRequests.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6A635B]">Active doorstep requests</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('customers')}
          className="border border-[#E5E0D8] bg-[#FAF8F5] p-4 text-left hover:border-[#1F1D1B] transition-colors"
        >
          <div className="flex items-center justify-between text-[#6A635B]">
            <span className="text-[11px] uppercase tracking-[0.12em]">Total Customers</span>
            <Users className="h-3.5 w-3.5" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-medium text-[#1F1D1B]">
            {db.customers.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6A635B]">
            {db.customers.filter((c) => c.totalOrders > 1).length} repeat buyers
          </p>
        </button>
      </div>

      {/* 2. Sales Chart + Top-Selling Dresses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Clean Neutral Sales Bar Chart */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
                Revenue Cadence
              </p>
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">Studio Sales Overview</h3>
            </div>
            <div className="inline-flex border border-[#E5E0D8] bg-[#F2EEE8]">
              {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChartRange(mode)}
                  className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] transition-colors ${
                    chartRange === mode
                      ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                      : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex h-52 items-end gap-3 sm:gap-5 pt-6">
            {chartData.map((bucket, idx) => {
              const pct = Math.max(4, Math.round((bucket.value / maxChartVal) * 100));
              return (
                <div key={idx} className="flex flex-1 flex-col items-center justify-end h-full">
                  <span className="mb-1.5 text-[10px] font-medium text-[#1F1D1B]">
                    {bucket.value > 0 ? formatINR(bucket.value, sym) : '—'}
                  </span>
                  <div className="w-full max-w-[48px] bg-[#F2EEE8] flex items-end h-36 border border-[#E5E0D8]/70">
                    <div
                      className="w-full transition-all duration-300"
                      style={{
                        height: `${bucket.value > 0 ? pct : 3}%`,
                        backgroundColor: bucket.value > 0 ? '#8C4A32' : '#E5E0D8',
                      }}
                      title={`${bucket.label}: ${formatINR(bucket.value, sym)} (${bucket.count} orders)`}
                    />
                  </div>
                  <span className="mt-2 text-[10px] text-[#6A635B]">{bucket.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top-Selling Dresses */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
                Velocity by Style
              </p>
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">Top-Selling Dresses</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs text-[#8C4A32] underline underline-offset-4"
            >
              Manage All
            </button>
          </div>

          {topDresses.length === 0 ? (
            <p className="py-8 text-xs text-[#6A635B]">No dresses added yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#E5E0D8]">
              {topDresses.map((prod) => {
                const totalStock = prod.sizes.reduce((s, x) => s + x.stock, 0);
                return (
                  <li key={prod.id} className="flex items-center gap-3.5 py-3">
                    {prod.images[0]?.url ? (
                      <img
                        src={prod.images[0].url}
                        alt={prod.title}
                        className="h-12 w-9 object-cover bg-[#F2EEE8]"
                      />
                    ) : (
                      <div className="h-12 w-9 border border-[#E5E0D8] bg-[#F2EEE8]" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-xs font-medium text-[#1F1D1B]">{prod.title}</p>
                      <p className="text-[11px] text-[#6A635B]">
                        {prod.silhouette} · {totalStock} pcs in stock
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-[#1F1D1B]">{prod.soldCount} sold</p>
                      <p className="text-[11px] text-[#6A635B]">{formatINR(prod.price, sym)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* 3. Action Queues: Immediate Packing / NDR Follow-Up + Low-Stock Size Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Immediate Packing & NDR Follow-Up */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#8C4A32]">
                Immediate Dispatch Desk
              </p>
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">
                Orders Needing Packing or NDR Follow-Up
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1 text-xs text-[#1F1D1B] underline underline-offset-4 hover:text-[#8C4A32]"
            >
              <span>All Orders</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {pendingToPack.length === 0 && ndrOrders.length === 0 ? (
            <p className="py-8 text-xs text-[#6A635B]">
              All confirmed orders are packed and no NDR shipments require follow-up.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5E0D8]">
              {[...ndrOrders, ...pendingToPack].map((ord) => {
                const isNdr = ord.fulfillmentStatus === 'NDR';
                const waNdr = buildWhatsAppUrl(
                  ord.address.phone,
                  `Hello ${ord.address.fullName}, writing from ${db.settings.storeName} regarding your order ${ord.orderNumber} (AWB: ${ord.tracking.awbNumber}). Our courier reported an undelivered attempt—please share a convenient time for re-delivery tomorrow.`
                );
                return (
                  <div
                    key={ord.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectOrder(ord)}
                          className="text-xs font-medium text-[#1F1D1B] underline underline-offset-4 hover:text-[#8C4A32]"
                        >
                          {ord.orderNumber}
                        </button>
                        <span
                          className={`px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                            isNdr
                              ? 'bg-[#8C4A32] text-[#FAF8F5]'
                              : 'border border-[#E5E0D8] bg-[#F2EEE8] text-[#1F1D1B]'
                          }`}
                        >
                          {isNdr ? 'NDR Follow-Up' : 'Needs Packing'}
                        </span>
                        <span className="text-[11px] text-[#6A635B]">
                          {ord.paymentMode} · {formatINR(ord.total, sym)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6A635B]">
                        {ord.address.fullName} ({ord.address.city} {ord.address.pincode}) ·{' '}
                        {ord.items.map((i) => `${i.title} [${i.size}]`).join(', ')}
                      </p>
                      {isNdr && ord.tracking.ndrReason && (
                        <p className="mt-0.5 text-[11px] text-[#8C4A32]">
                          Courier Note: {ord.tracking.ndrReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isNdr ? (
                        <a
                          href={waNdr}
                          target="_blank"
                          rel="noreferrer"
                          className="border border-[#8C4A32] px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] text-[#8C4A32] hover:bg-[#8C4A32] hover:text-[#FAF8F5]"
                        >
                          WhatsApp Re-Attempt
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onQuickMarkPacked(ord.id)}
                          className="bg-[#8C4A32] px-3 py-1.5 text-[11px] uppercase tracking-[0.1em] text-[#FAF8F5] hover:bg-[#723A26]"
                        >
                          Mark Packed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectOrder(ord)}
                        className="border border-[#E5E0D8] px-3 py-1.5 text-[11px] text-[#1F1D1B] hover:border-[#1F1D1B]"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low-Stock Size Alerts */}
        <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6A635B]">
                Stockroom Watch (≤ {threshold} pcs)
              </p>
              <h3 className="font-editorial text-2xl text-[#1F1D1B]">Low-Stock Size Alerts</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs text-[#8C4A32] underline underline-offset-4"
            >
              Restock Matrix
            </button>
          </div>

          {lowStockVariants.length === 0 ? (
            <p className="py-8 text-xs text-[#6A635B]">No low-stock size alerts.</p>
          ) : (
            <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-[#E5E0D8]">
              {lowStockVariants.slice(0, 10).map((al, i) => (
                <div key={`${al.productId}-${al.size}-${i}`} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-[#1F1D1B]">
                      {al.title} — <span className="text-[#8C4A32]">Size {al.size}</span>
                    </p>
                    {al.sku && <p className="text-[11px] text-[#6A635B]">{al.sku}</p>}
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-medium ${
                      al.stock === 0
                        ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                        : 'bg-[#F2EEE8] text-[#8C4A32] border border-[#8C4A32]/30'
                    }`}
                  >
                    {al.stock === 0 ? 'Sold Out' : `${al.stock} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
