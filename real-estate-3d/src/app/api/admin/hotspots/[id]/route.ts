import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { hotspotPatchSchema } from "@/lib/validation";
import { updateHotspot, deleteHotspot } from "@/lib/data-service";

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
    const parsed = hotspotPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hotspot update" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    await updateHotspot(id, {
      ...d,
      ...(d.label ? { label: sanitizeText(d.label) } : {}),
      ...(d.floorOrPlotNum ? { floorOrPlotNum: sanitizeText(d.floorOrPlotNum) } : {}),
      ...(d.dimensions ? { dimensions: sanitizeText(d.dimensions) } : {}),
      ...(d.description !== undefined ? { description: sanitizeText(d.description) } : {}),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update hotspot" }, { status: 500 });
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
  await deleteHotspot(id);
  return NextResponse.json({ ok: true });
}
