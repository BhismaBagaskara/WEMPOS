import { NextRequest, NextResponse } from "next/server";
import { requireSupervisor } from "@/lib/auth";
import { updateStoreSections } from "@/lib/db";
import type { IncentiveRules, IncentiveTier } from "@/lib/types";

function cleanTiers(arr: unknown): IncentiveTier[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x) => ({
      minPct: Number((x as IncentiveTier)?.minPct) || 0,
      amount: Number((x as IncentiveTier)?.amount) || 0,
    }))
    .sort((a, b) => b.minPct - a.minPct);
}

export async function PUT(req: NextRequest) {
  try {
    await requireSupervisor();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }

  try {
    const body = (await req.json()) as Partial<IncentiveRules>;
    const rules: IncentiveRules = {
      salesM245TR: cleanTiers(body.salesM245TR),
      salesM245TG: cleanTiers(body.salesM245TG),
      divTR: cleanTiers(body.divTR),
      divTG: cleanTiers(body.divTG),
      ecTR: cleanTiers(body.ecTR),
      ecTG: cleanTiers(body.ecTG),
      virMinPct: Number(body.virMinPct) || 0,
      virAmount: Number(body.virAmount) || 0,
    };
    await updateStoreSections({ incentiveRules: rules });
    return NextResponse.json({ ok: true, incentiveRules: rules });
  } catch (err) {
    console.error("Update incentives error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan ketentuan insentif." },
      { status: 500 }
    );
  }
}
