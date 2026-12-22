import type {
  IncentiveTier,
  OaDetailRow,
  SalesmanCategoryRow,
  SalesmanEcRow,
  SalesmanIncentiveRow,
  SalesmanIptRow,
  SalesmanOaRow,
  SalesmanOmsetRow,
  SalesmanReturRow,
  SalesmanVirRow,
  WemPosStore,
} from "./types";

export function formatRp(val: number): string {
  if (!Number.isFinite(val)) return "0";
  const rounded = Math.round(val);
  if (rounded < 0) {
    return `(${Math.abs(rounded).toLocaleString("en-US")})`;
  }
  return rounded.toLocaleString("en-US");
}

export function formatNum(val: number, decimals = 0): string {
  if (!Number.isFinite(val)) return "0";
  return val.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPct(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return "0%";
  return `${val.toFixed(decimals)}%`;
}

export function evalTier(pct: number, tiers: IncentiveTier[]): number {
  const sorted = [...tiers].sort((a, b) => b.minPct - a.minPct);
  for (const t of sorted) {
    if (pct >= t.minPct) return t.amount;
  }
  return 0;
}

function assignRank<T extends { rank: number }>(
  rows: T[],
  valueFn: (r: T) => number,
  desc = true
): T[] {
  const sorted = [...rows].sort((a, b) =>
    desc ? valueFn(b) - valueFn(a) : valueFn(a) - valueFn(b)
  );
  sorted.forEach((row, idx) => {
    row.rank = idx + 1;
  });
  return rows;
}

export function computeOmsetRows(store: WemPosStore): SalesmanOmsetRow[] {
  const numWeeks = Math.max(1, store.meta.weeks.length);
  const rows: SalesmanOmsetRow[] = store.salesmen.map((s) => {
    const lbp = store.salesLbpSummary[s.kodeSales];
    const tgt = store.targets[s.kodeSales]?.omset ?? 0;
    const act = lbp?.omset ?? 0;
    const pct = tgt > 0 ? (act / tgt) * 100 : 0;
    const target110 = tgt * 1.1;
    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      target: tgt,
      actual: act,
      pct,
      target110,
      avgPerWeek: act / numWeeks,
      kekuranganClosing: act - target110,
      rank: 0,
    };
  });
  return assignRank(rows, (r) => r.pct, true);
}

export function computeCategoryRows(store: WemPosStore): SalesmanCategoryRow[] {
  const rules = store.incentiveRules;
  const rows: SalesmanCategoryRow[] = store.salesmen.map((s) => {
    const lbp = store.salesLbpSummary[s.kodeSales];
    const t = store.targets[s.kodeSales];
    const tiers = s.tipe === "TG" ? rules.divTG : rules.divTR;

    const mk = (tgt: number, act: number) => {
      const pct = tgt > 0 ? (act / tgt) * 100 : 0;
      return {
        target: tgt,
        actual: act,
        gap: act - tgt,
        pct,
        incentive: evalTier(pct, tiers),
      };
    };

    const div5 = mk(t?.div5 ?? 0, lbp?.div5 ?? 0);
    const div6 = mk(t?.div6 ?? 0, lbp?.div6 ?? 0);
    const div8 = mk(t?.div8 ?? 0, lbp?.div8 ?? 0);
    const div16 = mk(t?.div16 ?? 0, lbp?.div16 ?? 0);
    const avgPct = (div5.pct + div6.pct + div8.pct + div16.pct) / 4;

    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      div5,
      div6,
      div8,
      div16,
      avgPct,
      rank: 0,
    };
  });
  return assignRank(rows, (r) => r.avgPct, true);
}

export function computeOaDetailForSalesman(
  store: WemPosStore,
  kodeSales: string
): OaDetailRow[] {
  const outlets = store.dmpRows.filter((d) => d.slsno === kodeSales);
  const rows: OaDetailRow[] = outlets.map((d, idx) => {
    const ot = store.outletTotals[d.kodeOutlet];
    const oaAll = Math.max(0, ot?.all ?? 0);
    const oa5 = Math.max(0, ot?.d5 ?? 0);
    const oa6 = Math.max(0, ot?.d6 ?? 0);
    const oa8 = Math.max(0, ot?.d8 ?? 0);
    const oa16 = Math.max(0, ot?.d16 ?? 0);

    const promoValues: Record<string, number> = {};
    for (const pc of store.promoColumns) {
      let sum = 0;
      if (ot?.p) {
        for (const code of pc.pcodes) {
          sum += ot.p[code] ?? 0;
        }
      }
      promoValues[pc.id] = Math.max(0, sum);
    }

    const missingLabels: string[] = [];
    if (oa5 <= 0) missingLabels.push("5");
    if (oa6 <= 0) missingLabels.push("6");
    if (oa8 <= 0) missingLabels.push("8");
    if (oa16 <= 0) missingLabels.push("16");

    return {
      no: idx + 1,
      kodeOutlet: d.kodeOutlet,
      namaOutlet: d.namaOutlet,
      top: d.top,
      alamat: d.alamat,
      namaChannel: d.namaChannel,
      rayon: d.rayon,
      statusRegister: d.statusRegister,
      oaAll,
      oa5,
      oa6,
      oa8,
      oa16,
      promoValues,
      isActive: oaAll > 0,
      missingCount: missingLabels.length,
      missingLabels,
    };
  });
  return rows;
}

