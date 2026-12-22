import type { Metadata } from "next";
import "./globals.css";
import { getSiteSettings } from "@/lib/data-service";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { FloatingHelpButton } from "@/components/layout/FloatingHelpButton";

export const metadata: Metadata = {
  title: "Aurelia Estates · Luxury Sky Apartments & Plotted Land",
  description:
    "Explore modern RERA-verified luxury apartments and gated land developments with interactive floor-to-room 3D scroll tours and master plot maps.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSiteSettings();

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col font-sans">
        <SiteHeader settings={settings} />
        <main className="flex-1">{children}</main>
        <SiteFooter settings={settings} />
        <FloatingHelpButton settings={settings} />
      </body>
    </html>
  );
}
