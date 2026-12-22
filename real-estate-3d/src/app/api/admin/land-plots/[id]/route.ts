import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { landPlotPatchSchema } from "@/lib/validation";
import { updateLandPlot, deleteLandPlot } from "@/lib/data-service";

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
    const parsed = landPlotPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid plot update" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    await updateLandPlot(id, {
      ...d,
      ...(d.plotNumber ? { plotNumber: sanitizeText(d.plotNumber) } : {}),
      ...(d.label ? { label: sanitizeText(d.label) } : {}),
      ...(d.dimensions ? { dimensions: sanitizeText(d.dimensions) } : {}),
      ...(d.description !== undefined
        ? { description: sanitizeText(d.description) }
        : {}),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to update plot" },
      { status: 500 }
    );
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
  await deleteLandPlot(id);
  return NextResponse.json({ ok: true });
}
