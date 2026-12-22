import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getStore, isPostgresMode } from "@/lib/db";
import {
  computeCategoryRows,
  computeEcRows,
  computeIncentiveRows,
  computeIptRows,
  computeOaDetailForSalesman,
  computeOaRows,
  computeOmsetRows,
  computeReturRows,
  computeVirRows,
} from "@/lib/calculations";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const store = await getStore();
    const omsetRows = computeOmsetRows(store);
    const categoryRows = computeCategoryRows(store);
    const oaRows = computeOaRows(store);
    const ecRows = computeEcRows(store);
    const iptRows = computeIptRows(store);
    const virRows = computeVirRows(store);
    const returSummaryRows = computeReturRows(store);
    const incentiveRows = computeIncentiveRows(store);

    const url = new URL(req.url);
    const requestedSales = url.searchParams.get("kodeSales") || undefined;

    if (user.role === "SALESMAN") {
      const ks = user.employeeId;
      const myOmset = omsetRows.find((r) => r.kodeSales === ks) ?? null;
      const myCat = categoryRows.find((r) => r.kodeSales === ks) ?? null;
      const myOa = oaRows.find((r) => r.kodeSales === ks) ?? null;
      const myEc = ecRows.find((r) => r.kodeSales === ks) ?? null;
      const myIpt = iptRows.find((r) => r.kodeSales === ks) ?? null;
      const myVir = virRows.find((r) => r.kodeSales === ks) ?? null;
      const myReturSum = returSummaryRows.find((r) => r.kodeSales === ks) ?? null;
      const myInc = incentiveRows.find((r) => r.kodeSales === ks) ?? null;
      const myOaDetail = computeOaDetailForSalesman(store, ks);
      const myReturDetail = store.returRows.filter((r) => r.kodeSales === ks);

      // Anonymized leaderboard summary so Salesman sees own rank among TO/TOG team without exposing other outlets/retur/incentives
      const leaderboard = omsetRows
        .map((r) => {
          const oa = oaRows.find((x) => x.kodeSales === r.kodeSales);
          const ec = ecRows.find((x) => x.kodeSales === r.kodeSales);
          const vir = virRows.find((x) => x.kodeSales === r.kodeSales);
          return {
            kodeSales: r.kodeSales,
            salesman: r.salesman,
            tim: r.tim,
            omsetPct: Math.round(r.pct * 10) / 10,
            oaPct: Math.round((oa?.pct ?? 0) * 10) / 10,
            ecPct: Math.round((ec?.pct ?? 0) * 10) / 10,
            virPct: Math.round((vir?.actualVir ?? 0) * 10) / 10,
            rank: r.rank,
            isMe: r.kodeSales === ks,
          };
        })
        .sort((a, b) => a.rank - b.rank);

      return NextResponse.json({
        role: "SALESMAN",
        user,
        storageMode: isPostgresMode() ? "postgres" : "local",
        meta: store.meta,
        promoColumns: store.promoColumns,
        programBerjalan: store.programBerjalan,
        monitoringPrograms: store.monitoringPrograms,
        incentiveRules: store.incentiveRules,
        salesmanCount: store.salesmen.length,
        my: {
          omset: myOmset,
          category: myCat,
          oa: myOa,
          ec: myEc,
          ipt: myIpt,
          vir: myVir,
          returSummary: myReturSum,
          incentive: myInc,
          oaDetail: myOaDetail,
          returDetail: myReturDetail,
          virReasons: store.salesVirSummary[ks]?.reasons ?? {},
        },
        leaderboard,
      });
    }

    // SUPERVISOR gets full team monitoring + optional OA detail / retur detail
    const selectedKode =
      requestedSales && store.salesmen.some((s) => s.kodeSales === requestedSales)
        ? requestedSales
        : store.salesmen[0]?.kodeSales;

    const oaDetail = selectedKode
      ? computeOaDetailForSalesman(store, selectedKode)
      : [];

    const returDetail = requestedSales
      ? store.returRows.filter((r) => r.kodeSales === requestedSales)
      : store.returRows;

    return NextResponse.json({
      role: "SUPERVISOR",
      user,
      storageMode: isPostgresMode() ? "postgres" : "local",
      meta: store.meta,
      salesmen: store.salesmen,
      products: store.products,
      targets: store.targets,
      promoColumns: store.promoColumns,
      programBerjalan: store.programBerjalan,
      monitoringPrograms: store.monitoringPrograms,
      incentiveRules: store.incentiveRules,
      uploadHistory: store.uploadHistory,
      allowedOutletCodes: Array.from(new Set(store.dmpRows.map((d) => d.kodeOutlet))),
      paretoOutlets: store.paretoOutlets ?? [],
      tables: {
        omset: omsetRows,
        category: categoryRows,
        oa: oaRows,
        ec: ecRows,
        ipt: iptRows,
        vir: virRows,
        retur: returSummaryRows,
        incentive: incentiveRows,
      },
      selectedSales: selectedKode,
      oaDetail,
      returDetail,
    });
  } catch (err) {
    console.error("Dashboard GET error:", err);
    return NextResponse.json(
      { error: "Gagal memuat data dashboard." },
      { status: 500 }
    );
  }
}
