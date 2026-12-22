import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getPropertyBySlug } from "@/lib/data-service";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/security";
import { LandScrollPlotTour } from "@/components/tours/LandScrollPlotTour";
import { ApartmentFloorToRoomScrollTour } from "@/components/tours/ApartmentFloorToRoomScrollTour";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug, { includeDrafts: true });
  if (!property) return { title: "Interactive Tour Not Found" };
  return {
    title: `Interactive Tour · ${property.title}`,
    description: property.tagline,
  };
}

export default async function InteractivePropertyTourPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const session = verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );
  const isAdmin = session?.role === "admin";

  const property = await getPropertyBySlug(slug, { includeDrafts: isAdmin });
  if (!property) notFound();

  if (!property.interactiveTourEnabled) {
    redirect(`/properties/${property.slug}`);
  }

  if (property.type === "land") {
    return (
      <LandScrollPlotTour
        propertySlug={property.slug}
        propertyTitle={property.title}
        scrollVideoUrl={
          property.landScrollVideoUrl || property.interactiveTourUrl
        }
        overheadImageUrl={
          property.landOverheadImageUrl || property.baseMapUrl
        }
        plots={property.landPlots}
      />
    );
  }

  return (
    <ApartmentFloorToRoomScrollTour
      propertySlug={property.slug}
      propertyTitle={property.title}
      cutawayImageUrl={
        property.apartmentCutawayImageUrl ||
        property.exteriorImageUrl ||
        "/media/apartment-cutaway.jpg"
      }
      fallbackVideoUrl={property.interactiveTourUrl}
      floors={property.floors}
    />
  );
}
