import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getPropertyBySlug } from "@/lib/data-service";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";
import { CustomPropertyPageClient } from "@/components/pages/CustomPropertyPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug, { includeDrafts: true });
  if (!property) {
    return { title: "Property Not Found" };
  }
  return {
    title: `${property.title} · ${property.location}, ${property.city}`,
    description: property.tagline || property.description.slice(0, 155),
  };
}

export default async function CustomPropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ plot?: string; floor?: string; room?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cookieStore = await cookies();
  const session = verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  const isAdmin = session?.role === "admin";

  const property = await getPropertyBySlug(slug, { includeDrafts: isAdmin });
  if (!property) notFound();

  return (
    <CustomPropertyPageClient
      property={property}
      initialPlotParam={sp.plot}
      initialFloorParam={sp.floor}
      initialRoomParam={sp.room}
    />
  );
}
