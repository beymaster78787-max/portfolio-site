import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";
import { listProperties, getSiteSettings } from "@/lib/data-service";
import { HotspotWorkspaceClient } from "@/components/admin/HotspotWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function AdminWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (!session || session.role !== "admin") {
    redirect("/admin/login");
  }

  const sp = await searchParams;
  const [properties, settings] = await Promise.all([
    listProperties({ includeDrafts: true }),
    getSiteSettings(),
  ]);

  return (
    <HotspotWorkspaceClient
      initialProperties={properties}
      companyName={settings.companyName}
      initialPropertyId={sp.propertyId}
    />
  );
}
