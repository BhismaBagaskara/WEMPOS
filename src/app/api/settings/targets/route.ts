import { NextRequest, NextResponse } from "next/server";
import { requireSupervisor } from "@/lib/auth";
import { getStoreSection, updateStoreSections } from "@/lib/db";
import type { SalesTarget } from "@/lib/types";

export async function PUT(req: NextRequest) {
  try {
    await requireSupervisor();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Akses ditolak." }, { status: code });
  }

  try {
    const body = await req.json();
    const currentTargets = await getStoreSection("targets");
    const nextTargets: Record<string, SalesTarget> = { ...currentTargets };

    if (body?.kodeSales && body?.patch) {
      const ks = String(body.kodeSales);
      const prev = nextTargets[ks] ?? {
        omset: 0,
        div5: 0,
        div6: 0,
        div8: 0,
        div16: 0,
        oa: 0,
        ec: 0,
        ipt: 6,
      };
      nextTargets[ks] = {
        ...prev,
        omset:
          body.patch.omset !== undefined
            ? Number(body.patch.omset) || 0
            : prev.omset,
        div5:
          body.patch.div5 !== undefined
            ? Number(body.patch.div5) || 0
            : prev.div5,
        div6:
          body.patch.div6 !== undefined
            ? Number(body.patch.div6) || 0
            : prev.div6,
        div8:
          body.patch.div8 !== undefined
            ? Number(body.patch.div8) || 0
            : prev.div8,
        div16:
          body.patch.div16 !== undefined
            ? Number(body.patch.div16) || 0
            : prev.div16,
        oa:
          body.patch.oa !== undefined ? Number(body.patch.oa) || 0 : prev.oa,
        ec:
          body.patch.ec !== undefined ? Number(body.patch.ec) || 0 : prev.ec,
        ipt:
          body.patch.ipt !== undefined
            ? Number(body.patch.ipt) || 0
            : prev.ipt,
      };
    } else if (body?.targets && typeof body.targets === "object") {
      for (const [ks, t] of Object.entries(body.targets)) {
        const val = t as Partial<SalesTarget>;
        const prev = nextTargets[ks] ?? {
          omset: 0,
          div5: 0,
          div6: 0,
          div8: 0,
          div16: 0,
          oa: 0,
          ec: 0,
          ipt: 6,
        };
        nextTargets[ks] = {
          omset: val.omset !== undefined ? Number(val.omset) || 0 : prev.omset,
          div5: val.div5 !== undefined ? Number(val.div5) || 0 : prev.div5,
          div6: val.div6 !== undefined ? Number(val.div6) || 0 : prev.div6,
          div8: val.div8 !== undefined ? Number(val.div8) || 0 : prev.div8,
          div16: val.div16 !== undefined ? Number(val.div16) || 0 : prev.div16,
          oa: val.oa !== undefined ? Number(val.oa) || 0 : prev.oa,
          ec: val.ec !== undefined ? Number(val.ec) || 0 : prev.ec,
          ipt: val.ipt !== undefined ? Number(val.ipt) || 0 : prev.ipt,
        };
      }
    } else {
      return NextResponse.json(
        { error: "Payload target tidak valid." },
        { status: 400 }
      );
    }

    await updateStoreSections({ targets: nextTargets });
    return NextResponse.json({ ok: true, targets: nextTargets });
  } catch (err) {
    console.error("Update targets error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan target." },
      { status: 500 }
    );
  }
}
