import { NextRequest, NextResponse } from "next/server";
import {
  getPropertyBySlug,
  updatePropertyFields,
  deleteProperty,
} from "@/lib/data-service";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { propertyPatchSchema } from "@/lib/validation";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const isAdmin = Boolean(requireAdminSession(req));
  const property = await getPropertyBySlug(id, { includeDrafts: isAdmin });
  if (!property) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }
  return NextResponse.json({ property });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = propertyPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    await updatePropertyFields(id, {
      ...d,
      ...(d.title ? { title: sanitizeText(d.title) } : {}),
      ...(d.tagline !== undefined ? { tagline: sanitizeText(d.tagline) } : {}),
      ...(d.location ? { location: sanitizeText(d.location) } : {}),
      ...(d.description ? { description: sanitizeText(d.description) } : {}),
      ...(d.landGalleryImages
        ? {
            landGalleryImages: d.landGalleryImages.map((img) => ({
              id: sanitizeText(img.id),
              url: img.url,
              caption: sanitizeText(img.caption),
            })),
          }
        : {}),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  await deleteProperty(id);
  return NextResponse.json({ ok: true });
}
