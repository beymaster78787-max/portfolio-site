"use client";

import React from "react";
import Link from "next/link";
import {
  Save,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  MapPin,
  HelpCircle,
  FileText,
  Sliders,
  Headset,
} from "lucide-react";
import {
  SiteSettingsDTO,
  ContactPageContentDTO,
  ContactFaqItemDTO,
  ContactInterestOptionDTO,
} from "@/lib/types";

interface ContactHelpDeskEditorProps {
  settings: SiteSettingsDTO;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettingsDTO>>;
  onSave: (e: React.FormEvent) => Promise<void>;
  saving: boolean;
  uploadingField: string | null;
  onUploadFile: (file: File, fieldKey: string) => Promise<string | null>;
}

export function ContactHelpDeskEditor({
  settings,
  setSettings,
  onSave,
  saving,
  uploadingField,
  onUploadFile,
}: ContactHelpDeskEditorProps) {
  const content = settings.contactPageContent;

  const updateContent = (patch: Partial<ContactPageContentDTO>) => {
    setSettings((prev) => ({
      ...prev,
      contactPageContent: {
        ...prev.contactPageContent,
        ...patch,
      },
    }));
  };

  const addFaqItem = () => {
    const nextItem: ContactFaqItemDTO = {
      id: `faq-${Date.now().toString(36)}`,
      question: "New Help Desk Question",
      answer: "Provide a clear, helpful response for visitors.",
    };
    updateContent({ faqs: [...content.faqs, nextItem] });
  };

  const updateFaqItem = (id: string, patch: Partial<ContactFaqItemDTO>) => {
    updateContent({
      faqs: content.faqs.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const moveFaqItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= content.faqs.length) return;
    const copy = [...content.faqs];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    updateContent({ faqs: copy });
  };

  const removeFaqItem = (id: string) => {
    updateContent({ faqs: content.faqs.filter((f) => f.id !== id) });
  };

  const addInterestOption = () => {
    const nextOpt: ContactInterestOptionDTO = {
      value: `topic-${content.interestOptions.length + 1}`,
      label: "Custom Advisory Topic",
    };
    updateContent({
      interestOptions: [...content.interestOptions, nextOpt],
    });
  };

  const updateInterestOption = (
    idx: number,
    patch: Partial<ContactInterestOptionDTO>
  ) => {
    updateContent({
      interestOptions: content.interestOptions.map((opt, i) =>
        i === idx ? { ...opt, ...patch } : opt
      ),
    });
  };

  const removeInterestOption = (idx: number) => {
    if (content.interestOptions.length <= 1) return;
    updateContent({
      interestOptions: content.interestOptions.filter((_, i) => i !== idx),
    });
  };

  return (
    <form onSubmit={onSave} className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#A97624]">
            Full-Page CMS · PostgreSQL Persisted
          </span>
          <h2 className="text-xl font-extrabold text-slate-900">
            Contact &amp; Help Desk Page Editor
          </h2>
          <p className="text-xs text-slate-500">
            Edit every section of the public Contact &amp; Help Desk page,
            Footer directory, and Floating WhatsApp button without touching
            code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/contact"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition"
          >
            Preview /contact <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C8923A] hover:bg-[#d8a148] text-slate-950 font-extrabold shadow-md transition"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving to PostgreSQL..." : "Save All Contact Changes"}
          </button>
        </div>
      </div>

      {/* 1. SECTION VISIBILITY TOGGLES */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#A97624]" />
          <h3 className="text-sm font-bold text-slate-900">
            Section Visibility Toggles (On / Off)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(
            [
              { key: "showAgencyStory", label: "Agency Story & Intro" },
              { key: "showMap", label: "Office Location Map" },
              { key: "showFaq", label: "FAQ / Help Topics" },
              { key: "showWorkingHours", label: "Working Hours" },
              { key: "showWhatsappButton", label: "WhatsApp Help Button" },
            ] as const
          ).map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800 cursor-pointer"
            >
              <span>{toggle.label}</span>
              <input
                type="checkbox"
                checked={content[toggle.key]}
                onChange={(e) =>
                  updateContent({ [toggle.key]: e.target.checked })
                }
                className="w-4 h-4 accent-[#C8923A]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 2. HERO & PAGE HEADER CONTROLS */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#A97624]" />
          <h3 className="text-sm font-bold text-slate-900">
            1. Hero &amp; Page Header Controls
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-8 space-y-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Page Hero Title *
              </label>
              <input
                type="text"
                required
                value={content.heroTitle}
                onChange={(e) => updateContent({ heroTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Page Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={content.heroSubtitle}
                onChange={(e) =>
                  updateContent({ heroSubtitle: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Header Banner Image (Upload or URL)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={content.heroBannerImageUrl}
                  onChange={(e) =>
                    updateContent({ heroBannerImageUrl: e.target.value })
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] text-white font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#E5B35C]" />
                  <span>
                    {uploadingField === "contactBanner"
                      ? "Uploading..."
                      : "Swap Banner"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await onUploadFile(f, "contactBanner");
                      if (url) updateContent({ heroBannerImageUrl: url });
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="md:col-span-4">
            <p className="font-semibold text-slate-600 mb-1">
              Banner Preview
            </p>
            <div className="relative h-36 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
              <img
                src={content.heroBannerImageUrl || "/media/hero-apartment.jpg"}
                alt="Contact Hero Preview"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 p-3 flex flex-col justify-end text-white bg-gradient-to-t from-slate-950/90 to-transparent">
                <p className="font-extrabold text-xs line-clamp-2">
                  {content.heroTitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. AGENCY STORY & SUPPORT INTRO */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">
          2. Agency Story &amp; Support Intro
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Agency Story Headline
              </label>
              <input
                type="text"
                value={content.storyHeading}
                onChange={(e) =>
                  updateContent({ storyHeading: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Agency Story Description (Multi-paragraph supported)
              </label>
              <textarea
                rows={4}
                value={content.storyBody}
                onChange={(e) => updateContent({ storyBody: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Support Desk Intro Headline
              </label>
              <input
                type="text"
                value={content.supportIntroHeading}
                onChange={(e) =>
                  updateContent({ supportIntroHeading: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Support Desk Intro Description
              </label>
              <textarea
                rows={4}
                value={content.supportIntroBody}
                onChange={(e) =>
                  updateContent({ supportIntroBody: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. ALL CONTACT, HELP DESK, SOCIALS & PORTFOLIO STATS */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <Headset className="w-4 h-4 text-[#A97624]" />
          <h3 className="text-sm font-bold text-slate-900">
            3. Contact, Help Desk &amp; Social Media Links (Auto-Syncs Site-Wide)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Company / Brand Name *
            </label>
            <input
              type="text"
              required
              value={settings.companyName}
              onChange={(e) =>
                setSettings({ ...settings, companyName: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">
              Brand Tagline *
            </label>
            <input
              type="text"
              required
              value={settings.tagline}
              onChange={(e) =>
                setSettings({ ...settings, tagline: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Phone Number *
            </label>
            <input
              type="text"
              required
              value={settings.phone}
              onChange={(e) =>
                setSettings({ ...settings, phone: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              WhatsApp Number (Digits + Country Code for wa.me/) *
            </label>
            <input
              type="text"
              required
              value={settings.whatsapp}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  whatsapp: e.target.value.replace(/\D/g, ""),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Sales Hotline *
            </label>
            <input
              type="text"
              required
              value={settings.salesHotline}
              onChange={(e) =>
                setSettings({ ...settings, salesHotline: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Support Email *
            </label>
            <input
              type="email"
              required
              value={settings.supportEmail}
              onChange={(e) =>
                setSettings({ ...settings, supportEmail: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Working Hours *
            </label>
            <input
              type="text"
              required
              value={settings.workingHours}
              onChange={(e) =>
                setSettings({ ...settings, workingHours: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block font-semibold text-slate-600 mb-1">
              Office Address *
            </label>
            <input
              type="text"
              required
              value={settings.officeAddress}
              onChange={(e) =>
                setSettings({ ...settings, officeAddress: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Instagram URL
            </label>
            <input
              type="text"
              value={settings.socialLinksJson.instagram}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinksJson: {
                    ...settings.socialLinksJson,
                    instagram: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              LinkedIn URL
            </label>
            <input
              type="text"
              value={settings.socialLinksJson.linkedin}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinksJson: {
                    ...settings.socialLinksJson,
                    linkedin: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              YouTube URL
            </label>
            <input
              type="text"
              value={settings.socialLinksJson.youtube}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  socialLinksJson: {
                    ...settings.socialLinksJson,
                    youtube: e.target.value,
                  },
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Key Stat 1 (Developments)
            </label>
            <input
              type="text"
              value={settings.statProjects}
              onChange={(e) =>
                setSettings({ ...settings, statProjects: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Key Stat 2 (Units &amp; Plots)
            </label>
            <input
              type="text"
              value={settings.statPlotsSold}
              onChange={(e) =>
                setSettings({ ...settings, statPlotsSold: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Key Stat 3 (Homeowners)
            </label>
            <input
              type="text"
              value={settings.statHappyClients}
              onChange={(e) =>
                setSettings({ ...settings, statHappyClients: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
        </div>
      </div>

      {/* 5. OFFICE LOCATION MAP SETTINGS (LEAFLET / OPENSTREETMAP) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#A97624]" />
          <h3 className="text-sm font-bold text-slate-900">
            4. Office Location Map Settings (Leaflet / OpenStreetMap)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Latitude (-90 to 90)
            </label>
            <input
              type="number"
              step="any"
              value={content.mapLatitude}
              onChange={(e) =>
                updateContent({ mapLatitude: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Longitude (-180 to 180)
            </label>
            <input
              type="number"
              step="any"
              value={content.mapLongitude}
              onChange={(e) =>
                updateContent({ mapLongitude: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-600 mb-1">
              Map Pin Label / Studio Heading
            </label>
            <input
              type="text"
              value={content.mapPinLabel}
              onChange={(e) => updateContent({ mapPinLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block font-semibold text-slate-600 mb-1">
              Optional Custom Map Embed URL (Leave blank to use interactive
              Leaflet + OpenStreetMap coordinates above)
            </label>
            <input
              type="text"
              placeholder="https://www.openstreetmap.org/export/embed.html?..."
              value={content.mapEmbedUrl}
              onChange={(e) => updateContent({ mapEmbedUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
        </div>
      </div>

      {/* 6. INQUIRY FORM LABELS & INTEREST DROPDOWN OPTIONS */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">
          5. Inquiry Form Labels &amp; Dropdown Interest Options
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Form Heading
            </label>
            <input
              type="text"
              value={content.formHeading}
              onChange={(e) => updateContent({ formHeading: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Form Subtext
            </label>
            <input
              type="text"
              value={content.formSubheading}
              onChange={(e) =>
                updateContent({ formSubheading: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Submit CTA Button Label
            </label>
            <input
              type="text"
              value={content.formCtaLabel}
              onChange={(e) => updateContent({ formCtaLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700">
              Dropdown Interest Options ({content.interestOptions.length})
            </span>
            <button
              type="button"
              onClick={addInterestOption}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0F172A] text-white font-bold"
            >
              <Plus className="w-3.5 h-3.5 text-[#E5B35C]" />
              Add Option
            </button>
          </div>

          <div className="space-y-2">
            {content.interestOptions.map((opt, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Value key (e.g. apartment)"
                  value={opt.value}
                  onChange={(e) =>
                    updateInterestOption(idx, { value: e.target.value })
                  }
                  className="sm:w-44 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                />
                <input
                  type="text"
                  placeholder="Display label shown to customer"
                  value={opt.label}
                  onChange={(e) =>
                    updateInterestOption(idx, { label: e.target.value })
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
                {content.interestOptions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeInterestOption(idx)}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 self-start"
                    title="Delete option"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 7. FAQ / HELP TOPICS EDITOR (ADD, EDIT, REORDER, DELETE) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#A97624]" />
            <h3 className="text-sm font-bold text-slate-900">
              6. FAQ / Help Topics Editor ({content.faqs.length} Items)
            </h3>
          </div>
          <button
            type="button"
            onClick={addFaqItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F172A] text-white font-bold"
          >
            <Plus className="w-3.5 h-3.5 text-[#E5B35C]" />
            Add FAQ Item
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              FAQ Section Heading
            </label>
            <input
              type="text"
              value={content.faqHeading}
              onChange={(e) => updateContent({ faqHeading: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              FAQ Section Subheading
            </label>
            <input
              type="text"
              value={content.faqSubheading}
              onChange={(e) => updateContent({ faqSubheading: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
            />
          </div>
        </div>

        <div className="space-y-3">
          {content.faqs.map((faq, idx) => (
            <div
              key={faq.id}
              className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  Q&amp;A #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveFaqItem(idx, -1)}
                    title="Move Up"
                    className="p-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 hover:bg-slate-100"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === content.faqs.length - 1}
                    onClick={() => moveFaqItem(idx, 1)}
                    title="Move Down"
                    className="p-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 hover:bg-slate-100"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFaqItem(faq.id)}
                    title="Delete FAQ"
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder="Question"
                value={faq.question}
                onChange={(e) =>
                  updateFaqItem(faq.id, { question: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-900"
              />
              <textarea
                rows={2}
                placeholder="Answer"
                value={faq.answer}
                onChange={(e) =>
                  updateFaqItem(faq.id, { answer: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700"
              />
            </div>
          ))}

          {content.faqs.length === 0 && (
            <p className="text-center py-6 text-slate-400">
              No FAQ items added. Click &ldquo;Add FAQ Item&rdquo; above to add
              help desk topics.
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C8923A] hover:bg-[#d8a148] text-slate-950 font-extrabold shadow-md transition"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving to PostgreSQL..." : "Save Contact & Help Desk Page"}
        </button>
      </div>
    </form>
  );
}
