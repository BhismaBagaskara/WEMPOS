"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  UploadCloud,
  BarChart3,
  Tag,
  Kanban,
  Wallet,
  Settings,
  RefreshCw,
  Award,
  SlidersHorizontal,
  X,
} from "lucide-react";
import AppShell, { type NavItem } from "./AppShell";
import ExcelTable, { type ExcelColumn } from "./ExcelTable";
import ProgressRing from "./ProgressRing";
import AchBadge from "./AchBadge";
import RankBadge from "./RankBadge";
import OaDetailTable from "./OaDetailTable";
import ReturDetailTable from "./ReturDetailTable";
import UploadPanel from "./supervisor/UploadPanel";
import MonitoringBoard from "./supervisor/MonitoringBoard";
import ProgramDropTable from "./supervisor/ProgramDropTable";
import {
  IncentiveRulesModal,
  PromoPcodeModal,
  TargetSettingModal,
} from "./supervisor/SettingsModals";
import {
  formatNum,
  formatRp,
  formatWeekLabel,
  getAchievementTone,
} from "@/lib/calculations";
import type {
  DataMeta,
  IncentiveRules,
  MonitoringProgramItem,
  OaDetailRow,
  ProductMeta,
  ProgramBerjalanRow,
  PromoColumnConfig,
  ReturRow,
  SalesmanCategoryRow,
  SalesmanEcRow,
  SalesmanIncentiveRow,
  SalesmanIptRow,
  SalesmanMeta,
  SalesmanOaRow,
  SalesmanOmsetRow,
  SalesmanReturRow,
  SalesmanVirRow,
  SalesTarget,
  SessionUser,
  UploadHistoryItem,
} from "@/lib/types";

interface SupervisorPayload {
  user: SessionUser;
  storageMode: "postgres" | "local";
  meta: DataMeta;
  salesmen: SalesmanMeta[];
  products: ProductMeta[];
  targets: Record<string, SalesTarget>;
  promoColumns: PromoColumnConfig[];
  programBerjalan: ProgramBerjalanRow[];
  monitoringPrograms: MonitoringProgramItem[];
  incentiveRules: IncentiveRules;
  uploadHistory: UploadHistoryItem[];
  allowedOutletCodes: string[];
  tables: {
    omset: SalesmanOmsetRow[];
    category: SalesmanCategoryRow[];
    oa: SalesmanOaRow[];
    ec: SalesmanEcRow[];
    ipt: SalesmanIptRow[];
    vir: SalesmanVirRow[];
    retur: SalesmanReturRow[];
    incentive: SalesmanIncentiveRow[];
  };
  selectedSales?: string;
  oaDetail: OaDetailRow[];
  returDetail: ReturRow[];
}

type MonitorSubTab =
  | "omset"
  | "category"
  | "oa"
  | "oa_detail"
  | "ec"
  | "ipt"
  | "vir"
  | "retur"
  | "incentive";

const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Dashboard & KPI", shortLabel: "Dashboard", icon: LayoutDashboard, mobilePrimary: true },
  { id: "monitoring", label: "Monitoring Tim (a-k)", shortLabel: "Leaderboard", icon: BarChart3, mobilePrimary: true },
  { id: "program_ongoing", label: "Monitoring Program", shortLabel: "Program", icon: Kanban, mobilePrimary: true },
  { id: "upload", label: "Upload Data (.txt)", shortLabel: "Upload", icon: UploadCloud, mobilePrimary: true },
  { id: "drop_program", label: "Drop Table Program", icon: Tag },
  { id: "incentive_page", label: "Insentif & Rules", icon: Wallet },
];

