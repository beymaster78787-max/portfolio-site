'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LifeBuoy,
  Image as ImageIcon,
  LogOut,
  Menu,
  Package,
  RefreshCcw,
  Settings,
  ShoppingBag,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { KalaDatabase, Order } from '@/lib/types';
import { AdminLogin } from './AdminLogin';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminStorefrontCmsTab } from './AdminStorefrontCmsTab';
import { AdminCustomersTab } from './AdminCustomersTab';
import { AdminProfileTab } from './AdminProfileTab';
import { AdminBannerTab } from './AdminBannerTab';
import { AdminHelpdeskTab } from './AdminHelpdeskTab';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'returns'
  | 'products'
  | 'cms'
  | 'customers'
  | 'helpdesk'
  | 'banner'
  | 'profile';

export function AdminWorkspace({
  initialAuthenticated,
  initialDb,
  wordmark,
}: {
  initialAuthenticated: boolean;
  initialDb: KalaDatabase | null;
  wordmark: string;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [db, setDb] = useState<KalaDatabase | null>(initialDb);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [focusedOrder, setFocusedOrder] = useState<Order | null>(null);
  const [adminEmail, setAdminEmail] = useState('');

  useEffect(() => {
    if (!authenticated) return;
    fetch('/api/admin/account', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.email && setAdminEmail(d.email))
      .catch(() => undefined);
  }, [authenticated]);

  const refreshData = async () => {
    const res = await fetch('/api/admin/data', { cache: 'no-store' });
    if (res.status === 401) {
      setAuthenticated(false);
      setDb(null);
      return;
    }
    if (res.ok) {
      const nextDb = (await res.json()) as KalaDatabase;
      setDb(nextDb);
    }
  };

  const handleLoginSuccess = async () => {
    setAuthenticated(true);
    await refreshData();
  };

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setAuthenticated(false);
    setDb(null);
  };

  const handleQuickMarkPacked = async (orderId: string) => {
    await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        fulfillmentStatus: 'Packed',
        timelineNote: 'Marked Packed from Overview Quick-Action queue',
      }),
    });
    await refreshData();
  };

  if (!authenticated || !db) {
    return <AdminLogin wordmark={wordmark} onSuccess={handleLoginSuccess} />;
  }

  const pendingPackCount = db.orders.filter((o) => o.fulfillmentStatus === 'Confirmed').length;
  const openReturnsCount = db.returnRequests.filter(
    (r) => r.status !== 'Completed / Refunded' && r.status !== 'Declined'
  ).length;
  const openTicketsCount = (db.helpdeskTickets || []).filter(
    (t) => t.status === 'Open' || t.status === 'In Progress'
  ).length;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview & Metrics', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders & Dispatch', icon: ShoppingBag, badge: pendingPackCount },
    { id: 'returns', label: 'Returns & Exchanges', icon: RefreshCcw, badge: openReturnsCount },
    { id: 'products', label: 'Dresses & Size Stock', icon: Package },
    { id: 'customers', label: 'Customers CRM', icon: Users },
    { id: 'helpdesk', label: 'Helpdesk', icon: LifeBuoy, badge: openTicketsCount },
    { id: 'banner', label: 'Homepage Banner', icon: ImageIcon },
    { id: 'profile', label: 'Store Profile', icon: UserCog },
    { id: 'cms', label: 'Website & Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] text-[#1F1D1B]">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`no-print hidden md:flex flex-col justify-between border-r border-[#E5E0D8] bg-[#F2EEE8] transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[#E5E0D8] px-4">
            {!sidebarCollapsed && (
              <div>
                <p className="font-editorial text-lg tracking-[0.2em] uppercase text-[#1F1D1B]">
                  {db.settings.wordmark}
                </p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#6A635B]">
                  Studio Console
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-1.5 text-[#6A635B] hover:text-[#1F1D1B]"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="mt-4 space-y-1 px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id !== 'orders') setFocusedOrder(null);
                    setActiveTab(item.id);
                  }}
                  title={item.label}
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-xs transition-colors ${
                    active
                      ? 'bg-[#1F1D1B] text-[#FAF8F5]'
                      : 'text-[#1F1D1B] hover:bg-[#FAF8F5]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 flex-shrink-0 stroke-[1.6]" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && item.badge ? (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-medium ${
                        active ? 'bg-[#8C4A32] text-[#FAF8F5]' : 'bg-[#8C4A32]/15 text-[#8C4A32]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#E5E0D8] p-3 space-y-1.5">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#1F1D1B] hover:bg-[#FAF8F5]"
            title="Open live storefront"
          >
            <ExternalLink className="h-4 w-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>View Live Storefront</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-[#8C4A32] hover:bg-[#FAF8F5]"
            title="Sign out"
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Utility Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E0D8] bg-[#FAF8F5] px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="p-1.5 md:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-editorial text-2xl text-[#1F1D1B]">
                {navItems.find((i) => i.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 border border-[#E5E0D8] bg-[#F2EEE8] px-3 py-1.5 text-xs text-[#1F1D1B] hover:border-[#1F1D1B]"
            >
              <span>Storefront</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </header>

        {/* Mobile Admin Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <button
              type="button"
              aria-label="Close admin drawer"
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-[#1F1D1B]/40"
            />
            <div className="relative z-10 flex h-full w-64 flex-col justify-between bg-[#F2EEE8] p-4">
              <div>
                <div className="flex items-center justify-between border-b border-[#E5E0D8] pb-3">
                  <span className="font-editorial text-lg tracking-[0.2em] uppercase">
                    {db.settings.wordmark}
                  </span>
                  <button type="button" onClick={() => setMobileNavOpen(false)}>
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="mt-4 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 px-3 py-2.5 text-xs ${
                          activeTab === item.id ? 'bg-[#1F1D1B] text-[#FAF8F5]' : 'text-[#1F1D1B]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 border-t border-[#E5E0D8] pt-3 text-xs text-[#8C4A32]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminOverviewTab
              db={db}
              onNavigateTab={(t) => setActiveTab(t)}
              onSelectOrder={(ord) => {
                setFocusedOrder(ord);
                setActiveTab('orders');
              }}
              onQuickMarkPacked={handleQuickMarkPacked}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersTab
              db={db}
              initialSelectedOrder={focusedOrder}
              defaultSubView="orders"
              onRefresh={refreshData}
            />
          )}

          {activeTab === 'returns' && (
            <AdminOrdersTab
              db={db}
              defaultSubView="returns"
              onRefresh={refreshData}
            />
          )}

          {activeTab === 'products' && (
            <AdminProductsTab db={db} onRefresh={refreshData} />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersTab
              db={db}
              onRefresh={refreshData}
              onSelectOrder={(ord) => {
                setFocusedOrder(ord);
                setActiveTab('orders');
              }}
            />
          )}

          {activeTab === 'helpdesk' && <AdminHelpdeskTab db={db} onRefresh={refreshData} />}

          {activeTab === 'banner' && <AdminBannerTab db={db} onRefresh={refreshData} />}

          {activeTab === 'profile' && (
            <AdminProfileTab
              db={db}
              adminEmail={adminEmail}
              onRefresh={refreshData}
              onEmailChanged={setAdminEmail}
            />
          )}

          {activeTab === 'cms' && (
            <AdminStorefrontCmsTab db={db} onRefresh={refreshData} />
          )}
        </main>
      </div>
    </div>
  );
}