export function computeOaRows(store: WemPosStore): SalesmanOaRow[] {
  const cbMap: Record<string, number> = {};
  const oaActMap: Record<string, number> = {};

  for (const d of store.dmpRows) {
    cbMap[d.slsno] = (cbMap[d.slsno] ?? 0) + 1;
    const oaAll = Math.max(0, store.outletTotals[d.kodeOutlet]?.all ?? 0);
    if (oaAll > 0) {
      oaActMap[d.slsno] = (oaActMap[d.slsno] ?? 0) + 1;
    }
  }

  const rows: SalesmanOaRow[] = store.salesmen.map((s) => {
    const cbCover = cbMap[s.kodeSales] ?? 0;
    const defaultTgt = Math.ceil(cbCover * 0.9);
    const targetOa = store.targets[s.kodeSales]?.oa ?? defaultTgt;
    const actualOa = oaActMap[s.kodeSales] ?? 0;
    const pct = targetOa > 0 ? (actualOa / targetOa) * 100 : 0;
    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      cbCover,
      targetOa,
      actualOa,
      gap: actualOa - targetOa,
      pct,
      rank: 0,
    };
  });
  return assignRank(rows, (r) => r.pct, true);
}

export function computeEcRows(store: WemPosStore): SalesmanEcRow[] {
  const cbMap: Record<string, number> = {};
  for (const d of store.dmpRows) {
    cbMap[d.slsno] = (cbMap[d.slsno] ?? 0) + 1;
  }

  const rows: SalesmanEcRow[] = store.salesmen.map((s) => {
    const lbp = store.salesLbpSummary[s.kodeSales];
    const defaultEc = store.meta.hke * (s.tipe === "TG" ? 12 : 20);
    const targetEc = store.targets[s.kodeSales]?.ec ?? defaultEc;
    const actualEc = lbp?.ecTotal ?? 0;
    const byWeek: Record<string, number> = {};
    for (const w of store.meta.weeks) {
      byWeek[w] = lbp?.ecByWeek?.[w] ?? 0;
    }
    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      cbCover: cbMap[s.kodeSales] ?? 0,
      targetEc,
      actualEc,
      pct: targetEc > 0 ? (actualEc / targetEc) * 100 : 0,
      byWeek,
      rank: 0,
    };
  });
  return assignRank(rows, (r) => r.pct, true);
}

export function computeIptRows(store: WemPosStore): SalesmanIptRow[] {
  const rows: SalesmanIptRow[] = store.salesmen.map((s) => {
    const lbp = store.salesLbpSummary[s.kodeSales];
    const targetIpt =
      store.targets[s.kodeSales]?.ipt ?? (s.tipe === "TG" ? 10 : 6);
    const prodTotal = lbp?.iptProdTotal ?? 0;
    const invTotal = lbp?.iptInvTotal ?? 0;
    const actualIpt = invTotal > 0 ? prodTotal / invTotal : 0;
    const byWeek: Record<string, number> = {};
    for (const w of store.meta.weeks) {
      const pw = lbp?.iptProdByWeek?.[w] ?? 0;
      const iw = lbp?.iptInvByWeek?.[w] ?? 0;
      byWeek[w] = iw > 0 ? pw / iw : 0;
    }
    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      targetIpt,
      actualIpt,
      pct: targetIpt > 0 ? (actualIpt / targetIpt) * 100 : 0,
      byWeek,
      prodTotal,
      invTotal,
      rank: 0,
    };
  });
  return assignRank(rows, (r) => r.pct, true);
}

