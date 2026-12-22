import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";
import {
  listProperties,
  listInquiries,
  getSiteSettings,
} from "@/lib/data-service";
import { hasPostgresConfigured } from "@/db";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (!session || session.role !== "admin") {
    redirect("/admin/login");
  }

  const sp = await searchParams;
  const [properties, inquiries, settings] = await Promise.all([
    listProperties({ includeDrafts: true }),
    listInquiries(),
    getSiteSettings(),
  ]);

  return (
    <AdminDashboardClient
      adminUser={session}
      initialProperties={properties}
      initialInquiries={inquiries}
      initialSettings={settings}
      postgresConfigured={hasPostgresConfigured()}
      initialTab={sp.tab}
    />
  );
}
