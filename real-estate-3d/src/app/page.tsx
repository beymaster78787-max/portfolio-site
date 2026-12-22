import React from "react";
import { listProperties, getSiteSettings } from "@/lib/data-service";
import { HomeStorefrontClient } from "@/components/pages/HomeStorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [properties, settings] = await Promise.all([
    listProperties(),
    getSiteSettings(),
  ]);

  return <HomeStorefrontClient properties={properties} settings={settings} />;
}
