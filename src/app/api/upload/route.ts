import { NextRequest, NextResponse } from "next/server";
import { requireSupervisor } from "@/lib/auth";
import { getStore, updateStoreSections } from "@/lib/db";
import type { OutletTotal, ParetoOutletItem, UploadHistoryItem } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    await requireSupervisor();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }

  try {
    const body = await req.json();
    const type = String(body?.type ?? "");
    const store = await getStore();
    const nowIso = new Date().toISOString();

    if (type === "DMP") {
      const dmpRows = body.dmpRows;
      const salesmen = body.salesmen;
      if (!Array.isArray(dmpRows) || !Array.isArray(salesmen)) {
        return NextResponse.json(
          { error: "Payload DMP tidak lengkap." },
          { status: 400 }
        );
      }

      // Ensure new salesmen get default targets if missing
      const nextTargets = { ...store.targets };
      const cbCounts: Record<string, number> = {};
      for (const r of dmpRows) {
        cbCounts[r.slsno] = (cbCounts[r.slsno] ?? 0) + 1;
      }
      for (const s of salesmen) {
        if (!nextTargets[s.kodeSales]) {
          const cb = cbCounts[s.kodeSales] ?? 0;
          nextTargets[s.kodeSales] = {
            omset: 50000000,
            div5: 10000000,
            div6: 20000000,
            div8: 10000000,
            div16: 10000000,
            oa: Math.ceil(cb * 0.9),
            ec: store.meta.hke * (s.tipe === "TG" ? 12 : 20),
            ipt: s.tipe === "TG" ? 10 : 6,
          };
        }
      }

      const historyItem: UploadHistoryItem = {
        id: `upl-dmp-${Date.now()}`,
        type: "DMP",
        fileName: String(body.fileName || "DMP.txt"),
        uploadedAt: nowIso,
        rowsProcessed: Number(body.rowsProcessed) || dmpRows.length,
        status: "Success",
        note: `Dari ${(Number(body.totalLines) || dmpRows.length).toLocaleString("en-US")} baris (TO/TOG)`,
      };

      await updateStoreSections({
        dmpRows,
        salesmen,
        targets: nextTargets,
        uploadHistory: [historyItem, ...store.uploadHistory].slice(0, 30),
      });
      return NextResponse.json({ ok: true, historyItem });
    }

    if (type === "LBP_META") {
      // Phase 1 of LBP replacement: summary, returRows, products, meta (keeps payload well under Vercel 4.5MB limit)
      const nextMeta = {
        ...store.meta,
        weeks: Array.isArray(body.weeks) ? body.weeks : store.meta.weeks,
        periode: body.periode ? String(body.periode) : store.meta.periode,
        tahun: body.tahun ? String(body.tahun) : store.meta.tahun,
        lastUpdateDate: body.lastUpdateDate
          ? String(body.lastUpdateDate)
          : store.meta.lastUpdateDate,
      };
      const nextOutletTotals: Record<string, OutletTotal> =
        body.outletTotals && typeof body.outletTotals === "object"
          ? body.outletTotals
          : {};

      await updateStoreSections({
        meta: nextMeta,
        salesLbpSummary: body.salesLbpSummary ?? {},
        returRows: Array.isArray(body.returRows) ? body.returRows : [],
        paretoOutlets: Array.isArray(body.paretoOutlets)
          ? (body.paretoOutlets as ParetoOutletItem[])
          : [],
        products: Array.isArray(body.products) ? body.products : store.products,
        outletTotals: nextOutletTotals,
      });

      if (body.isFinal) {
        const historyItem: UploadHistoryItem = {
          id: `upl-lbp-${Date.now()}`,
          type: "LBP",
          fileName: String(body.fileName || "LBP.txt"),
          uploadedAt: nowIso,
          rowsProcessed: Number(body.rowsProcessed) || 0,
          status: "Success",
          note: `Divisi 23 dikecualikan (${Number(body.excludedDiv23) || 0} baris)`,
        };
        await updateStoreSections({
          uploadHistory: [historyItem, ...store.uploadHistory].slice(0, 30),
        });
        return NextResponse.json({ ok: true, historyItem });
      }
      return NextResponse.json({ ok: true });
    }

    if (type === "LBP_OUTLETS_CHUNK") {
      // Phase 2+: merge chunked outletTotals (keeps each request tiny for Vercel)
      const chunk = (body.outletTotals ?? {}) as Record<string, OutletTotal>;
      const merged: Record<string, OutletTotal> = {
        ...store.outletTotals,
        ...chunk,
      };
      const updates: Record<string, unknown> = { outletTotals: merged };
      let historyItem: UploadHistoryItem | undefined;
      if (body.isFinal) {
        historyItem = {
          id: `upl-lbp-${Date.now()}`,
          type: "LBP",
          fileName: String(body.fileName || "LBP.txt"),
          uploadedAt: nowIso,
          rowsProcessed: Number(body.rowsProcessed) || 0,
          status: "Success",
          note: `Divisi 23 dikecualikan (${Number(body.excludedDiv23) || 0} baris)`,
        };
        updates.uploadHistory = [historyItem, ...store.uploadHistory].slice(0, 30);
      }
      await updateStoreSections(updates);
      return NextResponse.json({ ok: true, historyItem });
    }

    if (type === "LBP_PARETO_CHUNK") {
      const chunk = Array.isArray(body.paretoOutlets)
        ? (body.paretoOutlets as ParetoOutletItem[])
        : [];
      const existing = body.replace
        ? []
        : Array.isArray(store.paretoOutlets)
        ? store.paretoOutlets
        : [];
      const merged = [...existing, ...chunk];
      const updates: Record<string, unknown> = { paretoOutlets: merged };
      let historyItem: UploadHistoryItem | undefined;
      if (body.isFinal) {
        historyItem = {
          id: `upl-lbp-${Date.now()}`,
          type: "LBP",
          fileName: String(body.fileName || "LBP.txt"),
          uploadedAt: nowIso,
          rowsProcessed: Number(body.rowsProcessed) || 0,
          status: "Success",
          note: `Divisi 23 dikecualikan (${Number(body.excludedDiv23) || 0} baris)`,
        };
        updates.uploadHistory = [historyItem, ...store.uploadHistory].slice(0, 30);
      }
      await updateStoreSections(updates);
      return NextResponse.json({ ok: true, historyItem });
    }

    if (type === "EDI_FLAG") {
      if (!body.salesVirSummary || typeof body.salesVirSummary !== "object") {
        return NextResponse.json(
          { error: "Payload EDI FLAG tidak valid." },
          { status: 400 }
        );
      }
      const nextMeta = {
        ...store.meta,
        cabang: body.cabang ? String(body.cabang) : store.meta.cabang,
        flagLastDate: body.flagLastDate
          ? String(body.flagLastDate)
          : store.meta.flagLastDate,
      };
      const historyItem: UploadHistoryItem = {
        id: `upl-flag-${Date.now()}`,
        type: "EDI_FLAG",
        fileName: String(body.fileName || "EDI_FLAG.txt"),
        uploadedAt: nowIso,
        rowsProcessed: Number(body.rowsProcessed) || 0,
        status: "Success",
        note: "Flag Final dihitung otomatis (ALOR Reason '3')",
      };
      await updateStoreSections({
        meta: nextMeta,
        salesVirSummary: body.salesVirSummary,
        uploadHistory: [historyItem, ...store.uploadHistory].slice(0, 30),
      });
      return NextResponse.json({ ok: true, historyItem });
    }

    return NextResponse.json(
      { error: "Tipe upload tidak dikenali." },
      { status: 400 }
    );
  } catch (err) {
    console.error("Upload API error:", err);
    return NextResponse.json(
      { error: "Gagal memproses upload data." },
      { status: 500 }
    );
  }
}