export function computeVirRows(store: WemPosStore): SalesmanVirRow[] {
  const rows: SalesmanVirRow[] = store.salesmen.map((s) => {
    const v = store.salesVirSummary[s.kodeSales];
    const totalVisits = v?.totalVisits ?? 0;
    const flagFinalSum = v?.flagFinalSum ?? 0;
    const actualVir = totalVisits > 0 ? (flagFinalSum / totalVisits) * 100 : 0;
    const byWeek: Record<string, { total: number; valid: number; pct: number }> = {};
    for (const w of store.meta.weeks) {
      const bw = v?.byWeek?.[w] ?? { total: 0, valid: 0 };
      byWeek[w] = {
        total: bw.total,
        valid: bw.valid,
        pct: bw.total > 0 ? (bw.valid / bw.total) * 100 : 0,
      };
    }
    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      totalVisits,
      flagFinalSum,
      actualVir,
      byWeek,
      rank: 0,
    };
  });
  return assignRank(rows, (r) => r.actualVir, true);
}

export function computeReturRows(store: WemPosStore): SalesmanReturRow[] {
  const countMap: Record<string, number> = {};
  for (const r of store.returRows) {
    countMap[r.kodeSales] = (countMap[r.kodeSales] ?? 0) + 1;
  }
  const rows: SalesmanReturRow[] = store.salesmen.map((s) => ({
    kodeSales: s.kodeSales,
    salesman: s.namaSales,
    tim: s.salesforce,
    tipe: s.tipe,
    totalRetur: store.salesLbpSummary[s.kodeSales]?.retur ?? 0,
    itemCount: countMap[s.kodeSales] ?? 0,
    rank: 0,
  }));
  // Smaller return (closer to 0, i.e., larger negative number) is Rank 1
  return assignRank(rows, (r) => r.totalRetur, true);
}

export function computeIncentiveRows(store: WemPosStore): SalesmanIncentiveRow[] {
  const rules = store.incentiveRules;
  const omsetRows = computeOmsetRows(store);
  const catRows = computeCategoryRows(store);
  const ecRows = computeEcRows(store);
  const virRows = computeVirRows(store);

  const omMap = Object.fromEntries(omsetRows.map((r) => [r.kodeSales, r]));
  const catMap = Object.fromEntries(catRows.map((r) => [r.kodeSales, r]));
  const ecMap = Object.fromEntries(ecRows.map((r) => [r.kodeSales, r]));
  const virMap = Object.fromEntries(virRows.map((r) => [r.kodeSales, r]));

  const rows: SalesmanIncentiveRow[] = store.salesmen.map((s) => {
    const om = omMap[s.kodeSales];
    const cat = catMap[s.kodeSales];
    const ec = ecMap[s.kodeSales];
    const vir = virMap[s.kodeSales];

    const salesM245 = evalTier(
      om?.pct ?? 0,
      s.tipe === "TG" ? rules.salesM245TG : rules.salesM245TR
    );
    const salesCoffee = cat?.div5.incentive ?? 0;
    const salesCereal = cat?.div6.incentive ?? 0;
    const salesInstantFood = cat?.div8.incentive ?? 0;
    const salesHomeCare = cat?.div16.incentive ?? 0;
    const effectiveCall = evalTier(
      ec?.pct ?? 0,
      s.tipe === "TG" ? rules.ecTG : rules.ecTR
    );
    const virInc = (vir?.actualVir ?? 0) >= rules.virMinPct ? rules.virAmount : 0;

    const total =
      salesM245 +
      salesCoffee +
      salesCereal +
      salesInstantFood +
      salesHomeCare +
      effectiveCall +
      virInc;

    return {
      kodeSales: s.kodeSales,
      salesman: s.namaSales,
      tim: s.salesforce,
      tipe: s.tipe,
      salesM245,
      salesCoffee,
      salesCereal,
      salesInstantFood,
      salesHomeCare,
      effectiveCall,
      vir: virInc,
      total,
      rank: 0,
    };
  });

  return assignRank(rows, (r) => r.total, true);
}

export function getAchievementTone(pct: number): {
  bg: string;
  text: string;
  border: string;
  hex: string;
} {
  if (pct >= 100) {
    return {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-200",
      hex: "#10B981",
    };
  }
  if (pct >= 85) {
    return {
      bg: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      hex: "#F59E0B",
    };
  }
  return {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    hex: "#E52429",
  };
}

export function formatWeekLabel(week: string, index: number): string {
  const num = week.trim();
  return `W${String(index + 1).padStart(2, "0")} (${num})`;
}

export function dateStrToIso(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split("/");
  if (parts.length !== 3) return ddmmyyyy;
  return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
}
