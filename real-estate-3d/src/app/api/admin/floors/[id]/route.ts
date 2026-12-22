import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { floorPatchSchema } from "@/lib/validation";
import {
  updateApartmentFloor,
  deleteApartmentFloor,
} from "@/lib/data-service";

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
    const parsed = floorPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid floor update" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    await updateApartmentFloor(id, {
      ...d,
      ...(d.label ? { label: sanitizeText(d.label) } : {}),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to update floor" },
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
  await deleteApartmentFloor(id);
  return NextResponse.json({ ok: true });
}
