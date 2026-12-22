import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession, sanitizeText } from "@/lib/security";
import { landPlotCreateSchema } from "@/lib/validation";
import { createLandPlot } from "@/lib/data-service";

export async function POST(req: NextRequest) {
  const session = requireAdminSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = landPlotCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid plot payload" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const plot = await createLandPlot({
      ...d,
      plotNumber: sanitizeText(d.plotNumber),
      label: sanitizeText(d.label),
      dimensions: sanitizeText(d.dimensions),
      description: sanitizeText(d.description),
    });
    return NextResponse.json({ plot }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create plot" },
      { status: 500 }
    );
  }
}
