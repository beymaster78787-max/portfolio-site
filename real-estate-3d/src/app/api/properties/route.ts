import { NextRequest, NextResponse } from "next/server";
import { listProperties, createProperty } from "@/lib/data-service";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { propertyCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const wantDrafts = searchParams.get("includeDrafts") === "1";
  const isAdmin = Boolean(requireAdminSession(req));

  const all = await listProperties({ includeDrafts: wantDrafts && isAdmin });
  const type = searchParams.get("type");
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.toLowerCase().trim();

  const filtered = all.filter((p) => {
    if (type && type !== "all" && p.type !== type) return false;
    if (status && status !== "all" && p.status !== status) return false;
    if (q) {
      const hay = `${p.title} ${p.location} ${p.city} ${p.tagline}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ properties: filtered });
}

export async function POST(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = propertyCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await createProperty({
      ...d,
      title: sanitizeText(d.title),
      tagline: sanitizeText(d.tagline),
      description: sanitizeText(d.description),
      location: sanitizeText(d.location),
      city: sanitizeText(d.city),
      dimensions: sanitizeText(d.dimensions),
    });

    return NextResponse.json({ property: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create property" },
      { status: 500 }
    );
  }
}
