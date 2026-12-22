"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  MessageSquare,
  Settings,
  LogOut,
  Plus,
  Trash2,
  ExternalLink,
  Upload,
  CheckCircle2,
  Database,
  Headset,
  Layers,
  MousePointerClick,
  Image as ImageIcon,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Monitor,
  Smartphone,
} from "lucide-react";
import {
  PropertyDTO,
  InquiryDTO,
  SiteSettingsDTO,
  AvailabilityStatus,
  InquiryStatus,
  InteractiveTourType,
} from "@/lib/types";
import { SessionPayload } from "@/lib/security";
import {
  formatCurrency,
  inquiryStatusBadge,
  statusColorClasses,
} from "@/lib/format";
import { ContactHelpDeskEditor } from "@/components/admin/ContactHelpDeskEditor";

type AdminTab = "OVERVIEW" | "BANNER" | "PROPERTIES" | "INQUIRIES" | "CONTACT";

interface AdminDashboardClientProps {
  adminUser: SessionPayload;
  initialProperties: PropertyDTO[];
  initialInquiries: InquiryDTO[];
  initialSettings: SiteSettingsDTO;
  postgresConfigured: boolean;
  initialTab?: string;
}

interface PropertyFormState {
  id?: string;
  type: "apartment" | "land";
  title: string;
  slug: string;
  tagline: string;
  location: string;
  city: string;
  price: number;
  pricePerSqFt: number;
  dimensions: string;
  areaSqFt: number;
  bhk: number;
  facing: string;
  reraNumber: string;
  possession: string;
  heroMediaUrl: string;
  exteriorImageUrl: string;
  apartmentCutawayImageUrl: string;
  landScrollVideoUrl: string;
  landOverheadImageUrl: string;
  baseMapUrl: string;
  brochureUrl: string;
  interactiveTourEnabled: boolean;
  interactiveTourType: InteractiveTourType;
  interactiveTourUrl: string;
  isPublished: boolean;
  description: string;
  amenitiesText: string;
}

const DEFAULT_PROP_FORM: PropertyFormState = {
  type: "apartment",
  title: "",
  slug: "",
  tagline: "",
  location: "",
  city: "Bengaluru",
  price: 16500000,
  pricePerSqFt: 9500,
  dimensions: "1,850 sq.ft. · 3 BHK",
  areaSqFt: 1850,
  bhk: 3,
  facing: "East",
  reraNumber: "",
  possession: "Dec 2027",
  heroMediaUrl: "/media/hero-apartment.jpg",
  exteriorImageUrl: "/media/apartment-cutaway.jpg",
  apartmentCutawayImageUrl: "/media/apartment-cutaway.jpg",
  landScrollVideoUrl: "/media/aurelia-showcase.mp4",
  landOverheadImageUrl: "/media/land-masterplan.jpg",
  baseMapUrl: "/media/apartment-floorplan.jpg",
  brochureUrl: "",
  interactiveTourEnabled: true,
  interactiveTourType: "floor_to_room_3d_scroll",
  interactiveTourUrl: "",
  isPublished: true,
  description: "",
  amenitiesText: "Rooftop Lounge, EV Charging, 24x7 Security, Landscaped Gardens",
};

