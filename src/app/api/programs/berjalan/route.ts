import { NextRequest, NextResponse } from "next/server";
import { requireSession, requireSupervisor } from "@/lib/auth";
import { getStoreSection, updateStoreSections } from "@/lib/db";
import type { ProgramBerjalanRow } from "@/lib/types";

export async function GET() {
  try {
    await requireSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const programBerjalan = await getStoreSection("programBerjalan");
  return NextResponse.json({ programBerjalan });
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
    if (!Array.isArray(body?.programBerjalan)) {
      return NextResponse.json(
        { error: "Format programBerjalan tidak valid." },
        { status: 400 }
      );
    }
    const rows: ProgramBerjalanRow[] = body.programBerjalan.map(
      (r: Partial<ProgramBerjalanRow>, idx: number) => {
        const harga = Number(r.harga) || 0;
        const potongan = Number(r.potongan) || 0;
        return {
          id: String(r.id || `prg-${Date.now()}-${idx}`),
          channel: String(r.channel || "-").trim(),
          product: String(r.product || "-").trim(),
          pengambilan: String(r.pengambilan || "-").trim(),
          harga,
          potongan,
          hargaNet:
            r.hargaNet !== undefined && Number.isFinite(Number(r.hargaNet))
              ? Number(r.hargaNet)
              : Math.max(0, harga - potongan),
          catatan: r.catatan ? String(r.catatan).trim() : undefined,
        };
      }
    );
    await updateStoreSections({ programBerjalan: rows });
    return NextResponse.json({ ok: true, programBerjalan: rows });
  } catch (err) {
    console.error("Update programBerjalan error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan program berjalan." },
      { status: 500 }
    );
  }
}
