import { NextRequest, NextResponse } from "next/server";
import { requireSession, requireSupervisor } from "@/lib/auth";
import { getStoreSection, updateStoreSections } from "@/lib/db";
import type { MonitoringProgramItem, MonitoringStatus } from "@/lib/types";

const VALID_STATUSES: MonitoringStatus[] = ["PLANNED", "ON_GOING", "CLOSING"];

export async function GET() {
  try {
    await requireSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const monitoringPrograms = await getStoreSection("monitoringPrograms");
  return NextResponse.json({ monitoringPrograms });
}

export async function PUT(req: NextRequest) {
  try {
    await requireSupervisor();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }

  try {
    const body = await req.json();
    if (!Array.isArray(body?.monitoringPrograms)) {
      return NextResponse.json(
        { error: "Format monitoringPrograms tidak valid." },
        { status: 400 }
      );
    }

    const items: MonitoringProgramItem[] = body.monitoringPrograms.map(
      (item: Partial<MonitoringProgramItem>, idx: number) => ({
        id: String(item.id || `mon-${Date.now()}-${idx}`),
        title: String(item.title || "Program").trim(),
        subtitle: String(item.subtitle || "").trim(),
        channel: String(item.channel || "All TO/TOG").trim(),
        targetValue: Number(item.targetValue) || 0,
        actualValue: Number(item.actualValue) || 0,
        unit: String(item.unit || "Outlet").trim(),
        status: VALID_STATUSES.includes(item.status as MonitoringStatus)
          ? (item.status as MonitoringStatus)
          : "ON_GOING",
        priority: Number(item.priority) || idx + 1,
        pcode: item.pcode ? String(item.pcode).trim() : undefined,
        dueDate: item.dueDate ? String(item.dueDate).trim() : undefined,
      })
    );

    await updateStoreSections({ monitoringPrograms: items });
    return NextResponse.json({ ok: true, monitoringPrograms: items });
  } catch (err) {
    console.error("Update monitoringPrograms error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan monitoring program." },
      { status: 500 }
    );
  }
}
