import React from 'react';
import { MessageCircle, Mail, MapPin, Clock } from 'lucide-react';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { StoreHeader } from '@/components/store/StoreHeader';
import { StoreFooter } from '@/components/store/StoreFooter';
import { HelpdeskForm } from '@/components/store/HelpdeskForm';
import { buildWhatsAppUrl } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const db = await getDb();
  const { settings } = db;
  const page = settings.pages.contact;
  const activeProducts = db.products.filter((p) => p.active);

  const hasWhatsApp = Boolean(settings.whatsappNumber.trim());
  const waDirect = hasWhatsApp
    ? buildWhatsAppUrl(
        settings.whatsappNumber,
        `Hello ${settings.storeName}, I would like assistance with an order.`
      )
    : '';

  const hasAnyContact = Boolean(
    hasWhatsApp || settings.supportEmail || settings.studioAddress || page.hours
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <StoreHeader settings={settings} products={activeProducts} />

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-16 sm:px-6 lg:px-10">
        {page.eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#8C4A32]">{page.eyebrow}</p>
        )}
        <h1 className="mt-3 font-editorial text-4xl font-normal text-[#1F1D1B] sm:text-5xl">
          {page.title || 'Contact'}
        </h1>
        {page.lead && (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#6A635B]">{page.lead}</p>
        )}

        {!hasAnyContact ? (
          <div className="mt-10 border border-[#E5E0D8] bg-[#F2EEE8]/50 p-8 text-xs text-[#6A635B]">
            Contact details will be available soon.
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {hasWhatsApp && (
              <div className="border border-[#E5E0D8] bg-[#F2EEE8]/65 p-6">
                <MessageCircle className="h-5 w-5 text-[#8C4A32] stroke-[1.5]" />
                <h2 className="mt-3 font-editorial text-2xl text-[#1F1D1B]">WhatsApp</h2>
                <a
                  href={waDirect}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-block rounded-[2px] bg-[#8C4A32] px-5 py-3 text-xs uppercase tracking-[0.15em] text-[#FAF8F5] hover:bg-[#723A26]"
                >
                  Message {settings.whatsappDisplay || settings.whatsappNumber}
                </a>
              </div>
            )}

            {settings.supportEmail && (
              <div className="border border-[#E5E0D8] bg-[#FAF8F5] p-6">
                <Mail className="h-5 w-5 text-[#8C4A32] stroke-[1.5]" />
                <h2 className="mt-3 font-editorial text-2xl text-[#1F1D1B]">Email</h2>
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="mt-5 inline-block border border-[#1F1D1B] px-5 py-3 text-xs uppercase tracking-[0.15em] text-[#1F1D1B] hover:bg-[#1F1D1B] hover:text-[#FAF8F5]"
                >
                  {settings.supportEmail}
                </a>
              </div>
            )}

            {settings.studioAddress && (
              <div className="border border-[#E5E0D8] p-6">
                <MapPin className="h-5 w-5 text-[#8C4A32] stroke-[1.5]" />
                <h3 className="mt-3 font-editorial text-xl text-[#1F1D1B]">Studio Address</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6A635B]">
                  {settings.studioAddress}
                </p>
              </div>
            )}

            {(page.hours || page.appointmentNote) && (
              <div className="border border-[#E5E0D8] p-6">
                <Clock className="h-5 w-5 text-[#8C4A32] stroke-[1.5]" />
                <h3 className="mt-3 font-editorial text-xl text-[#1F1D1B]">Hours</h3>
                {page.hours && <p className="mt-1.5 text-xs text-[#1F1D1B]">{page.hours}</p>}
                {page.appointmentNote && (
                  <p className="mt-2 text-xs leading-relaxed text-[#6A635B]">
                    {page.appointmentNote}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-12">
          <HelpdeskForm />
        </div>
      </main>

      <StoreFooter settings={settings} />
    </div>
  );
}