export function AdminDashboardClient({
  adminUser,
  initialProperties,
  initialInquiries,
  initialSettings,
  postgresConfigured,
  initialTab,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const validInitialTab: AdminTab =
    initialTab === "BANNER" ||
    initialTab === "PROPERTIES" ||
    initialTab === "INQUIRIES" ||
    initialTab === "CONTACT"
      ? initialTab
      : initialTab === "SETTINGS"
      ? "CONTACT"
      : "OVERVIEW";

  const [tab, setTab] = useState<AdminTab>(validInitialTab);
  const [properties, setProperties] =
    useState<PropertyDTO[]>(initialProperties);
  const [inquiries, setInquiries] = useState<InquiryDTO[]>(initialInquiries);
  const [settings, setSettings] = useState<SiteSettingsDTO>(initialSettings);
  const [toast, setToast] = useState<string | null>(null);
  const [bannerPreviewMode, setBannerPreviewMode] = useState<
    "DESKTOP" | "MOBILE"
  >("DESKTOP");

  const [activePropertyId, setActivePropertyId] = useState<string>(
    initialProperties[0]?.id || ""
  );
  const [showPropModal, setShowPropModal] = useState(false);
  const [propForm, setPropForm] =
    useState<PropertyFormState>(DEFAULT_PROP_FORM);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const [inquiryFilter, setInquiryFilter] = useState<string>("all");
  const [inquirySearch, setInquirySearch] = useState<string>("");
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshData = async () => {
    const [pRes, iRes, sRes] = await Promise.all([
      fetch("/api/properties?includeDrafts=1"),
      fetch("/api/inquiries"),
      fetch("/api/settings"),
    ]);
    if (pRes.ok) {
      const pJson = await pRes.json();
      setProperties(pJson.properties);
    }
    if (iRes.ok) {
      const iJson = await iRes.json();
      setInquiries(iJson.inquiries);
    }
    if (sRes.ok) {
      const sJson = await sRes.json();
      setSettings(sJson.settings);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleFileUpload = async (
    file: File,
    fieldKey: string
  ): Promise<string | null> => {
    setUploadingField(fieldKey);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", {
      method: "POST",
      body: fd,
    });
    setUploadingField(null);
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Upload failed");
      return null;
    }
    return data.url as string;
  };

  const openCreateModal = () => {
    setPropForm(DEFAULT_PROP_FORM);
    setShowPropModal(true);
  };

  const openEditModal = (p: PropertyDTO) => {
    setPropForm({
      id: p.id,
      type: p.type,
      title: p.title,
      slug: p.slug,
      tagline: p.tagline,
      location: p.location,
      city: p.city,
      price: p.price,
      pricePerSqFt: p.pricePerSqFt,
      dimensions: p.dimensions,
      areaSqFt: p.areaSqFt,
      bhk: p.bhk ?? 3,
      facing: p.facing,
      reraNumber: p.reraNumber || "",
      possession: p.possession || "",
      heroMediaUrl: p.heroMediaUrl,
      exteriorImageUrl:
        p.apartmentCutawayImageUrl || p.exteriorImageUrl || p.heroMediaUrl,
      apartmentCutawayImageUrl:
        p.apartmentCutawayImageUrl ||
        p.exteriorImageUrl ||
        "/media/apartment-cutaway.jpg",
      landScrollVideoUrl: p.landScrollVideoUrl || "",
      landOverheadImageUrl: p.landOverheadImageUrl || p.baseMapUrl,
      baseMapUrl: p.baseMapUrl,
      brochureUrl: p.brochureUrl || "",
      interactiveTourEnabled: p.interactiveTourEnabled,
      interactiveTourType: p.interactiveTourType,
      interactiveTourUrl: p.interactiveTourUrl || "",
      isPublished: p.isPublished,
      description: p.description,
      amenitiesText: p.amenities.join(", "),
    });
    setShowPropModal(true);
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const amenities = propForm.amenitiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (propForm.id) {
      const res = await fetch(`/api/properties/${propForm.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: propForm.title,
          ...(propForm.slug.trim() ? { slug: propForm.slug.trim() } : {}),
          tagline: propForm.tagline,
          location: propForm.location,
          city: propForm.city,
          price: Number(propForm.price),
          pricePerSqFt: Number(propForm.pricePerSqFt),
          dimensions: propForm.dimensions,
          areaSqFt: Number(propForm.areaSqFt),
          bhk: propForm.type === "apartment" ? Number(propForm.bhk) : null,
          facing: propForm.facing,
          reraNumber: propForm.reraNumber || null,
          possession: propForm.possession || null,
          heroMediaUrl: propForm.heroMediaUrl,
          exteriorImageUrl: propForm.apartmentCutawayImageUrl,
          apartmentCutawayImageUrl: propForm.apartmentCutawayImageUrl,
          landScrollVideoUrl: propForm.landScrollVideoUrl || null,
          landOverheadImageUrl: propForm.landOverheadImageUrl,
          baseMapUrl:
            propForm.type === "land"
              ? propForm.landOverheadImageUrl
              : propForm.baseMapUrl,
          brochureUrl: propForm.brochureUrl || null,
          interactiveTourEnabled: propForm.interactiveTourEnabled,
          interactiveTourType: propForm.interactiveTourType,
          interactiveTourUrl: propForm.interactiveTourUrl || null,
          isPublished: propForm.isPublished,
          description: propForm.description,
          amenities,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        notify(d.error || "Failed to update property");
        return;
      }
      setShowPropModal(false);
      await refreshData();
      notify(`Updated "${propForm.title}"!`);
    } else {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: propForm.type,
          title: propForm.title,
          ...(propForm.slug.trim() ? { slug: propForm.slug.trim() } : {}),
          tagline: propForm.tagline,
          location: propForm.location,
          city: propForm.city,
          price: Number(propForm.price),
          pricePerSqFt: Number(propForm.pricePerSqFt),
          dimensions: propForm.dimensions,
          areaSqFt: Number(propForm.areaSqFt),
          bhk: propForm.type === "apartment" ? Number(propForm.bhk) : null,
          facing: propForm.facing,
          reraNumber: propForm.reraNumber || null,
          possession: propForm.possession || null,
          description: propForm.description,
          heroMediaUrl: propForm.heroMediaUrl,
          exteriorImageUrl: propForm.apartmentCutawayImageUrl,
          apartmentCutawayImageUrl: propForm.apartmentCutawayImageUrl,
          landScrollVideoUrl: propForm.landScrollVideoUrl || null,
          landOverheadImageUrl: propForm.landOverheadImageUrl,
          baseMapUrl:
            propForm.type === "land"
              ? propForm.landOverheadImageUrl
              : propForm.baseMapUrl,
          brochureUrl: propForm.brochureUrl || null,
          interactiveTourEnabled: propForm.interactiveTourEnabled,
          interactiveTourType: propForm.interactiveTourType,
          interactiveTourUrl: propForm.interactiveTourUrl || null,
          isPublished: propForm.isPublished,
          status: "available",
          featured: true,
          amenities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to create property");
        return;
      }
      setShowPropModal(false);
      await refreshData();
      setActivePropertyId(data.property.id);
      notify(
        `Created "${data.property.title}" (${
          propForm.isPublished ? "Published" : "Saved as Draft"
        })!`
      );
    }
  };

  const handleTogglePublished = async (p: PropertyDTO) => {
    const nextPub = !p.isPublished;
    const res = await fetch(`/api/properties/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: nextPub }),
    });
    if (res.ok) {
      await refreshData();
      notify(
        nextPub
          ? `"${p.title}" is now Published Live!`
          : `"${p.title}" moved to Draft.`
      );
    }
  };

  const handleDeleteProperty = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}" and all its floors/plots?`)) return;
    const res = await fetch(`/api/properties/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshData();
      notify(`Deleted ${title}`);
    }
  };

  const handlePropertyStatus = async (
    id: string,
    status: AvailabilityStatus
  ) => {
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshData();
      notify("Updated property availability status");
    }
  };

  const handlePlotQuickStatus = async (
    plotId: string,
    status: AvailabilityStatus
  ) => {
    const res = await fetch(`/api/admin/land-plots/${plotId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshData();
      notify(`Updated Plot status → ${status}`);
    }
  };

  const handleFloorQuickStatus = async (
    floorId: string,
    status: AvailabilityStatus
  ) => {
    const res = await fetch(`/api/admin/floors/${floorId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshData();
      notify(`Updated Floor status → ${status}`);
    }
  };

  const handleInquiryUpdate = async (
    id: string,
    status: InquiryStatus,
    adminNotes: string
  ) => {
    const res = await fetch(`/api/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, adminNotes }),
    });
    if (res.ok) {
      await refreshData();
      notify("Saved inquiry status & Help Desk notes");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSavingSettings(false);
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Check your settings fields");
      return;
    }
    setSettings(data.settings);
    notify("Saved straight to PostgreSQL site_settings!");
  };

  const handleSaveFirstPageBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        heroBannerEnabled: settings.heroBannerEnabled,
        heroBannerMediaUrl: settings.heroBannerMediaUrl,
        heroBannerMobileUrl: settings.heroBannerMobileUrl,
        heroBannerTitle: settings.heroBannerTitle,
        heroBannerSubtitle: settings.heroBannerSubtitle,
        heroBannerCtaText: settings.heroBannerCtaText,
        heroBannerCtaLink: settings.heroBannerCtaLink,
      }),
    });
    setSavingSettings(false);
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Check banner fields");
      return;
    }
    setSettings(data.settings);
    notify("First-Page Banner updated live in PostgreSQL!");
  };

  const activeProp =
    properties.find((p) => p.id === activePropertyId) ?? properties[0];

  const allPlots = properties.flatMap((p) => p.landPlots);
  const allRooms = properties.flatMap((p) =>
    p.floors.flatMap((f) => f.rooms)
  );
  const availCount =
    allPlots.filter((p) => p.status === "available").length +
    allRooms.filter((r) => r.status === "available").length;
  const reservedCount =
    allPlots.filter((p) => p.status === "reserved").length +
    allRooms.filter((r) => r.status === "reserved").length;
  const soldCount =
    allPlots.filter((p) => p.status === "sold").length +
    allRooms.filter((r) => r.status === "sold").length;

  const filteredInquiries = inquiries.filter((i) => {
    if (inquiryFilter !== "all" && i.status !== inquiryFilter) return false;
    if (inquirySearch.trim()) {
      const q = inquirySearch.toLowerCase();
      const hay = `${i.name} ${i.email} ${i.phone} ${i.propertyTitle || ""} ${
        i.selectedRef || ""
      }`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const previewBannerUrl =
    bannerPreviewMode === "MOBILE"
      ? settings.heroBannerMobileUrl || settings.heroBannerMediaUrl
      : settings.heroBannerMediaUrl;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0B1220] text-white border-b lg:border-b-0 lg:border-r border-slate-800 p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#C8923A] flex items-center justify-center text-slate-950">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">
                {settings.companyName}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-[#E5B35C]">
                Admin Console
              </p>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {(
              [
                { id: "OVERVIEW", label: "Overview", icon: LayoutDashboard },
                {
                  id: "BANNER",
                  label: "First-Page Banner",
                  icon: ImageIcon,
                },
                {
                  id: "PROPERTIES",
                  label: "Properties & Tours",
                  icon: Layers,
                },
                {
                  id: "INQUIRIES",
                  label: `Help Desk Inbox (${inquiries.length})`,
                  icon: MessageSquare,
                },
                {
                  id: "CONTACT",
                  label: "Contact & Help Desk Page",
                  icon: Headset,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? "bg-[#C8923A] text-slate-950"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <Link
              href="/admin/workspace"
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#E5B35C] bg-white/5 hover:bg-white/10 border border-[#C8923A]/35 transition whitespace-nowrap"
            >
              <MousePointerClick className="w-4 h-4 shrink-0" />
              <span>Floor & Plot Workspace</span>
            </Link>
          </nav>
        </div>

        <div className="hidden lg:block space-y-3 pt-6 border-t border-white/10 text-xs">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <Database className="w-3.5 h-3.5 text-[#E5B35C]" />
              <span>
                {postgresConfigured
                  ? "PostgreSQL Active"
                  : "PostgreSQL Ready (Demo Store)"}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              {adminUser.email}
            </p>
          </div>

          <Link
            href="/"
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-5 sm:p-8 max-w-6xl space-y-6 overflow-y-auto">
        {toast && (
          <div className="fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-950 text-white border border-[#C8923A] shadow-xl text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === "OVERVIEW" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Executive Overview & Analytics
                </h1>
                <p className="text-xs text-slate-500">
                  Live summary across Apartments, Land Plots, First-Page Banner,
                  and Help Desk inquiries.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("BANNER")}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold hover:border-slate-300"
                >
                  <ImageIcon className="w-4 h-4 text-[#A97624]" />
                  Edit First-Page Banner
                </button>
                <Link
                  href="/admin/workspace"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8923A] text-slate-950 text-xs font-bold shadow-sm"
                >
                  <MousePointerClick className="w-4 h-4" />
                  Floor & Plot Workspace
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setTab("PROPERTIES");
                    openCreateModal();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4 text-[#E5B35C]" />
                  Add Property
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Total Developments",
                  value: properties.length,
                  sub: `${
                    properties.filter((p) => p.isPublished).length
                  } Published · ${
                    properties.filter((p) => !p.isPublished).length
                  } Drafts`,
                },
                {
                  label: "Available Rooms & Plots",
                  value: availCount,
                  sub: "Green status across tours",
                },
                {
                  label: "Reserved / Sold",
                  value: `${reservedCount} / ${soldCount}`,
                  sub: "Yellow reserved · Red sold",
                },
                {
                  label: "Customer Inquiries",
                  value: inquiries.length,
                  sub: `${
                    inquiries.filter((i) => i.status === "new").length
                  } new unread leads`,
                },
              ].map((card, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1 shadow-xs"
                >
                  <p className="text-xs text-slate-500 font-medium">
                    {card.label}
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900">
                    {card.value}
                  </p>
                  <p className="text-[11px] text-slate-400">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Quick Top Announcement Strip Toggle */}
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Top Announcement Strip
                  </h2>
                  <p className="text-xs text-slate-500">
                    Toggle or edit the slim top announcement bar across all pages
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.bannerEnabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        bannerEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#C8923A]"
                  />
                  <span>Announcement Enabled</span>
                </label>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 text-xs">
                <input
                  type="text"
                  value={settings.bannerText}
                  onChange={(e) =>
                    setSettings({ ...settings, bannerText: e.target.value })
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-4 py-2 rounded-xl bg-[#0F172A] text-white font-semibold"
                >
                  Save Strip
                </button>
              </div>
            </form>

            {/* Recent Inquiries */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Recent Customer Inquiries
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("INQUIRIES")}
                  className="text-xs font-semibold text-[#A97624] hover:underline"
                >
                  Open Full Inbox →
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {inquiries.slice(0, 5).map((inq) => (
                  <div
                    key={inq.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {inq.name}{" "}
                        <span className="font-normal text-slate-500">
                          ({inq.phone})
                        </span>
                      </p>
                      <p className="text-slate-600">
                        {inq.propertyTitle || "General Help Desk"}{" "}
                        {inq.selectedRef && (
                          <span className="text-[#A97624] font-semibold">
                            · {inq.selectedRef}
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-md border font-semibold self-start sm:self-auto ${inquiryStatusBadge(
                        inq.status
                      )}`}
                    >
                      {inq.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FIRST-PAGE BANNER MANAGER */}
        {tab === "BANNER" && (
          <form onSubmit={handleSaveFirstPageBanner} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  First-Page Hero Banner Manager
                </h1>
                <p className="text-xs text-slate-500">
                  Dynamically control the homepage hero media (desktop & mobile
                  image or looping .mp4 video), headline, subtext, CTA, and
                  visibility in PostgreSQL.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.heroBannerEnabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        heroBannerEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#C8923A]"
                  />
                  <span>
                    {settings.heroBannerEnabled
                      ? "Banner Visible"
                      : "Banner Hidden"}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 text-xs font-extrabold shadow-md transition"
                >
                  {savingSettings ? "Saving..." : "Save First-Page Banner"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Editor Fields */}
              <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Desktop Banner Image or Looping Video (.mp4 / .webm)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={settings.heroBannerMediaUrl}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroBannerMediaUrl: e.target.value,
                        })
                      }
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    />
                    <label className="px-3.5 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                      {uploadingField === "heroDesktop" ? "..." : "Upload"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await handleFileUpload(f, "heroDesktop");
                          if (url) {
                            setSettings({
                              ...settings,
                              heroBannerMediaUrl: url,
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mobile Banner Image or Video
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={settings.heroBannerMobileUrl}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroBannerMobileUrl: e.target.value,
                        })
                      }
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    />
                    <label className="px-3.5 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                      {uploadingField === "heroMobile" ? "..." : "Upload"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await handleFileUpload(f, "heroMobile");
                          if (url) {
                            setSettings({
                              ...settings,
                              heroBannerMobileUrl: url,
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hero Headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.heroBannerTitle}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        heroBannerTitle: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hero Subtext
                  </label>
                  <textarea
                    rows={3}
                    value={settings.heroBannerSubtitle}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        heroBannerSubtitle: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      CTA Button Label *
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.heroBannerCtaText}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroBannerCtaText: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      CTA Target Link *
                    </label>
                    <input
                      type="text"
                      required
                      value={settings.heroBannerCtaLink}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroBannerCtaLink: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Live Banner Preview */}
              <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Live First-Page Banner Preview
                  </span>
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => setBannerPreviewMode("DESKTOP")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold ${
                        bannerPreviewMode === "DESKTOP"
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600"
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" /> Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerPreviewMode("MOBILE")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold ${
                        bannerPreviewMode === "MOBILE"
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600"
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" /> Mobile
                    </button>
                  </div>
                </div>

                <div
                  className={`relative mx-auto rounded-2xl overflow-hidden bg-slate-950 text-white border border-slate-800 ${
                    bannerPreviewMode === "MOBILE"
                      ? "max-w-[290px] h-[380px]"
                      : "w-full h-[300px]"
                  }`}
                >
                  {/\.(mp4|webm)(\?|$)/i.test(previewBannerUrl) ? (
                    <video
                      key={previewBannerUrl}
                      src={previewBannerUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={previewBannerUrl}
                      alt="Hero Preview"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-transparent p-6 flex flex-col justify-end space-y-2.5">
                    {!settings.heroBannerEnabled && (
                      <span className="self-start px-2 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold">
                        CURRENTLY HIDDEN
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold leading-tight">
                      {settings.heroBannerTitle}
                    </h3>
                    <p className="text-[11px] text-slate-300 line-clamp-2">
                      {settings.heroBannerSubtitle}
                    </p>
                    <span className="self-start px-3.5 py-1.5 rounded-lg bg-[#C8923A] text-slate-950 text-[11px] font-extrabold">
                      {settings.heroBannerCtaText} →
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB 3: PROPERTIES, BROCHURE, INTERACTIVE TOUR & DRAFT/PUBLISH MANAGER */}
        {tab === "PROPERTIES" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Property, Brochure & Interactive Tour Manager
                </h1>
                <p className="text-xs text-slate-500">
                  Configure PDF brochures, interactive scroll tours,
                  Draft/Published visibility, and one-click plot/floor statuses.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition"
              >
                <Plus className="w-4 h-4 text-[#E5B35C]" />
                Add Apartment or Land
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {properties.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePropertyId(p.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                    activeProp?.id === p.id
                      ? "bg-[#0F172A] text-white border-[#0F172A]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span>{p.title}</span>
                  {!p.isPublished && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold">
                      DRAFT
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeProp && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={activeProp.heroMediaUrl}
                      alt={activeProp.title}
                      className="w-24 h-18 rounded-xl object-cover shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-slate-900">
                          {activeProp.title}
                        </h2>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            activeProp.isPublished
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {activeProp.isPublished ? "PUBLISHED" : "DRAFT"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {activeProp.location}, {activeProp.city} ·{" "}
                        {formatCurrency(activeProp.price)} · Tour:{" "}
                        <strong>
                          {activeProp.interactiveTourEnabled
                            ? activeProp.interactiveTourType ===
                              "scroll_plot_selection"
                              ? "Scroll Plot Selection"
                              : "Floor-to-Room 3D Scroll"
                            : "Disabled"}
                        </strong>
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
                        <Link
                          href={`/tours/${activeProp.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 font-bold text-[#0F172A] bg-amber-100/80 px-2 py-0.5 rounded-md hover:bg-amber-200/80 transition"
                        >
                          Interactive Tour (/tours/{activeProp.slug}){" "}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <Link
                          href={`/properties/${activeProp.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 font-bold text-[#A97624] hover:underline"
                        >
                          Custom Page (/properties/{activeProp.slug}){" "}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        {activeProp.brochureUrl && (
                          <a
                            href={activeProp.brochureUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                          >
                            <FileText className="w-3 h-3" /> PDF Brochure Active
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(activeProp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Brochure & Tour
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePublished(activeProp)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                        activeProp.isPublished
                          ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                          : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-500"
                      }`}
                    >
                      {activeProp.isPublished ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Move to Draft
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Publish Live
                        </>
                      )}
                    </button>

                    <select
                      value={activeProp.status}
                      onChange={(e) =>
                        handlePropertyStatus(
                          activeProp.id,
                          e.target.value as AvailabilityStatus
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                    >
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="sold">Sold</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteProperty(activeProp.id, activeProp.title)
                      }
                      className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                      title="Delete Property"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* One-Click Status Toggles for Land Plots OR Apartment Floors */}
                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        One-Click{" "}
                        {activeProp.type === "land"
                          ? `Land Plot Statuses (${activeProp.landPlots.length})`
                          : `Apartment Floor Statuses (${activeProp.floors.length})`}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Changes immediately update the live color-coded scroll
                        tour at <code>/properties/{activeProp.slug}</code>.
                      </p>
                    </div>
                    <Link
                      href={`/admin/workspace?propertyId=${activeProp.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] text-white text-xs font-semibold"
                    >
                      <MousePointerClick className="w-3.5 h-3.5 text-[#E5B35C]" />
                      Visual Floor, Room & Plot Workspace
                    </Link>
                  </div>

                  {activeProp.type === "land" ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {activeProp.landPlots.map((pl) => (
                        <div
                          key={pl.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {pl.label}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {pl.dimensions} · {pl.areaSqFt} ft²
                            </p>
                          </div>
                          <select
                            value={pl.status}
                            onChange={(e) =>
                              handlePlotQuickStatus(
                                pl.id,
                                e.target.value as AvailabilityStatus
                              )
                            }
                            className={`w-full px-2 py-1 rounded-lg border text-[11px] font-bold ${statusColorClasses(
                              pl.status
                            )}`}
                          >
                            <option value="available">Available (Green)</option>
                            <option value="reserved">Reserved (Yellow)</option>
                            <option value="sold">Sold (Red)</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {activeProp.floors.map((fl) => (
                        <div
                          key={fl.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {fl.label}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {fl.rooms.length} Rooms Configured
                            </p>
                          </div>
                          <select
                            value={fl.status}
                            onChange={(e) =>
                              handleFloorQuickStatus(
                                fl.id,
                                e.target.value as AvailabilityStatus
                              )
                            }
                            className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${statusColorClasses(
                              fl.status
                            )}`}
                          >
                            <option value="available">Available (Green)</option>
                            <option value="reserved">Reserved (Yellow)</option>
                            <option value="sold">Sold (Red)</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4 & 5: CONTACT & HELP DESK FULL-PAGE EDITOR + INBOX */}
        {tab === "INQUIRIES" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Help Desk &amp; Contact Inbox
                </h1>
                <p className="text-xs text-slate-500">
                  Track leads pre-tagged with exact Floor/Room or Plot #
                  selections.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("CONTACT")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C8923A] text-slate-950 text-xs font-extrabold"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Edit Contact &amp; Help Desk Page →
                </button>
                <input
                  type="text"
                  value={inquirySearch}
                  onChange={(e) => setInquirySearch(e.target.value)}
                  placeholder="Search name, phone, plot..."
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs"
                />
                {(
                  ["all", "new", "in_progress", "follow_up", "resolved"] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setInquiryFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      inquiryFilter === st
                        ? "bg-[#0F172A] text-white"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {st.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredInquiries.map((inq) => (
                <InquiryAdminRow
                  key={inq.id}
                  inquiry={inq}
                  onSave={handleInquiryUpdate}
                />
              ))}
              {filteredInquiries.length === 0 && (
                <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-xs text-slate-500">
                  No inquiries matching your filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: FULL-PAGE CONTACT & HELP DESK EDITOR + LIVE INBOX ALONGSIDE */}
        {tab === "CONTACT" && (
          <div className="space-y-8">
            <ContactHelpDeskEditor
              settings={settings}
              setSettings={setSettings}
              onSave={handleSaveSettings}
              saving={savingSettings}
              uploadingField={uploadingField}
              onUploadFile={handleFileUpload}
            />

            {/* Incoming Help Desk & Contact Inbox Right Alongside the Full-Page Editor */}
            <div className="rounded-3xl bg-slate-200/55 border border-slate-300/80 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#A97624]">
                    Live Incoming Leads ({inquiries.length})
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Help Desk &amp; Contact Inbox
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={inquirySearch}
                    onChange={(e) => setInquirySearch(e.target.value)}
                    placeholder="Filter inbox..."
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs"
                  />
                  {(
                    ["all", "new", "in_progress", "follow_up", "resolved"] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setInquiryFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        inquiryFilter === st
                          ? "bg-[#0F172A] text-white"
                          : "bg-white text-slate-600 border border-slate-200"
                      }`}
                    >
                      {st.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredInquiries.map((inq) => (
                  <InquiryAdminRow
                    key={inq.id}
                    inquiry={inq}
                    onSave={handleInquiryUpdate}
                  />
                ))}
                {filteredInquiries.length === 0 && (
                  <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
                    No inquiries matching your filter.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT PROPERTY MODAL (WITH BROCHURE, INTERACTIVE TOUR & DRAFT/PUBLISH) */}
      {showPropModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProperty}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {propForm.id
                    ? `Edit Property · ${propForm.title}`
                    : "Add New Property Listing"}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure specs, PDF brochure, interactive scroll tour, and
                  Draft/Published state.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPropModal(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Property Type
                </label>
                <select
                  disabled={Boolean(propForm.id)}
                  value={propForm.type}
                  onChange={(e) => {
                    const nextType = e.target.value as "apartment" | "land";
                    setPropForm({
                      ...propForm,
                      type: nextType,
                      interactiveTourType:
                        nextType === "land"
                          ? "scroll_plot_selection"
                          : "floor_to_room_3d_scroll",
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 disabled:opacity-60"
                >
                  <option value="apartment">Apartment</option>
                  <option value="land">Land / Plot Layout</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={propForm.title}
                  onChange={(e) =>
                    setPropForm({ ...propForm, title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Custom Page Slug (/properties/[slug])
                </label>
                <input
                  type="text"
                  placeholder="auto-generated-from-title"
                  value={propForm.slug}
                  onChange={(e) =>
                    setPropForm({
                      ...propForm,
                      slug: e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, "-")
                        .replace(/(^-|-$)/g, ""),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={propForm.tagline}
                  onChange={(e) =>
                    setPropForm({ ...propForm, tagline: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={propForm.location}
                  onChange={(e) =>
                    setPropForm({ ...propForm, location: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Dimensions *
                </label>
                <input
                  type="text"
                  required
                  value={propForm.dimensions}
                  onChange={(e) =>
                    setPropForm({ ...propForm, dimensions: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Starting Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  value={propForm.price}
                  onChange={(e) =>
                    setPropForm({ ...propForm, price: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Area (sq.ft.) *
                </label>
                <input
                  type="number"
                  required
                  value={propForm.areaSqFt}
                  onChange={(e) =>
                    setPropForm({
                      ...propForm,
                      areaSqFt: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Facing Direction
                </label>
                <input
                  type="text"
                  value={propForm.facing}
                  onChange={(e) =>
                    setPropForm({ ...propForm, facing: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Cover / Hero Media
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={propForm.heroMediaUrl}
                    onChange={(e) =>
                      setPropForm({ ...propForm, heroMediaUrl: e.target.value })
                    }
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                  <label className="px-3 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                    {uploadingField === "propHero" ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await handleFileUpload(f, "propHero");
                        if (url) {
                          setPropForm({
                            ...propForm,
                            heroMediaUrl: url,
                            exteriorImageUrl: url,
                          });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* BROCHURE UPLOAD SECTION (PDF max 10 MB) */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block font-bold text-slate-800">
                Brochure Option (PDF Upload, max 10 MB)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Upload PDF brochure or paste /media/...pdf URL"
                  value={propForm.brochureUrl}
                  onChange={(e) =>
                    setPropForm({ ...propForm, brochureUrl: e.target.value })
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                />
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#E5B35C]" />
                  <span>
                    {uploadingField === "brochure"
                      ? "Uploading..."
                      : "Upload PDF"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await handleFileUpload(f, "brochure");
                      if (url) setPropForm({ ...propForm, brochureUrl: url });
                    }}
                  />
                </label>
              </div>
            </div>

            {/* INTERACTIVE TOUR CONFIGURATION SECTION */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-800">
                  Interactive Tour Configuration
                </span>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={propForm.interactiveTourEnabled}
                    onChange={(e) =>
                      setPropForm({
                        ...propForm,
                        interactiveTourEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#C8923A]"
                  />
                  <span>Enable Interactive Tour</span>
                </label>
              </div>

              {propForm.interactiveTourEnabled && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Tour Experience Flow
                      </label>
                      <select
                        value={propForm.interactiveTourType}
                        onChange={(e) =>
                          setPropForm({
                            ...propForm,
                            interactiveTourType: e.target
                              .value as InteractiveTourType,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                      >
                        <option value="floor_to_room_3d_scroll">
                          Cutaway Exterior → Floor → Room Scroll Video (Apartments)
                        </option>
                        <option value="scroll_plot_selection">
                          Video-Scroll Flyover → Overhead Land View (Land)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Fallback / Primary Tour Video (.mp4/.webm or URL)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="/media/aurelia-showcase.mp4 or https://..."
                          value={propForm.interactiveTourUrl}
                          onChange={(e) =>
                            setPropForm({
                              ...propForm,
                              interactiveTourUrl: e.target.value,
                            })
                          }
                          className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                        />
                        <label className="px-3 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                          {uploadingField === "tourVideo" ? "..." : "Upload"}
                          <input
                            type="file"
                            accept="video/mp4,video/webm"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await handleFileUpload(f, "tourVideo");
                              if (url) {
                                setPropForm({
                                  ...propForm,
                                  interactiveTourUrl: url,
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {propForm.type === "land" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          1) Land Scroll-Flyover Video (.mp4)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="/media/aurelia-showcase.mp4"
                            value={propForm.landScrollVideoUrl}
                            onChange={(e) =>
                              setPropForm({
                                ...propForm,
                                landScrollVideoUrl: e.target.value,
                              })
                            }
                            className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                          />
                          <label className="px-3 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                            {uploadingField === "landScrollVid" ? "..." : "Upload"}
                            <input
                              type="file"
                              accept="video/mp4,video/webm"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const url = await handleFileUpload(
                                  f,
                                  "landScrollVid"
                                );
                                if (url) {
                                  setPropForm({
                                    ...propForm,
                                    landScrollVideoUrl: url,
                                  });
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          2) Final High-Altitude Overhead Land Image
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="/media/land-masterplan.jpg"
                            value={propForm.landOverheadImageUrl}
                            onChange={(e) =>
                              setPropForm({
                                ...propForm,
                                landOverheadImageUrl: e.target.value,
                                baseMapUrl: e.target.value || propForm.baseMapUrl,
                              })
                            }
                            className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                          />
                          <label className="px-3 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                            {uploadingField === "landOverheadImg"
                              ? "..."
                              : "Upload"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const url = await handleFileUpload(
                                  f,
                                  "landOverheadImg"
                                );
                                if (url) {
                                  setPropForm({
                                    ...propForm,
                                    landOverheadImageUrl: url,
                                    baseMapUrl: url,
                                  });
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-slate-200/80">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Full Cutaway Apartment Exterior Image (Step 1 Clickable Floors)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="/media/apartment-cutaway.jpg"
                          value={propForm.apartmentCutawayImageUrl}
                          onChange={(e) =>
                            setPropForm({
                              ...propForm,
                              apartmentCutawayImageUrl: e.target.value,
                              exteriorImageUrl:
                                e.target.value || propForm.exteriorImageUrl,
                            })
                          }
                          className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                        />
                        <label className="px-3 py-2 rounded-xl bg-[#0F172A] text-white font-semibold cursor-pointer">
                          {uploadingField === "aptCutawayImg"
                            ? "..."
                            : "Upload Cutaway"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await handleFileUpload(
                                f,
                                "aptCutawayImg"
                              );
                              if (url) {
                                setPropForm({
                                  ...propForm,
                                  apartmentCutawayImageUrl: url,
                                  exteriorImageUrl: url,
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {propForm.id && (
                <Link
                  href={`/admin/workspace?propertyId=${propForm.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A97624] hover:underline"
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  Configure Floor Bands, Room Hotspots & Plot Boxes in Visual
                  Workspace →
                </Link>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                required
                value={propForm.description}
                onChange={(e) =>
                  setPropForm({ ...propForm, description: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>

            {/* DRAFT / PUBLISHED TOGGLE + SUBMIT */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={propForm.isPublished}
                  onChange={(e) =>
                    setPropForm({ ...propForm, isPublished: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>
                  {propForm.isPublished
                    ? "Publish Live Immediately"
                    : "Save as Draft (Hidden from Public)"}
                </span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPropModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#C8923A] hover:bg-[#d9a248] text-slate-950 font-extrabold"
                >
                  {propForm.id
                    ? "Save Property Changes"
                    : propForm.isPublished
                    ? "Publish Property"
                    : "Save Draft"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function InquiryAdminRow({
  inquiry,
  onSave,
}: {
  inquiry: InquiryDTO;
  onSave: (id: string, status: InquiryStatus, notes: string) => void;
}) {
  const [status, setStatus] = useState<InquiryStatus>(inquiry.status);
  const [notes, setNotes] = useState(inquiry.adminNotes || "");
  const cleanPhone = inquiry.phone.replace(/\D/g, "");

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">{inquiry.name}</h3>
            {inquiry.selectedRef && (
              <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-[#C8923A]/40 text-[#8F6319] font-semibold">
                {inquiry.selectedRef}
              </span>
            )}
          </div>
          <p className="text-slate-500 mt-0.5">
            {inquiry.propertyTitle || `Interest: ${inquiry.interestType}`} ·{" "}
            <a href={`mailto:${inquiry.email}`} className="underline">
              {inquiry.email}
            </a>{" "}
            · {inquiry.phone}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {cleanPhone.length >= 8 && (
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                `Hello ${inquiry.name}, following up on your inquiry${
                  inquiry.selectedRef ? ` for ${inquiry.selectedRef}` : ""
                }.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold hover:bg-emerald-100"
            >
              WhatsApp Lead
            </a>
          )}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as InquiryStatus)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-bold"
          >
            <option value="new">New</option>
            <option value="in_progress">In Progress</option>
            <option value="follow_up">Follow-Up</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      <p className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
        {inquiry.message}
      </p>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Internal Help Desk notes..."
          className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
        />
        <button
          type="button"
          onClick={() => onSave(inquiry.id, status, notes)}
          className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-semibold transition"
        >
          Save Update
        </button>
      </div>
    </div>
  );
}