export default function SupervisorDashboard() {
  const [data, setData] = useState<SupervisorPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [subTab, setSubTab] = useState<MonitorSubTab>("omset");
  const [selectedSales, setSelectedSales] = useState<string>("");
  const [targetModalMode, setTargetModalMode] = useState<
    "omset" | "category" | "oa" | "ec" | "ipt" | null
  >(null);
  const [incentiveModalOpen, setIncentiveModalOpen] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [returDrillSales, setReturDrillSales] = useState<SalesmanReturRow | null>(
    null
  );

  const loadData = useCallback(async (kodeSales?: string) => {
    setLoading(true);
    try {
      const qs = kodeSales ? `?kodeSales=${encodeURIComponent(kodeSales)}` : "";
      const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as SupervisorPayload;
        setData(json);
        if (json.selectedSales) setSelectedSales(json.selectedSales);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // All Excel column definitions
  const omsetCols = useMemo<ExcelColumn<SalesmanOmsetRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span>, footer: () => "Total" },
      { key: "salesman", label: "Salesman", minWidth: 190, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim / Salesforce", minWidth: 145, accessor: (r) => r.tim },
      { key: "target", label: "Target", align: "right", isNumeric: true, minWidth: 115, accessor: (r) => r.target, render: (r) => formatRp(r.target), footer: (l) => formatRp(l.reduce((s, x) => s + x.target, 0)) },
      { key: "actual", label: "Actual", align: "right", isNumeric: true, minWidth: 115, accessor: (r) => r.actual, render: (r) => <span className="font-bold text-slate-900">{formatRp(r.actual)}</span>, footer: (l) => formatRp(l.reduce((s, x) => s + x.actual, 0)) },
      { key: "pct", label: "%", align: "center", isNumeric: true, minWidth: 78, accessor: (r) => Math.round(r.pct * 10) / 10, render: (r) => <AchBadge pct={r.pct} />, footer: (l) => l.length ? `${(l.reduce((s, x) => s + x.pct, 0) / l.length).toFixed(1)}%` : "0%" },
      { key: "target110", label: "Target 110%", align: "right", isNumeric: true, minWidth: 115, accessor: (r) => Math.round(r.target110), render: (r) => formatRp(r.target110), footer: (l) => formatRp(l.reduce((s, x) => s + x.target110, 0)) },
      { key: "avgPerWeek", label: "Avg / Week", align: "right", isNumeric: true, minWidth: 110, accessor: (r) => Math.round(r.avgPerWeek), render: (r) => formatRp(r.avgPerWeek), footer: (l) => formatRp(l.reduce((s, x) => s + x.avgPerWeek, 0)) },
      { key: "kekuranganClosing", label: "Kekurangan Closing", align: "right", isNumeric: true, minWidth: 130, accessor: (r) => Math.round(r.kekuranganClosing), render: (r) => <span className={r.kekuranganClosing < 0 ? "text-rose-700 font-semibold" : "text-emerald-700 font-bold"}>{formatRp(r.kekuranganClosing)}</span>, footer: (l) => formatRp(l.reduce((s, x) => s + x.kekuranganClosing, 0)) },
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    []
  );

  const catCols = useMemo<ExcelColumn<SalesmanCategoryRow>[]>(() => {
    const base: ExcelColumn<SalesmanCategoryRow>[] = [
      { key: "kodeSales", label: "Kode", minWidth: 80, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span>, footer: () => "Total" },
      { key: "salesman", label: "Salesman", minWidth: 175, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 70, accessor: (r) => r.tipe },
    ];
    const divs: Array<{ k: "div5" | "div6" | "div8" | "div16"; g: string }> = [
      { k: "div5", g: "Coffee (5)" },
      { k: "div6", g: "Cereal (6)" },
      { k: "div8", g: "Instant Food (8)" },
      { k: "div16", g: "Home Care (16)" },
    ];
    for (const d of divs) {
      base.push(
        { key: `${d.k}_t`, group: d.g, label: "Target", align: "right", isNumeric: true, minWidth: 96, accessor: (r) => r[d.k].target, render: (r) => formatRp(r[d.k].target), footer: (l) => formatRp(l.reduce((s, x) => s + x[d.k].target, 0)) },
        { key: `${d.k}_a`, group: d.g, label: "Actual", align: "right", isNumeric: true, minWidth: 96, accessor: (r) => r[d.k].actual, render: (r) => <span className="font-semibold">{formatRp(r[d.k].actual)}</span>, footer: (l) => formatRp(l.reduce((s, x) => s + x[d.k].actual, 0)) },
        { key: `${d.k}_g`, group: d.g, label: "GAP", align: "right", isNumeric: true, minWidth: 96, accessor: (r) => r[d.k].gap, render: (r) => <span className={r[d.k].gap < 0 ? "text-rose-600" : "text-emerald-700 font-semibold"}>{formatRp(r[d.k].gap)}</span> },
        { key: `${d.k}_p`, group: d.g, label: "%", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => Math.round(r[d.k].pct * 10) / 10, render: (r) => <AchBadge pct={r[d.k].pct} /> }
      );
    }
    base.push(
      { key: "avgPct", group: "Summary", label: "Avg %", align: "center", isNumeric: true, minWidth: 76, accessor: (r) => Math.round(r.avgPct * 10) / 10, render: (r) => <AchBadge pct={r.avgPct} /> },
      { key: "rank", group: "Summary", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> }
    );
    return base;
  }, []);

  const oaCols = useMemo<ExcelColumn<SalesmanOaRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span>, footer: () => "Total" },
      { key: "salesman", label: "Salesman", minWidth: 190, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 145, accessor: (r) => r.tim },
      { key: "cbCover", label: "CB Cover", align: "right", isNumeric: true, minWidth: 85, accessor: (r) => r.cbCover, footer: (l) => formatNum(l.reduce((s, x) => s + x.cbCover, 0)) },
      { key: "targetOa", label: "Target OA", align: "right", isNumeric: true, minWidth: 85, accessor: (r) => r.targetOa, footer: (l) => formatNum(l.reduce((s, x) => s + x.targetOa, 0)) },
      { key: "actualOa", label: "Actual OA", align: "right", isNumeric: true, minWidth: 85, accessor: (r) => r.actualOa, render: (r) => <span className="font-bold text-blue-700">{r.actualOa}</span>, footer: (l) => formatNum(l.reduce((s, x) => s + x.actualOa, 0)) },
      { key: "gap", label: "GAP", align: "right", isNumeric: true, minWidth: 75, accessor: (r) => r.gap, render: (r) => <span className={r.gap < 0 ? "text-rose-600 font-semibold" : "text-emerald-700 font-bold"}>{r.gap}</span>, footer: (l) => formatNum(l.reduce((s, x) => s + x.gap, 0)) },
      { key: "pct", label: "%", align: "center", isNumeric: true, minWidth: 80, accessor: (r) => Math.round(r.pct * 100) / 100, render: (r) => <AchBadge pct={r.pct} decimals={2} /> },
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    []
  );

  const weeksList = data?.meta.weeks ?? [];

  const ecCols = useMemo<ExcelColumn<SalesmanEcRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span>, footer: () => "Total" },
      { key: "salesman", label: "Salesman", minWidth: 190, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 145, accessor: (r) => r.tim },
      { key: "cbCover", label: "CB Cover", align: "right", isNumeric: true, minWidth: 80, accessor: (r) => r.cbCover },
      { key: "targetEc", label: "Target EC", align: "right", isNumeric: true, minWidth: 80, accessor: (r) => r.targetEc, footer: (l) => formatNum(l.reduce((s, x) => s + x.targetEc, 0)) },
      { key: "actualEc", label: "Actual EC", align: "right", isNumeric: true, minWidth: 80, accessor: (r) => r.actualEc, render: (r) => <span className="font-bold text-slate-900">{r.actualEc}</span>, footer: (l) => formatNum(l.reduce((s, x) => s + x.actualEc, 0)) },
      { key: "pct", label: "%", align: "center", isNumeric: true, minWidth: 78, accessor: (r) => Math.round(r.pct * 100) / 100, render: (r) => <AchBadge pct={r.pct} decimals={2} /> },
      ...weeksList.map((w, i): ExcelColumn<SalesmanEcRow> => ({
        key: `w_${w}`,
        label: formatWeekLabel(w, i),
        align: "right",
        isNumeric: true,
        minWidth: 75,
        accessor: (r) => r.byWeek[w] ?? 0,
        footer: (l) => formatNum(l.reduce((s, x) => s + (x.byWeek[w] ?? 0), 0)),
      })),
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    [weeksList]
  );

  const iptCols = useMemo<ExcelColumn<SalesmanIptRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span> },
      { key: "salesman", label: "Salesman", minWidth: 190, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 145, accessor: (r) => r.tim },
      { key: "targetIpt", label: "Target IPT", align: "right", isNumeric: true, minWidth: 82, accessor: (r) => r.targetIpt },
      { key: "actualIpt", label: "Actual IPT", align: "right", isNumeric: true, minWidth: 82, accessor: (r) => Number(r.actualIpt.toFixed(2)), render: (r) => <span className="font-bold text-slate-900">{r.actualIpt.toFixed(2)}</span> },
      { key: "pct", label: "%", align: "center", isNumeric: true, minWidth: 78, accessor: (r) => Math.round(r.pct * 100) / 100, render: (r) => <AchBadge pct={r.pct} decimals={2} /> },
      ...weeksList.map((w, i): ExcelColumn<SalesmanIptRow> => ({
        key: `w_${w}`,
        label: formatWeekLabel(w, i),
        align: "right",
        isNumeric: true,
        minWidth: 75,
        accessor: (r) => Number((r.byWeek[w] ?? 0).toFixed(2)),
        render: (r) => (r.byWeek[w] ?? 0).toFixed(2),
      })),
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    [weeksList]
  );

  const virCols = useMemo<ExcelColumn<SalesmanVirRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span> },
      { key: "salesman", label: "Salesman", minWidth: 190, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 145, accessor: (r) => r.tim },
      { key: "flagFinalSum", label: "Visit Valid", align: "right", isNumeric: true, minWidth: 90, accessor: (r) => r.flagFinalSum },
      { key: "totalVisits", label: "Total Visit", align: "right", isNumeric: true, minWidth: 90, accessor: (r) => r.totalVisits },
      { key: "actualVir", label: "Actual VIR (%)", align: "center", isNumeric: true, minWidth: 110, accessor: (r) => Number(r.actualVir.toFixed(2)), render: (r) => <AchBadge pct={r.actualVir} decimals={2} /> },
      ...weeksList.map((w, i): ExcelColumn<SalesmanVirRow> => ({
        key: `vw_${w}`,
        label: formatWeekLabel(w, i),
        align: "center",
        isNumeric: true,
        minWidth: 85,
        accessor: (r) => Number((r.byWeek[w]?.pct ?? 0).toFixed(1)),
        render: (r) => `${(r.byWeek[w]?.pct ?? 0).toFixed(1)}%`,
      })),
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    [weeksList]
  );

  const returCols = useMemo<ExcelColumn<SalesmanReturRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span>, footer: () => "Grand Total" },
      { key: "salesman", label: "Salesman", minWidth: 200, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 145, accessor: (r) => r.tim },
      { key: "itemCount", label: "Baris Retur", align: "right", isNumeric: true, minWidth: 95, accessor: (r) => r.itemCount, footer: (l) => formatNum(l.reduce((s, x) => s + x.itemCount, 0)) },
      { key: "totalRetur", label: "Total Retur (Harga Bruto)", align: "right", isNumeric: true, minWidth: 165, accessor: (r) => r.totalRetur, render: (r) => <span className="font-bold text-rose-700">{formatRp(r.totalRetur)}</span>, footer: (l) => formatRp(l.reduce((s, x) => s + x.totalRetur, 0)) },
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    []
  );

  const incCols = useMemo<ExcelColumn<SalesmanIncentiveRow>[]>(
    () => [
      { key: "kodeSales", label: "Kode Sales", minWidth: 92, stickyLeft: true, accessor: (r) => r.kodeSales, render: (r) => <span className="font-mono font-bold text-slate-700">{r.kodeSales}</span>, footer: () => "Total" },
      { key: "salesman", label: "Salesman", minWidth: 185, accessor: (r) => r.salesman, render: (r) => <span className="font-semibold text-slate-900">{r.salesman}</span> },
      { key: "tim", label: "Tim", minWidth: 140, accessor: (r) => r.tim },
      { key: "salesM245", label: "Sales M245", align: "right", isNumeric: true, minWidth: 95, accessor: (r) => r.salesM245, render: (r) => r.salesM245 > 0 ? formatRp(r.salesM245) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.salesM245, 0)) },
      { key: "salesCoffee", label: "Coffee", align: "right", isNumeric: true, minWidth: 85, accessor: (r) => r.salesCoffee, render: (r) => r.salesCoffee > 0 ? formatRp(r.salesCoffee) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.salesCoffee, 0)) },
      { key: "salesCereal", label: "Cereal", align: "right", isNumeric: true, minWidth: 85, accessor: (r) => r.salesCereal, render: (r) => r.salesCereal > 0 ? formatRp(r.salesCereal) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.salesCereal, 0)) },
      { key: "salesInstantFood", label: "Instant Food", align: "right", isNumeric: true, minWidth: 95, accessor: (r) => r.salesInstantFood, render: (r) => r.salesInstantFood > 0 ? formatRp(r.salesInstantFood) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.salesInstantFood, 0)) },
      { key: "salesHomeCare", label: "Home Care", align: "right", isNumeric: true, minWidth: 90, accessor: (r) => r.salesHomeCare, render: (r) => r.salesHomeCare > 0 ? formatRp(r.salesHomeCare) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.salesHomeCare, 0)) },
      { key: "effectiveCall", label: "Effective Call", align: "right", isNumeric: true, minWidth: 95, accessor: (r) => r.effectiveCall, render: (r) => r.effectiveCall > 0 ? formatRp(r.effectiveCall) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.effectiveCall, 0)) },
      { key: "vir", label: "VIR", align: "right", isNumeric: true, minWidth: 85, accessor: (r) => r.vir, render: (r) => r.vir > 0 ? formatRp(r.vir) : "-", footer: (l) => formatRp(l.reduce((s, x) => s + x.vir, 0)) },
      { key: "total", label: "Total", align: "right", isNumeric: true, minWidth: 105, accessor: (r) => r.total, render: (r) => <span className="font-extrabold text-emerald-700">{formatRp(r.total)}</span>, footer: (l) => formatRp(l.reduce((s, x) => s + x.total, 0)) },
      { key: "rank", label: "Rank", align: "center", isNumeric: true, minWidth: 68, accessor: (r) => r.rank, render: (r) => <RankBadge rank={r.rank} /> },
    ],
    []
  );

  if (loading && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-7 h-7 text-brand-red animate-spin" />
          <p className="text-sm font-semibold text-slate-500">
            Memuat dashboard Supervisor...
          </p>
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { meta, tables, user } = data;
  const totalTargetOmset = tables.omset.reduce((s, x) => s + x.target, 0);
  const totalActualOmset = tables.omset.reduce((s, x) => s + x.actual, 0);
  const avgOmsetPct = tables.omset.length
    ? tables.omset.reduce((s, x) => s + x.pct, 0) / tables.omset.length
    : 0;
  const totalTargetOa = tables.oa.reduce((s, x) => s + x.targetOa, 0);
  const totalActualOa = tables.oa.reduce((s, x) => s + x.actualOa, 0);
  const oaPct = totalTargetOa > 0 ? (totalActualOa / totalTargetOa) * 100 : 0;
  const totalTargetEc = tables.ec.reduce((s, x) => s + x.targetEc, 0);
  const totalActualEc = tables.ec.reduce((s, x) => s + x.actualEc, 0);
  const ecPct = totalTargetEc > 0 ? (totalActualEc / totalTargetEc) * 100 : 0;
  const avgVir = tables.vir.length
    ? tables.vir.reduce((s, x) => s + x.actualVir, 0) / tables.vir.length
    : 0;
  const totalIncentive = tables.incentive.reduce((s, x) => s + x.total, 0);
  const totalRetur = tables.retur.reduce((s, x) => s + x.totalRetur, 0);

  async function saveTargets(next: Record<string, SalesTarget>) {
    await fetch("/api/settings/targets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targets: next }),
    });
    await loadData(selectedSales);
  }

  async function saveIncentiveRules(next: IncentiveRules) {
    await fetch("/api/settings/incentives", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    await loadData(selectedSales);
  }

  async function savePromoCols(next: PromoColumnConfig[]) {
    await fetch("/api/settings/promos", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promoColumns: next }),
    });
    await loadData(selectedSales);
  }

  async function saveProgramBerjalan(rows: ProgramBerjalanRow[]) {
    await fetch("/api/programs/berjalan", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ programBerjalan: rows }),
    });
    await loadData(selectedSales);
  }

  async function saveMonitoringPrograms(items: MonitoringProgramItem[]) {
    await fetch("/api/programs/monitoring", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monitoringPrograms: items }),
    });
    await loadData(selectedSales);
  }

  const subTabs: Array<{ id: MonitorSubTab; label: string }> = [
    { id: "omset", label: "a. Omset" },
    { id: "category", label: "b. Category (5/6/8/16)" },
    { id: "oa", label: "c. OA Salesman" },
    { id: "oa_detail", label: "d. OA Detail" },
    { id: "ec", label: "e. EC" },
    { id: "ipt", label: "f. IPT" },
    { id: "vir", label: "g. VIR" },
    { id: "retur", label: "i. Retur" },
    { id: "incentive", label: "k. Insentif" },
  ];

  const selectedSalesMeta = data.salesmen.find(
    (s) => s.kodeSales === selectedSales
  );
  const selectedOmset = tables.omset.find((s) => s.kodeSales === selectedSales);
  const selectedEc = tables.ec.find((s) => s.kodeSales === selectedSales);
  const selectedIpt = tables.ipt.find((s) => s.kodeSales === selectedSales);
  const selectedVir = tables.vir.find((s) => s.kodeSales === selectedSales);

  return (
    <AppShell
      user={user}
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      storageMode={data.storageMode}
    >
      {/* Supervisor FieldCommander-style Red Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#E52429] via-[#D92126] to-[#B91C1C] text-white p-5 sm:p-6 shadow-lg shadow-red-600/15 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex flex-col items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-300" />
              <div className="text-lg font-black leading-none mt-0.5">
                {data.salesmen.length}
              </div>
              <div className="text-[9px] text-white/80 font-semibold">
                TO / TOG
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-white/80">
                {meta.cabang}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {user.employeeId} — {user.name}
              </h1>
              <p className="text-xs text-white/85 mt-0.5">
                Periode {meta.periode} • Tahun {meta.tahun} • Week{" "}
                {meta.weeks.join(", ")}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs text-white/90 space-y-1 sm:border-l sm:border-white/20 sm:pl-5">
            <div>
              Last Update LBP: <strong>{meta.lastUpdateDate}</strong>
            </div>
            <div>
              Last Update VIR: <strong>{meta.flagLastDate}</strong>
            </div>
            <div className="text-[11px] text-white/80">
              HKA/HKE: <strong>{meta.hka}/{meta.hke}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex items-center gap-4">
              <ProgressRing
                percent={avgOmsetPct}
                size={76}
                strokeWidth={7}
                color={getAchievementTone(avgOmsetPct).hex}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Omset M245
                </div>
                <div className="text-base font-extrabold text-slate-900 tabular-nums truncate mt-0.5">
                  Rp {formatRp(totalActualOmset)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Tgt: {formatRp(totalTargetOmset)}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex items-center gap-4">
              <ProgressRing percent={oaPct} size={76} strokeWidth={7} color="#2563EB" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  OA Tim TO/TOG
                </div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {formatNum(totalActualOa)}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    / {formatNum(totalTargetOa)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  GAP: {totalActualOa - totalTargetOa} outlet
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex items-center gap-4">
              <ProgressRing percent={ecPct} size={76} strokeWidth={7} color="#8B5CF6" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  EC Tim TO/TOG
                </div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                  {formatNum(totalActualEc)}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    / {formatNum(totalTargetEc)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Avg VIR: <strong className="text-emerald-700">{avgVir.toFixed(1)}%</strong>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-2xl shadow-card p-4 flex flex-col justify-between">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Insentif & Retur
              </div>
              <div className="mt-1">
                <div className="text-xl font-black text-amber-400 tabular-nums">
                  Rp {formatRp(totalIncentive)}
                </div>
                <div className="text-[11px] text-rose-300 font-semibold mt-0.5 tabular-nums">
                  Retur: {formatRp(totalRetur)}
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("upload")}
                  className="text-[10px] font-bold bg-white/15 hover:bg-white/25 rounded-lg px-2 py-1"
                >
                  Upload .TXT
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("monitoring")}
                  className="text-[10px] font-bold bg-brand-red hover:bg-brand-red-dark rounded-lg px-2 py-1"
                >
                  Buka Tabel a–k →
                </button>
              </div>
            </div>
          </div>

          <ExcelTable
            data={tables.omset}
            columns={omsetCols}
            rowKey={(r) => r.kodeSales}
            title="Leaderboard Omset Tim TO/TOG"
            subtitle="Klik baris salesman untuk melihat detail OA outletnya"
            headerRight={
              <button
                type="button"
                onClick={() => setTargetModalMode("omset")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white transition"
              >
                <Settings className="w-3.5 h-3.5" />
                Setting Target
              </button>
            }
            onRowClick={(r) => {
              setSelectedSales(r.kodeSales);
              loadData(r.kodeSales);
              setActiveTab("monitoring");
              setSubTab("oa_detail");
            }}
            exportFileName="omset-totog.csv"
          />
        </div>
      )}

      {/* MONITORING TIM (a - k) */}
      {activeTab === "monitoring" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 bg-white rounded-2xl border border-slate-200/80 shadow-card p-2">
            {subTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  subTab === t.id
                    ? "bg-brand-red text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {subTab === "omset" && (
            <ExcelTable
              data={tables.omset}
              columns={omsetCols}
              rowKey={(r) => r.kodeSales}
              title="a. Omset Salesman (5 Weeks)"
              subtitle="Target 110% & Kekurangan Closing dihitung otomatis"
              headerRight={
                <button
                  type="button"
                  onClick={() => setTargetModalMode("omset")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Settings className="w-3.5 h-3.5" /> Setting Target Omset
                </button>
              }
              exportFileName="a-omset.csv"
            />
          )}

          {subTab === "category" && (
            <ExcelTable
              data={tables.category}
              columns={catCols}
              rowKey={(r) => r.kodeSales}
              title="b. Omset per Category (Coffee 5, Cereal 6, Instant Food 8, Home Care 16)"
              subtitle="Divisi 23 dikecualikan sesuai ketentuan"
              compact
              headerRight={
                <button
                  type="button"
                  onClick={() => setTargetModalMode("category")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Settings className="w-3.5 h-3.5" /> Setting Target Category
                </button>
              }
              exportFileName="b-omset-category.csv"
            />
          )}

          {subTab === "oa" && (
            <ExcelTable
              data={tables.oa}
              columns={oaCols}
              rowKey={(r) => r.kodeSales}
              title="c. OA Salesman (5 Weeks)"
              subtitle="Klik baris salesman untuk langsung membuka d. OA Detail Salesman"
              headerRight={
                <button
                  type="button"
                  onClick={() => setTargetModalMode("oa")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Settings className="w-3.5 h-3.5" /> Setting Target OA
                </button>
              }
              onRowClick={(r) => {
                setSelectedSales(r.kodeSales);
                loadData(r.kodeSales);
                setSubTab("oa_detail");
              }}
              exportFileName="c-oa-salesman.csv"
            />
          )}

          {subTab === "oa_detail" && (
            <div className="space-y-4">
              {/* Salesman Picker & Summary Strip (like PDF page 9) */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <label className="text-xs font-bold text-slate-600">
                      Pilih Salesman:
                    </label>
                    <select
                      value={selectedSales}
                      onChange={(e) => {
                        setSelectedSales(e.target.value);
                        loadData(e.target.value);
                      }}
                      className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 outline-none focus:border-brand-blue"
                    >
                      {data.salesmen.map((s) => (
                        <option key={s.kodeSales} value={s.kodeSales}>
                          {s.kodeSales} — {s.namaSales} ({s.tipe})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPromoModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Setting Kolom Promo (by Pcode)
                  </button>
                </div>

                {selectedSalesMeta && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">Target Omset</div>
                      <div className="font-bold tabular-nums">{formatRp(selectedOmset?.target ?? 0)}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">Actual Omset</div>
                      <div className="font-extrabold text-slate-900 tabular-nums">{formatRp(selectedOmset?.actual ?? 0)}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">Ach %</div>
                      <div className="mt-0.5"><AchBadge pct={selectedOmset?.pct ?? 0} /></div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">EC (Act/Tgt)</div>
                      <div className="font-bold tabular-nums">{selectedEc?.actualEc ?? 0} / {selectedEc?.targetEc ?? 0}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">EC Ach %</div>
                      <div className="mt-0.5"><AchBadge pct={selectedEc?.pct ?? 0} /></div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">IPT (Act/Tgt)</div>
                      <div className="font-bold tabular-nums">{(selectedIpt?.actualIpt ?? 0).toFixed(2)} / {selectedIpt?.targetIpt ?? 0}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <div className="text-[10px] text-slate-400 font-bold">VIR</div>
                      <div className="mt-0.5"><AchBadge pct={selectedVir?.actualVir ?? 0} decimals={2} /></div>
                    </div>
                  </div>
                )}
              </div>

              <OaDetailTable
                rows={data.oaDetail}
                promoColumns={data.promoColumns}
                title={`d. OA Detail — ${selectedSalesMeta?.namaSales ?? selectedSales}`}
              />
            </div>
          )}

          {subTab === "ec" && (
            <ExcelTable
              data={tables.ec}
              columns={ecCols}
              rowKey={(r) => r.kodeSales}
              title="e. EC Salesman (5 Weeks)"
              subtitle="Distinct Count Faktur (TRANSTYPE = F) per minggu"
              headerRight={
                <button
                  type="button"
                  onClick={() => setTargetModalMode("ec")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Settings className="w-3.5 h-3.5" /> Setting Target EC
                </button>
              }
              exportFileName="e-ec-salesman.csv"
            />
          )}

          {subTab === "ipt" && (
            <ExcelTable
              data={tables.ipt}
              columns={iptCols}
              rowKey={(r) => r.kodeSales}
              title="f. IPT Salesman (5 Weeks)"
              subtitle="Count Nama Produk / Distinct Count Faktur (TRANSTYPE = F)"
              headerRight={
                <button
                  type="button"
                  onClick={() => setTargetModalMode("ipt")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Settings className="w-3.5 h-3.5" /> Setting Target IPT
                </button>
              }
              exportFileName="f-ipt-salesman.csv"
            />
          )}

          {subTab === "vir" && (
            <ExcelTable
              data={tables.vir}
              columns={virCols}
              rowKey={(r) => r.kodeSales}
              title="g. VIR (Visit in Radius) Salesman"
              subtitle="Menggunakan rumus Flag Final (FLAG RADIUS='-', → 0; 0 + ALOR '3*' → 1)"
              exportFileName="g-vir-salesman.csv"
            />
          )}

          {subTab === "retur" && (
            <ExcelTable
              data={tables.retur}
              columns={returCols}
              rowKey={(r) => r.kodeSales}
              title="i. Retur Salesman"
              subtitle="Klik baris salesman untuk melihat rincian produk & outlet retur"
              onRowClick={(r) => setReturDrillSales(r)}
              exportFileName="i-retur-salesman.csv"
            />
          )}

          {subTab === "incentive" && (
            <ExcelTable
              data={tables.incentive}
              columns={incCols}
              rowKey={(r) => r.kodeSales}
              title="k. Insentif Salesman"
              subtitle="Dihitung dinamis berdasarkan ketentuan insentif yang berlaku"
              headerRight={
                <button
                  type="button"
                  onClick={() => setIncentiveModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-brand-red px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <Settings className="w-3.5 h-3.5" /> Setting Ketentuan Insentif
                </button>
              }
              exportFileName="k-insentif-salesman.csv"
            />
          )}
        </div>
      )}

      {/* UPLOAD DATA */}
      {activeTab === "upload" && (
        <UploadPanel
          allowedOutletCodes={data.allowedOutletCodes}
          uploadHistory={data.uploadHistory}
          onUploadSuccess={() => loadData(selectedSales)}
        />
      )}

      {/* h. MONITORING PROGRAM DRAG & DROP */}
      {activeTab === "program_ongoing" && (
        <MonitoringBoard
          initialItems={data.monitoringPrograms}
          onSave={saveMonitoringPrograms}
        />
      )}

      {/* j. DROP TABLE PROGRAM BERJALAN */}
      {activeTab === "drop_program" && (
        <ProgramDropTable
          initialRows={data.programBerjalan}
          onSave={saveProgramBerjalan}
        />
      )}

      {/* INCENTIVE STANDALONE PAGE */}
      {activeTab === "incentive_page" && (
        <ExcelTable
          data={tables.incentive}
          columns={incCols}
          rowKey={(r) => r.kodeSales}
          title="k. Insentif Salesman & Ketentuan Dinamis"
          subtitle="Ubah nominal & threshold pencapaian per komponen kapan saja"
          headerRight={
            <button
              type="button"
              onClick={() => setIncentiveModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-dark px-3.5 py-1.5 text-[11px] font-bold text-white"
            >
              <Settings className="w-3.5 h-3.5" /> Setting Ketentuan Insentif
            </button>
          }
          exportFileName="insentif-salesman.csv"
        />
      )}

      {/* Retur Drill-down Modal */}
      {returDrillSales && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          onClick={() => setReturDrillSales(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Rincian Retur — {returDrillSales.salesman}
                </h3>
                <p className="text-xs text-slate-500">
                  {returDrillSales.kodeSales} • Total:{" "}
                  <strong className="text-rose-700">
                    {formatRp(returDrillSales.totalRetur)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturDrillSales(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 bg-slate-50">
              <ReturDetailTable
                rows={data.returDetail.filter(
                  (r) => r.kodeSales === returDrillSales.kodeSales
                )}
                weeks={meta.weeks}
                title={`Detail Retur — ${returDrillSales.salesman}`}
              />
            </div>
          </div>
        </div>
      )}

      {targetModalMode && (
        <TargetSettingModal
          mode={targetModalMode}
          salesmen={data.salesmen}
          targets={data.targets}
          onClose={() => setTargetModalMode(null)}
          onSave={saveTargets}
        />
      )}

      {incentiveModalOpen && (
        <IncentiveRulesModal
          rules={data.incentiveRules}
          onClose={() => setIncentiveModalOpen(false)}
          onSave={saveIncentiveRules}
        />
      )}

      {promoModalOpen && (
        <PromoPcodeModal
          promoColumns={data.promoColumns}
          products={data.products}
          onClose={() => setPromoModalOpen(false)}
          onSave={savePromoCols}
        />
      )}
    </AppShell>
  );
}
