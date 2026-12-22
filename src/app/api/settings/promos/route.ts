import { NextRequest, NextResponse } from "next/server";
import { requireSupervisor } from "@/lib/auth";
import { updateStoreSections } from "@/lib/db";
import type { PromoColumnConfig } from "@/lib/types";

export async function PUT(req: NextRequest) {
  try {
    await requireSupervisor();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }

  try {
    const body = await req.json();
    if (!Array.isArray(body?.promoColumns)) {
      return NextResponse.json(
        { error: "Format promoColumns tidak valid." },
        { status: 400 }
      );
    }

    const promoColumns: PromoColumnConfig[] = body.promoColumns
      .map((item: Partial<PromoColumnConfig>, idx: number) => ({
        id:
          String(item.id || `promo_${idx + 1}`)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "_") || `promo_${idx + 1}`,
        label: String(item.label || `Promo ${idx + 1}`).trim(),
        pcodes: Array.isArray(item.pcodes)
          ? item.pcodes.map((p) => String(p).trim()).filter(Boolean)
          : [],
      }))
      .filter((p: PromoColumnConfig) => p.label.length > 0);

    await updateStoreSections({ promoColumns });
    return NextResponse.json({ ok: true, promoColumns });
  } catch (err) {
    console.error("Update promoColumns error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan Pcode promo." },
      { status: 500 }
    );
  }
}
