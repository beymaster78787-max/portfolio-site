import React from "react";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Headset,
  MessageCircle,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import { getSiteSettings } from "@/lib/data-service";
import { InquiryForm } from "@/components/ui/InquiryForm";
import { LeafletMap } from "@/components/ui/LeafletMap";

export const dynamic = "force-dynamic";

export default async function AboutAndContactPage() {
  const settings = await getSiteSettings();
  const content = settings.contactPageContent;

  const waUrl = `https://wa.me/${settings.whatsapp.replace(
    /\D/g,
    ""
  )}?text=${encodeURIComponent(
    `Hello ${settings.companyName}, I would like to connect with your advisory & help desk.`
  )}`;

  const socialEntries = [
    { label: "Instagram", href: settings.socialLinksJson.instagram },
    { label: "LinkedIn", href: settings.socialLinksJson.linkedin },
    { label: "YouTube", href: settings.socialLinksJson.youtube },
  ].filter((s) => Boolean(s.href && s.href.trim()));

  return (
    <div className="min-h-screen arch-grid-bg pb-24">
      {/* 1. DYNAMIC HERO & PAGE HEADER (ADMIN-EDITABLE TITLE, SUBTITLE & BANNER IMAGE) */}
      <section className="relative bg-[#0B1220] text-white border-b border-slate-800 py-16 sm:py-22 overflow-hidden">
        {content.heroBannerImageUrl && (
          <div className="absolute inset-0 z-0 opacity-30">
            <img
              src={content.heroBannerImageUrl}
              alt={content.heroTitle}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220] via-[#0B1220]/85 to-[#0B1220]/55" />
          </div>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#E5B35C]">
              {settings.companyName} · Contact &amp; Concierge Help Desk
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {content.heroTitle}
            </h1>
            {content.heroSubtitle && (
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                {content.heroSubtitle}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            {[
              { v: settings.statProjects, l: "Developments" },
              { v: settings.statPlotsSold, l: "Units & Plots" },
              { v: settings.statHappyClients, l: "Homeowners" },
            ].map((s, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 p-5 text-center"
              >
                <p className="text-2xl font-extrabold text-[#E5B35C]">{s.v}</p>
                <p className="text-[11px] text-slate-300 mt-1">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-12">
        {/* 2. AGENCY STORY & SUPPORT INTRO (TOGGLEABLE & EDITABLE FROM ADMIN) */}
        {content.showAgencyStory && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A97624]">
                <ShieldCheck className="w-4 h-4" />
                <span>Agency Story &amp; Governance</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {content.storyHeading}
              </h2>
              <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {content.storyBody}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#0F172A] text-white border border-slate-800 p-6 sm:p-8 shadow-lg flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#C8923A]/20 border border-[#C8923A]/40 flex items-center justify-center text-[#E5B35C]">
                  <Headset className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold">
                  {content.supportIntroHeading}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {content.supportIntroBody}
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
                {socialEntries.map((soc) => (
                  <a
                    key={soc.label}
                    href={soc.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition"
                  >
                    <span>{soc.label}</span>
                    <ExternalLink className="w-3 h-3 text-[#E5B35C]" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. LIVE OFFICE & HELP DESK INFO + OPENSTREETMAP + DYNAMIC INQUIRY FORM */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-xs space-y-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#A97624]">
                  Live Office &amp; Help Desk Directory
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                  {content.mapPinLabel || `Visit ${settings.companyName}`}
                </h2>
              </div>

              {/* Toggleable Office Location Map (Custom Embed URL or API-Key-Free Leaflet + OpenStreetMap) */}
              {content.showMap &&
                (content.mapEmbedUrl && content.mapEmbedUrl.trim() ? (
                  <iframe
                    src={content.mapEmbedUrl.trim()}
                    title={content.mapPinLabel || settings.companyName}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-72 rounded-2xl border border-slate-200"
                  />
                ) : (
                  <LeafletMap
                    lat={content.mapLatitude}
                    lng={content.mapLongitude}
                    title={content.mapPinLabel || settings.companyName}
                    address={settings.officeAddress}
                  />
                ))}

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <Phone className="w-4 h-4 text-[#C8923A] mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">
                      Direct Phone · Sales Hotline
                    </p>
                    <a
                      href={`tel:${settings.phone}`}
                      className="font-bold text-slate-900 hover:text-[#A97624]"
                    >
                      {settings.phone}
                    </a>{" "}
                    <span className="text-xs text-slate-500">
                      ({settings.salesHotline})
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <Mail className="w-4 h-4 text-[#C8923A] mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Support Email</p>
                    <a
                      href={`mailto:${settings.supportEmail}`}
                      className="font-bold text-slate-900 hover:text-[#A97624]"
                    >
                      {settings.supportEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <MapPin className="w-4 h-4 text-[#C8923A] mt-1 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Office Address</p>
                    <p className="font-semibold text-slate-800 text-xs leading-relaxed">
                      {settings.officeAddress}
                    </p>
                  </div>
                </div>

                {content.showWorkingHours && (
                  <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <Clock className="w-4 h-4 text-[#C8923A] mt-1 shrink-0" />
                    <div>
                      <p className="text-xs text-slate-400">Working Hours</p>
                      <p className="font-semibold text-slate-800 text-xs">
                        {settings.workingHours}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {content.showWhatsappButton && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  Instant WhatsApp Help Desk
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <InquiryForm
              showInterestSelect
              defaultInterest={content.interestOptions[0]?.value || "apartment"}
              interestOptions={content.interestOptions}
              heading={content.formHeading}
              subheading={content.formSubheading}
              ctaLabel={content.formCtaLabel}
            />
          </div>
        </div>

        {/* 4. FAQ / HELP TOPICS SECTION (TOGGLEABLE & EDITABLE FROM ADMIN) */}
        {content.showFaq && content.faqs.length > 0 && (
          <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="max-w-2xl space-y-1">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#A97624]">
                Help Desk Knowledge Base
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {content.faqHeading}
              </h2>
              {content.faqSubheading && (
                <p className="text-xs sm:text-sm text-slate-500">
                  {content.faqSubheading}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.faqs.map((faq) => (
                <details
                  key={faq.id}
                  className="group rounded-2xl bg-slate-50 border border-slate-200/90 p-4 open:bg-white open:border-[#C8923A]/60 open:shadow-sm transition"
                >
                  <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-bold text-slate-900">
                    <span>{faq.question}</span>
                    <ChevronDown className="w-4 h-4 text-[#C8923A] shrink-0 group-open:rotate-180 transition-transform" />
                  </summary>
                  <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
