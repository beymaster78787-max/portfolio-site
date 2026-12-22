import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { hotspotCreateSchema } from "@/lib/validation";
import { createHotspot } from "@/lib/data-service";

export async function POST(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = hotspotCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hotspot payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const hotspot = await createHotspot({
      ...d,
      label: sanitizeText(d.label),
      floorOrPlotNum: sanitizeText(d.floorOrPlotNum),
      dimensions: sanitizeText(d.dimensions),
      description: sanitizeText(d.description),
    });

    return NextResponse.json({ hotspot }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create hotspot" }, { status: 500 });
  }
}
