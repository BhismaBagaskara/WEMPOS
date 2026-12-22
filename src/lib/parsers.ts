import type {
  DmpRow,
  OutletTotal,
  ParetoOutletItem,
  ProductMeta,
  ReturRow,
  SalesLbpSummary,
  SalesmanMeta,
  SalesVirSummary,
} from "./types";

function parseNum(v: string | undefined): number {
  if (!v) return 0;
  const t = v.trim();
  if (!t || t === "-") return 0;
  const n = Number(t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function normDiv(d: string | undefined): string {
  const t = (d ?? "").trim().replace(/^0+/, "");
  return t || "0";
}

function isToTog(sf: string | undefined): boolean {
  const t = (sf ?? "").trim();
  return t.startsWith("120") || t.startsWith("121");
}

function dateKey(ddmmyyyy: string): string {
  const p = ddmmyyyy.trim().split("/");
  if (p.length !== 3) return "0000-00-00";
  return `${p[2]}-${p[1].padStart(2, "0")}-${p[0].padStart(2, "0")}`;
}

function splitLines(text: string): { headers: string[]; idx: Record<string, number>; lines: string[] } {
  const clean = text.replace(/^\uFEFF/, "");
  const all = clean.split(/\r?\n/);
  const headerLine = all.shift() ?? "";
  const headers = headerLine.split("|").map((h) => h.trim());
  const idx: Record<string, number> = {};
  headers.forEach((h, i) => {
    if (h && !(h in idx)) idx[h] = i;
  });
  return { headers, idx, lines: all };
}

export interface ParsedDmpResult {
  dmpRows: DmpRow[];
  salesmen: SalesmanMeta[];
  totalLines: number;
  filteredRows: number;
}

export function parseDmpText(text: string): ParsedDmpResult {
  const { idx, lines } = splitLines(text);
  const req = ["KODEOUTLET", "NAMAOUTLET", "SLSNO", "KODESALESFORCE"];
  for (const r of req) {
    if (!(r in idx)) {
      throw new Error(`Format DMP tidak valid: kolom "${r}" tidak ditemukan.`);
    }
  }

  const dmpRows: DmpRow[] = [];
  const slsMap = new Map<string, SalesmanMeta>();
  let totalLines = 0;

  for (const line of lines) {
    if (!line.trim()) continue;
    totalLines++;
    const cols = line.split("|");
    const sfCode = (cols[idx["KODESALESFORCE"]] ?? "").trim();
    if (sfCode !== "120" && sfCode !== "121") continue;

    const sls = (cols[idx["SLSNO"]] ?? "").trim();
    const salesman = (cols[idx["SALESMAN"]] ?? "").trim();
    const sfName = (cols[idx["NAMASALESFORCE"]] ?? "").trim();
    const tim = `${sfCode}-${sfName}`;

    slsMap.set(sls, {
      kodeSales: sls,
      namaSales: salesman,
      salesforce: tim,
      tipe: sfCode === "120" ? "TG" : "TR",
    });

    const dayFlag = (colName: string, letter: string) =>
      (cols[idx[colName]] ?? "").trim() === "Y" ? letter : "-";

    dmpRows.push({
      kodeOutlet: (cols[idx["KODEOUTLET"]] ?? "").trim(),
      namaOutlet: (cols[idx["NAMAOUTLET"]] ?? "").trim(),
      top: Math.round(parseNum(cols[idx["TOP"]])),
      alamat: (cols[idx["ALAMAT"]] ?? "").trim(),
      namaChannel: (cols[idx["NAMACHANNEL"]] ?? "").trim(),
      rayon: (cols[idx["RAYON"]] ?? "").trim(),
      slsno: sls,
      salesman,
      tim,
      statusRegister: (cols[idx["STATUSREGISTER"]] ?? "").trim(),
      hari: [
        dayFlag("SENIN", "S"),
        dayFlag("SELASA", "S"),
        dayFlag("RABU", "R"),
        dayFlag("KAMIS", "K"),
        dayFlag("JUMAT", "J"),
        dayFlag("SABTU", "S"),
        dayFlag("MINGGU", "M"),
      ].join(""),
    });
  }

  return {
    dmpRows,
    salesmen: Array.from(slsMap.values()).sort((a, b) =>
      a.kodeSales.localeCompare(b.kodeSales)
    ),
    totalLines,
    filteredRows: dmpRows.length,
  };
}

export interface ParsedLbpResult {
  outletTotals: Record<string, OutletTotal>;
  salesLbpSummary: Record<string, SalesLbpSummary>;
  returRows: ReturRow[];
  paretoOutlets: ParetoOutletItem[];
  products: ProductMeta[];
  weeks: string[];
  periode: string;
  tahun: string;
  lastUpdateDate: string;
  rowsProcessed: number;
  excludedDiv23: number;
}

export function parseLbpText(
  text: string,
  allowedOutlets?: Set<string>,
  channelLookup?: Record<string, string>
): ParsedLbpResult {
  const { idx, lines } = splitLines(text);
  const req = ["No Outlet", "Faktur", "TRANSTYPE", "Kode Sales", "Harga Bruto", "Divisi"];
  for (const r of req) {
    if (!(r in idx)) {
      throw new Error(`Format LBP tidak valid: kolom "${r}" tidak ditemukan.`);
    }
  }

  const outletAll = new Map<string, number>();
  const outletDiv = new Map<string, { d5: number; d6: number; d8: number; d16: number }>();
  const outletPcode = new Map<string, Record<string, number>>();
  const productMap = new Map<string, ProductMeta>();

  const salesOmset = new Map<string, number>();
  const salesDiv = new Map<string, { d5: number; d6: number; d8: number; d16: number }>();
  const salesRetur = new Map<string, number>();
  const salesEcWeek = new Map<string, Map<string, Set<string>>>();
  const salesIptProdWeek = new Map<string, Map<string, number>>();
  const salesIptInvWeek = new Map<string, Map<string, Set<string>>>();
  const returRows: ReturRow[] = [];

  // Pareto outlet tracking (TO/TOG, excl Divisi 23)
  const paretoMeta = new Map<
    string,
    { noOutlet: string; namaOutlet: string; channel: string; kodeSales: string; salesman: string; tim: string }
  >();
  const paretoTotal = new Map<string, number>();
  const paretoWeek = new Map<string, Record<string, number>>();
  const paretoSbWeek = new Map<string, Record<string, Record<string, number>>>();

  const weeksSet = new Set<string>();
  const periodesSet = new Set<string>();
  let maxKey = "0000-00-00";
  let maxDateStr = "";
  let rowsProcessed = 0;
  let excludedDiv23 = 0;

  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = line.split("|");
    if (cols.length < 30) continue;

    const div = normDiv(cols[idx["Divisi"]]);
    if (div === "23") {
      excludedDiv23++;
      continue;
    }
    rowsProcessed++;

    const noOutlet = (cols[idx["No Outlet"]] ?? "").trim();
    const namaOutlet = (cols[idx["Nama Outlet"]] ?? "").trim();
    const tgl = (cols[idx["Tanggal Faktur"]] ?? "").trim();
    const faktur = (cols[idx["Faktur"]] ?? "").trim();
    const tt = (cols[idx["TRANSTYPE"]] ?? "").trim();
    const sls = (cols[idx["Kode Sales"]] ?? "").trim();
    const pcode = (cols[idx["Pcode"]] ?? "").trim();
    const pname = (cols[idx["Nama Produk"]] ?? "").trim();
    const qty = parseNum(cols[idx["QTYPCS"]]);
    const hb = parseNum(cols[idx["Harga Bruto"]]);
    const wk = (cols[idx["WEEK"]] ?? "").trim();
    const per = (cols[idx["Periode"]] ?? "").trim();
    const sf = (cols[idx["Salesforce"]] ?? "").trim();

    const dk = dateKey(tgl);
    if (dk > maxKey) {
      maxKey = dk;
      maxDateStr = tgl;
    }

    if (pcode) {
      productMap.set(pcode, { pcode, namaProduk: pname, divisi: div });
    }

    // Track per-outlet totals for Excel SUMIF/SUMIFS accuracy (only for TO/TOG DMP outlets if known)
    if (!allowedOutlets || allowedOutlets.has(noOutlet)) {
      outletAll.set(noOutlet, (outletAll.get(noOutlet) ?? 0) + hb);
      let dv = outletDiv.get(noOutlet);
      if (!dv) {
        dv = { d5: 0, d6: 0, d8: 0, d16: 0 };
        outletDiv.set(noOutlet, dv);
      }
      if (div === "5") dv.d5 += hb;
      else if (div === "6") dv.d6 += hb;
      else if (div === "8") dv.d8 += hb;
      else if (div === "16") dv.d16 += hb;

      if (pcode) {
        let pm = outletPcode.get(noOutlet);
        if (!pm) {
          pm = {};
          outletPcode.set(noOutlet, pm);
        }
        pm[pcode] = (pm[pcode] ?? 0) + hb;
      }
    }

    if (isToTog(sf)) {
      if (wk) weeksSet.add(wk);
      if (per) periodesSet.add(per);
      salesOmset.set(sls, (salesOmset.get(sls) ?? 0) + hb);

      // Track Pareto outlet totals & subbrand per week
      const pKey = `${sls}|${noOutlet}`;
      if (!paretoMeta.has(pKey)) {
        const chRaw = (cols[idx["Channel"]] ?? "").trim();
        const chLabel =
          channelLookup?.[noOutlet] ||
          (chRaw.includes("-") ? chRaw.split("-").slice(1).join("-").trim() : chRaw) ||
          "-";
        paretoMeta.set(pKey, {
          noOutlet,
          namaOutlet,
          channel: chLabel,
          kodeSales: sls,
          salesman: (cols[idx["Salesman"]] ?? "").trim(),
          tim: sf,
        });
      }
      paretoTotal.set(pKey, (paretoTotal.get(pKey) ?? 0) + hb);
      if (wk) {
        let pw = paretoWeek.get(pKey);
        if (!pw) {
          pw = {};
          paretoWeek.set(pKey, pw);
        }
        pw[wk] = (pw[wk] ?? 0) + hb;

        const sbLabel =
          (cols[idx["SUBBRANDNAME"]] ?? "").trim() ||
          (cols[idx["SUBBRAND"]] ?? "").trim() ||
          "OTHER";
        let psb = paretoSbWeek.get(pKey);
        if (!psb) {
          psb = {};
          paretoSbWeek.set(pKey, psb);
        }
        if (!psb[sbLabel]) psb[sbLabel] = {};
        psb[sbLabel][wk] = (psb[sbLabel][wk] ?? 0) + hb;
      }

      let sdv = salesDiv.get(sls);
      if (!sdv) {
        sdv = { d5: 0, d6: 0, d8: 0, d16: 0 };
        salesDiv.set(sls, sdv);
      }
      if (div === "5") sdv.d5 += hb;
      else if (div === "6") sdv.d6 += hb;
      else if (div === "8") sdv.d8 += hb;
      else if (div === "16") sdv.d16 += hb;

      if (tt === "R") {
        salesRetur.set(sls, (salesRetur.get(sls) ?? 0) + hb);
        returRows.push({
          kodeSales: sls,
          tanggal: tgl,
          week: wk,
          noOutlet,
          namaOutlet,
          pcode,
          namaProduk: pname,
          qtyPcs: Math.round(qty * 100) / 100,
          hargaBruto: Math.round(hb * 100) / 100,
        });
      } else if (tt === "F") {
        let ew = salesEcWeek.get(sls);
        if (!ew) {
          ew = new Map();
          salesEcWeek.set(sls, ew);
        }
        let invSet = ew.get(wk);
        if (!invSet) {
          invSet = new Set();
          ew.set(wk, invSet);
        }
        invSet.add(faktur);

        let pw = salesIptProdWeek.get(sls);
        if (!pw) {
          pw = new Map();
          salesIptProdWeek.set(sls, pw);
        }
        pw.set(wk, (pw.get(wk) ?? 0) + 1);

        let iw = salesIptInvWeek.get(sls);
        if (!iw) {
          iw = new Map();
          salesIptInvWeek.set(sls, iw);
        }
        let iiSet = iw.get(wk);
        if (!iiSet) {
          iiSet = new Set();
          iw.set(wk, iiSet);
        }
        iiSet.add(faktur);
      }
    }
  }

  const weeks = Array.from(weeksSet).sort((a, b) => Number(a) - Number(b));
  const salesLbpSummary: Record<string, SalesLbpSummary> = {};
  const allSls = new Set([
    ...salesOmset.keys(),
    ...salesRetur.keys(),
    ...salesEcWeek.keys(),
  ]);

  for (const sls of allSls) {
    const dv = salesDiv.get(sls) ?? { d5: 0, d6: 0, d8: 0, d16: 0 };
    const ecByWeek: Record<string, number> = {};
    const iptProdByWeek: Record<string, number> = {};
    const iptInvByWeek: Record<string, number> = {};
    let ecTotal = 0;
    let iptProdTotal = 0;
    let iptInvTotal = 0;

    for (const w of weeks) {
      const ecC = salesEcWeek.get(sls)?.get(w)?.size ?? 0;
      const ipC = salesIptProdWeek.get(sls)?.get(w) ?? 0;
      const iiC = salesIptInvWeek.get(sls)?.get(w)?.size ?? 0;
      ecByWeek[w] = ecC;
      iptProdByWeek[w] = ipC;
      iptInvByWeek[w] = iiC;
      ecTotal += ecC;
      iptProdTotal += ipC;
      iptInvTotal += iiC;
    }

    salesLbpSummary[sls] = {
      omset: Math.round((salesOmset.get(sls) ?? 0) * 100) / 100,
      div5: Math.round(dv.d5 * 100) / 100,
      div6: Math.round(dv.d6 * 100) / 100,
      div8: Math.round(dv.d8 * 100) / 100,
      div16: Math.round(dv.d16 * 100) / 100,
      retur: Math.round((salesRetur.get(sls) ?? 0) * 100) / 100,
      ecByWeek,
      ecTotal,
      iptProdByWeek,
      iptInvByWeek,
      iptProdTotal,
      iptInvTotal,
    };
  }

  const outletTotals: Record<string, OutletTotal> = {};
  for (const [o, allVal] of outletAll.entries()) {
    const dv = outletDiv.get(o) ?? { d5: 0, d6: 0, d8: 0, d16: 0 };
    const pm = outletPcode.get(o) ?? {};
    const cleanP: Record<string, number> = {};
    for (const [pc, val] of Object.entries(pm)) {
      if (val !== 0) cleanP[pc] = Math.round(val * 100) / 100;
    }
    if (
      allVal !== 0 ||
      dv.d5 !== 0 ||
      dv.d6 !== 0 ||
      dv.d8 !== 0 ||
      dv.d16 !== 0 ||
      Object.keys(cleanP).length > 0
    ) {
      outletTotals[o] = {
        all: Math.round(allVal * 100) / 100,
        d5: Math.round(dv.d5 * 100) / 100,
        d6: Math.round(dv.d6 * 100) / 100,
        d8: Math.round(dv.d8 * 100) / 100,
        d16: Math.round(dv.d16 * 100) / 100,
        p: cleanP,
      };
    }
  }

  // Keep Top 100 All Team + Top 100 per salesman
  const allSortedKeys = Array.from(paretoTotal.keys()).sort(
    (a, b) => (paretoTotal.get(b) ?? 0) - (paretoTotal.get(a) ?? 0)
  );
  const keepKeys = new Set<string>(allSortedKeys.slice(0, 100));
  const bySlsKeys = new Map<string, string[]>();
  for (const k of allSortedKeys) {
    const sls = paretoMeta.get(k)!.kodeSales;
    let list = bySlsKeys.get(sls);
    if (!list) {
      list = [];
      bySlsKeys.set(sls, list);
    }
    if (list.length < 100) {
      list.push(k);
      keepKeys.add(k);
    }
  }

  const paretoOutlets: ParetoOutletItem[] = Array.from(keepKeys)
    .sort((a, b) => (paretoTotal.get(b) ?? 0) - (paretoTotal.get(a) ?? 0))
    .map((k) => {
      const m = paretoMeta.get(k)!;
      const pw = paretoWeek.get(k) ?? {};
      const byWeek: Record<string, number> = {};
      for (const w of weeks) {
        byWeek[w] = Math.round((pw[w] ?? 0) * 100) / 100;
      }
      const rawSb = paretoSbWeek.get(k) ?? {};
      const subbrands: Record<string, Record<string, number>> = {};
      for (const sb of Object.keys(rawSb).sort()) {
        const wm: Record<string, number> = {};
        let hasNonZero = false;
        for (const w of weeks) {
          const val = Math.round((rawSb[sb][w] ?? 0) * 100) / 100;
          if (val !== 0) {
            wm[w] = val;
            hasNonZero = true;
          }
        }
        if (hasNonZero) subbrands[sb] = wm;
      }
      return {
        key: k,
        noOutlet: m.noOutlet,
        namaOutlet: m.namaOutlet,
        channel: m.channel,
        kodeSales: m.kodeSales,
        salesman: m.salesman,
        tim: m.tim,
        total: Math.round((paretoTotal.get(k) ?? 0) * 100) / 100,
        byWeek,
        subbrands,
      };
    });

  return {
    outletTotals,
    salesLbpSummary,
    returRows,
    paretoOutlets,
    products: Array.from(productMap.values()).sort((a, b) =>
      a.pcode.localeCompare(b.pcode)
    ),
    weeks,
    periode: Array.from(periodesSet)[0] ?? "12",
    tahun: maxKey.slice(0, 4) !== "0000" ? maxKey.slice(0, 4) : "2026",
    lastUpdateDate: maxDateStr || new Date().toLocaleDateString("en-GB"),
    rowsProcessed,
    excludedDiv23,
  };
}

export interface ParsedEdiFlagResult {
  salesVirSummary: Record<string, SalesVirSummary>;
  cabang: string;
  flagLastDate: string;
  rowsProcessed: number;
}

/**
 * Computes Flag Final matching Excel formula:
 * =IF(TRIM(N2)="-", 0, IF(AND(VALUE(N2)=0, LEFT(TRIM(W2),1)="3"), 1, VALUE(N2)))
 */
export function computeFlagFinal(flagRadiusRaw: string, alorReasonRaw: string): number {
  const n = (flagRadiusRaw ?? "").trim();
  const w = (alorReasonRaw ?? "").trim();
  if (n === "-") return 0;
  const val = Number(n);
  const num = Number.isFinite(val) ? val : 0;
  if (num === 0 && w.startsWith("3")) return 1;
  return num;
}

export function parseEdiFlagText(text: string): ParsedEdiFlagResult {
  const { idx, lines } = splitLines(text);
  const req = ["SLSNO", "SALESFORCE", "FLAG RADIUS", "ALOR REASON"];
  for (const r of req) {
    if (!(r in idx)) {
      throw new Error(`Format EDI FLAG tidak valid: kolom "${r}" tidak ditemukan.`);
    }
  }

  const totMap = new Map<string, number>();
  const f1Map = new Map<string, number>();
  const weekMap = new Map<string, Record<string, { total: number; valid: number }>>();
  const reasonMap = new Map<string, Record<string, number>>();
  let cabang = "";
  let maxKey = "0000-00-00";
  let maxDateStr = "";
  let rowsProcessed = 0;

  for (const line of lines) {
    if (!line.trim()) continue;
    const cols = line.split("|");
    if (cols.length < 23) continue;

    const sf = (cols[idx["SALESFORCE"]] ?? "").trim();
    if (!isToTog(sf)) continue;
    rowsProcessed++;

    if (!cabang) {
      cabang = `${(cols[idx["KODE CABANG"]] ?? "").trim()} - ${(cols[idx["NAMA CABANG"]] ?? "").trim()}`;
    }

    const sls = (cols[idx["SLSNO"]] ?? "").trim();
    const wk = (cols[idx["WEEK"]] ?? "").trim();
    const vdate = (cols[idx["VISIT DATE"]] ?? "").trim();
    const dk = dateKey(vdate);
    if (dk > maxKey) {
      maxKey = dk;
      maxDateStr = vdate;
    }

    const fr = cols[idx["FLAG RADIUS"]] ?? "";
    const alor = (cols[idx["ALOR REASON"]] ?? "").trim();
    const ff = computeFlagFinal(fr, alor);

    totMap.set(sls, (totMap.get(sls) ?? 0) + 1);
    f1Map.set(sls, (f1Map.get(sls) ?? 0) + ff);

    let wm = weekMap.get(sls);
    if (!wm) {
      wm = {};
      weekMap.set(sls, wm);
    }
    if (!wm[wk]) wm[wk] = { total: 0, valid: 0 };
    wm[wk].total += 1;
    wm[wk].valid += ff;

    let rm = reasonMap.get(sls);
    if (!rm) {
      rm = {};
      reasonMap.set(sls, rm);
    }
    rm[alor || "-"] = (rm[alor || "-"] ?? 0) + 1;
  }

  const salesVirSummary: Record<string, SalesVirSummary> = {};
  for (const [sls, totalVisits] of totMap.entries()) {
    const flagFinalSum = f1Map.get(sls) ?? 0;
    salesVirSummary[sls] = {
      totalVisits,
      flagFinalSum,
      virPct:
        totalVisits > 0
          ? Math.round((flagFinalSum / totalVisits) * 10000) / 100
          : 0,
      byWeek: weekMap.get(sls) ?? {},
      reasons: reasonMap.get(sls) ?? {},
    };
  }

  return {
    salesVirSummary,
    cabang,
    flagLastDate: maxDateStr || new Date().toLocaleDateString("en-GB"),
    rowsProcessed,
  };
}

/**
 * Parses tab-separated (Excel paste), pipe-separated, or comma-separated Program Berjalan rows.
 * Columns: Channel, Product, Pengambilan, Harga, Potongan, Harga Net
 */
export function parseProgramPaste(raw: string): Array<{
  channel: string;
  product: string;
  pengambilan: string;
  harga: number;
  potongan: number;
  hargaNet: number;
}> {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const first = lines[0];
  const sep = first.includes("\t") ? "\t" : first.includes("|") ? "|" : ",";
  const out: Array<{
    channel: string;
    product: string;
    pengambilan: string;
    harga: number;
    potongan: number;
    hargaNet: number;
  }> = [];

  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    if (cols.length < 3) continue;
    // Skip header row
    if (i === 0 && /channel/i.test(cols[0]) && /product|produk/i.test(cols[1])) {
      continue;
    }
    const cleanNum = (s: string | undefined) => {
      if (!s) return 0;
      const n = Number(s.replace(/[^\d.-]/g, ""));
      return Number.isFinite(n) ? n : 0;
    };
    const harga = cleanNum(cols[3]);
    const potongan = cleanNum(cols[4]);
    const hargaNet = cols[5] ? cleanNum(cols[5]) : Math.max(0, harga - potongan);
    out.push({
      channel: cols[0] || "-",
      product: cols[1] || "-",
      pengambilan: cols[2] || "-",
      harga,
      potongan,
      hargaNet,
    });
  }
  return out;
}
