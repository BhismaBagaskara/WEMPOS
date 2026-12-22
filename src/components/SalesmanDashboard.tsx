"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Trophy,
  Tag,
  Wallet,
  RotateCcw,
  Users,
  PhoneCall,
  Layers,
  MapPinCheck,
  ChevronRight,
  X,
  User as UserIcon,
  Award,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import AppShell, { type NavItem } from "./AppShell";
import ProgressRing from "./ProgressRing";
import AchBadge from "./AchBadge";
import RankBadge from "./RankBadge";
import OaDetailTable from "./OaDetailTable";
import ReturDetailTable from "./ReturDetailTable";
import ProgramBerjalanTable from "./ProgramBerjalanTable";
import {
  formatNum,
  formatPct,
  formatRp,
  formatWeekLabel,
  getAchievementTone,
} from "@/lib/calculations";
import type {
  DataMeta,
  IncentiveRules,
  OaDetailRow,
  ProgramBerjalanRow,
  PromoColumnConfig,
  ReturRow,
  SalesmanCategoryRow,
  SalesmanEcRow,
  SalesmanIncentiveRow,
  SalesmanIptRow,
  SalesmanOaRow,
  SalesmanOmsetRow,
  SalesmanReturRow,
  SalesmanVirRow,
  SessionUser,
} from "@/lib/types";

interface SalesmanPayload {
  user: SessionUser;
  storageMode: "postgres" | "local";
  meta: DataMeta;
  promoColumns: PromoColumnConfig[];
  programBerjalan: ProgramBerjalanRow[];
  salesmanCount: number;
  incentiveRules: IncentiveRules;
  my: {
    omset: SalesmanOmsetRow | null;
    category: SalesmanCategoryRow | null;
    oa: SalesmanOaRow | null;
    ec: SalesmanEcRow | null;
    ipt: SalesmanIptRow | null;
    vir: SalesmanVirRow | null;
    returSummary: SalesmanReturRow | null;
    incentive: SalesmanIncentiveRow | null;
    oaDetail: OaDetailRow[];
    returDetail: ReturRow[];
    virReasons: Record<string, number>;
  };
  leaderboard: Array<{
    kodeSales: string;
    salesman: string;
    tim: string;
    omsetPct: number;
    oaPct: number;
    ecPct: number;
    virPct: number;
    rank: number;
    isMe: boolean;
  }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard MTD", shortLabel: "Dashboard", icon: LayoutDashboard, mobilePrimary: true },
  { id: "leaderboard", label: "Leaderboard", shortLabel: "Leaderboard", icon: Trophy, mobilePrimary: true },
  { id: "program", label: "Program Berjalan", shortLabel: "Program", icon: Tag, mobilePrimary: true },
  { id: "insentif", label: "Insentif & Profil", shortLabel: "Other", icon: Wallet, mobilePrimary: true },
  { id: "retur", label: "Detail Retur", icon: RotateCcw },
];

export default function SalesmanDashboard() {
  const [data, setData] = useState<SalesmanPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [oaModalOpen, setOaModalOpen] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA]">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-7 h-7 text-brand-red animate-spin" />
          <p className="text-sm font-semibold text-slate-500">
            Memuat performa salesman...
          </p>
        </div>
      </div>
    );
  }

  const { my, meta, user, leaderboard, salesmanCount } = data;
  const om = my.omset;
  const oa = my.oa;
  const ec = my.ec;
  const ipt = my.ipt;
  const vir = my.vir;
  const cat = my.category;
  const inc = my.incentive;

  const hkaPct = meta.hke > 0 ? Math.round((meta.hka / meta.hke) * 100) : 0;

  const ecChartData = meta.weeks.map((w, i) => ({
    name: `W${String(i + 1).padStart(2, "0")}`,
    weekLabel: formatWeekLabel(w, i),
    ec: ec?.byWeek?.[w] ?? 0,
    ipt: Number((ipt?.byWeek?.[w] ?? 0).toFixed(2)),
  }));

  const categories = cat
    ? [
        { code: "5", label: "Coffee", m: cat.div5 },
        { code: "6", label: "Cereal", m: cat.div6 },
        { code: "8", label: "Instant Food", m: cat.div8 },
        { code: "16", label: "Home Care", m: cat.div16 },
      ]
    : [];

  return (
    <AppShell
      user={user}
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      storageMode={data.storageMode}
    >
      {/* Hero Banner inspired by FieldCommander */}
      <div className="rounded-3xl bg-gradient-to-r from-[#E52429] via-[#D92126] to-[#B91C1C] text-white p-5 sm:p-6 shadow-lg shadow-red-600/15 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex flex-col items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-300 mb-0.5" />
              <div className="text-xl sm:text-2xl font-black leading-none">
                #{om?.rank ?? "-"}
              </div>
              <div className="text-[10px] text-white/80 font-medium mt-0.5">
                of {salesmanCount}
              </div>
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wide mb-1.5">
                {user.salesforce}
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight truncate">
                {user.name}
              </h1>
              <p className="text-xs sm:text-sm text-white/85 font-mono">
                Kode Sales: {user.employeeId}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs text-white/90 space-y-1 sm:border-l sm:border-white/20 sm:pl-5">
            <div className="font-bold text-sm">{meta.lastUpdateDate}</div>
            <div>
              Week: <strong>{meta.weeks.join(", ")}</strong> | P:{" "}
              <strong>{meta.periode}</strong> | Y: <strong>{meta.tahun}</strong>
            </div>
            <div className="text-[11px] text-white/80">
              Last Update: <strong>{meta.lastUpdateDate}</strong> • HKA/HKE:{" "}
              <strong>
                {meta.hka}/{meta.hke} ({hkaPct}%)
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* TAB: DASHBOARD MTD */}
      {activeTab === "dashboard" && (
        <div className="space-y-5">
          {/* Top KPI Grid (Omset Ring + OA Clickable + VIR + Incentive) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Omset MTD Ring */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex items-center gap-4">
              <ProgressRing
                percent={om?.pct ?? 0}
                size={84}
                strokeWidth={8}
                color={getAchievementTone(om?.pct ?? 0).hex}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Omset MTD
                </div>
                <div className="text-lg font-extrabold text-slate-900 tabular-nums truncate mt-0.5">
                  Rp {formatRp(om?.actual ?? 0)}
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Target: {formatRp(om?.target ?? 0)}
                </div>
                <div className="text-[11px] mt-1 font-semibold text-slate-600">
                  110%: {formatRp(om?.target110 ?? 0)}
                </div>
              </div>
            </div>

            {/* OA Clickable Card */}
            <button
              type="button"
              onClick={() => setOaModalOpen(true)}
              className="text-left bg-white hover:bg-blue-50/40 rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-card p-4 flex items-center gap-4 transition group"
            >
              <ProgressRing
                percent={oa?.pct ?? 0}
                size={84}
                strokeWidth={8}
                color="#2563EB"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    OA (Outlet Aktif)
                  </span>
                  <ChevronRight className="w-4 h-4 text-blue-400 group-hover:translate-x-0.5 transition" />
                </div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {oa?.actualOa ?? 0}{" "}
                  <span className="text-sm font-medium text-slate-400">
                    / {oa?.targetOa ?? 0}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  CB Cover: {oa?.cbCover ?? 0} • Belum OA:{" "}
                  <strong className="text-rose-600">
                    {(oa?.cbCover ?? 0) - (oa?.actualOa ?? 0)}
                  </strong>
                </div>
                <div className="text-[10px] font-bold text-blue-600 mt-1">
                  Klik untuk lihat detail outlet →
                </div>
              </div>
            </button>

            {/* VIR Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex items-center gap-4">
              <ProgressRing
                percent={vir?.actualVir ?? 0}
                size={84}
                strokeWidth={8}
                color={
                  (vir?.actualVir ?? 0) >= data.incentiveRules.virMinPct
                    ? "#10B981"
                    : "#E52429"
                }
                label={`${(vir?.actualVir ?? 0).toFixed(1)}%`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <MapPinCheck className="w-3.5 h-3.5 text-emerald-500" />
                  VIR (Radius)
                </div>
                <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {vir?.flagFinalSum ?? 0}{" "}
                  <span className="text-sm font-medium text-slate-400">
                    / {vir?.totalVisits ?? 0}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Visit valid (incl. ALOR 3)
                </div>
                <div className="mt-1">
                  <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      (vir?.actualVir ?? 0) >= data.incentiveRules.virMinPct
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {(vir?.actualVir ?? 0) >= data.incentiveRules.virMinPct
                      ? "Lolos Insentif VIR"
                      : `Min. ${data.incentiveRules.virMinPct}%`}
                  </span>
                </div>
              </div>
            </div>

            {/* Estimasi Insentif MTD */}
            <button
              type="button"
              onClick={() => setActiveTab("insentif")}
              className="text-left bg-gradient-to-br from-slate-900 to-slate-800 hover:from-slate-800 hover:to-slate-700 text-white rounded-2xl shadow-card p-4 flex flex-col justify-between transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Total Insentif MTD
                </span>
                <Wallet className="w-4 h-4 text-amber-400" />
              </div>
              <div className="my-2">
                <div className="text-2xl font-black tabular-nums text-amber-400">
                  Rp {formatRp(inc?.total ?? 0)}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Rank Insentif #{inc?.rank ?? "-"} dari {salesmanCount}
                </div>
              </div>
              <div className="text-[11px] font-semibold text-white/80 flex items-center gap-1">
                Lihat rincian komponen <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>

          {/* EC & IPT Per Week Cards + Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* EC Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      EC (Effective Call)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Total {ec?.actualEc ?? 0} / Target {ec?.targetEc ?? 0}
                    </p>
                  </div>
                </div>
                <AchBadge pct={ec?.pct ?? 0} />
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mb-4">
                {meta.weeks.map((w, i) => (
                  <div
                    key={w}
                    className="rounded-xl bg-slate-50 border border-slate-100 p-2 text-center"
                  >
                    <div className="text-[10px] font-bold text-slate-400">
                      W{String(i + 1).padStart(2, "0")} ({w})
                    </div>
                    <div className="text-base font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {ec?.byWeek?.[w] ?? 0}
                    </div>
                  </div>
                ))}
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ecChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={34} />
                    <Tooltip
                      formatter={(value) => [value, "EC"]}
                      labelFormatter={(l) => `Week ${l}`}
                    />
                    <Bar dataKey="ec" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* IPT Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      IPT (Item Per Transaction)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Rata-rata {formatNum(ipt?.actualIpt ?? 0, 2)} / Target{" "}
                      {ipt?.targetIpt ?? 0}
                    </p>
                  </div>
                </div>
                <AchBadge pct={ipt?.pct ?? 0} />
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mb-4">
                {meta.weeks.map((w, i) => (
                  <div
                    key={w}
                    className="rounded-xl bg-slate-50 border border-slate-100 p-2 text-center"
                  >
                    <div className="text-[10px] font-bold text-slate-400">
                      W{String(i + 1).padStart(2, "0")} ({w})
                    </div>
                    <div className="text-base font-extrabold text-emerald-700 tabular-nums mt-0.5">
                      {formatNum(ipt?.byWeek?.[w] ?? 0, 2)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ecChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={34} />
                    <Tooltip
                      formatter={(value) => [value, "IPT"]}
                      labelFormatter={(l) => `Week ${l}`}
                    />
                    <Bar dataKey="ipt" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Omset per Category (5, 6, 8, 16) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-3">
              Pencapaian per Kategori (Divisi 5, 6, 8, 16)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {categories.map((c) => {
                const tone = getAchievementTone(c.m.pct);
                return (
                  <div
                    key={c.code}
                    className={`rounded-xl border p-3.5 ${tone.bg} ${tone.border}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-extrabold text-slate-800">
                        {c.label} ({c.code})
                      </span>
                      <AchBadge pct={c.m.pct} />
                    </div>
                    <div className="text-base font-extrabold text-slate-900 tabular-nums">
                      Rp {formatRp(c.m.actual)}
                    </div>
                    <div className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                      Target: {formatRp(c.m.target)}
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-white/80 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(0, c.m.pct))}%`,
                          backgroundColor: tone.hex,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 mt-1.5">
                      <span>GAP: {formatRp(c.m.gap)}</span>
                      <span>
                        Ins: {c.m.incentive > 0 ? formatRp(c.m.incentive) : "-"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inline Retur Preview Table */}
          <ReturDetailTable
            rows={my.returDetail}
            weeks={meta.weeks}
            title={`Jumlah Retur — ${user.name}`}
          />
        </div>
      )}

      {/* TAB: LEADERBOARD */}
      {activeTab === "leaderboard" && (
        <div className="space-y-5">
          {/* Podium Top 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {leaderboard.slice(0, 3).map((item) => (
              <div
                key={item.kodeSales}
                className={`rounded-2xl border p-4 flex items-center gap-3.5 shadow-card ${
                  item.isMe
                    ? "bg-red-50 border-red-300"
                    : "bg-white border-slate-200/80"
                }`}
              >
                <div className="flex flex-col items-center">
                  <RankBadge rank={item.rank} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold text-slate-900 truncate">
                    {item.salesman}
                    {item.isMe && (
                      <span className="ml-1.5 text-[9px] bg-brand-red text-white px-1.5 py-0.5 rounded-full">
                        YOU
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">{item.tim}</div>
                  <div className="flex items-center gap-2 mt-2 text-[11px]">
                    <AchBadge pct={item.omsetPct} decimals={1} />
                    <span className="text-slate-500">
                      VIR: <strong>{item.virPct}%</strong>
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Full Team Leaderboard */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-red" />
                <h3 className="text-sm font-bold text-slate-900">
                  Ranking Tim TO/TOG M245
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 font-medium">
                {leaderboard.length} salesman
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {leaderboard.map((row) => (
                <div
                  key={row.kodeSales}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${
                    row.isMe ? "bg-red-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 shrink-0">
                      <RankBadge rank={row.rank} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {row.kodeSales} — {row.salesman}
                        {row.isMe && (
                          <span className="ml-2 text-[9px] font-bold uppercase bg-brand-red text-white px-1.5 py-0.5 rounded-full">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">{row.tim}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-4 shrink-0 text-center">
                    <div>
                      <div className="text-[9px] uppercase text-slate-400 font-bold">
                        Omset
                      </div>
                      <AchBadge pct={row.omsetPct} decimals={0} />
                    </div>
                    <div className="hidden sm:block">
                      <div className="text-[9px] uppercase text-slate-400 font-bold">
                        OA
                      </div>
                      <AchBadge pct={row.oaPct} decimals={0} />
                    </div>
                    <div className="hidden sm:block">
                      <div className="text-[9px] uppercase text-slate-400 font-bold">
                        EC
                      </div>
                      <AchBadge pct={row.ecPct} decimals={0} />
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-slate-400 font-bold">
                        VIR
                      </div>
                      <AchBadge pct={row.virPct} decimals={0} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROGRAM BERJALAN */}
      {activeTab === "program" && (
        <ProgramBerjalanTable rows={data.programBerjalan} />
      )}

      {/* TAB: RETUR */}
      {activeTab === "retur" && (
        <ReturDetailTable
          rows={my.returDetail}
          weeks={meta.weeks}
          title={`Jumlah Retur — ${user.name}`}
        />
      )}

      {/* TAB: INSENTIF & PROFIL (Other) */}
      {activeTab === "insentif" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-red-50 text-brand-red flex items-center justify-center">
                <UserIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pencapaian Insentif MTD — {user.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {user.employeeId} • {user.salesforce} • Rank #{inc?.rank ?? "-"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
              {[
                { label: "Sales Total / M245", val: inc?.salesM245 ?? 0, desc: `Omset ${formatPct(om?.pct ?? 0)}` },
                { label: "Sales Coffee (5)", val: inc?.salesCoffee ?? 0, desc: `Ach ${formatPct(cat?.div5.pct ?? 0)}` },
                { label: "Sales Cereal (6)", val: inc?.salesCereal ?? 0, desc: `Ach ${formatPct(cat?.div6.pct ?? 0)}` },
                { label: "Sales Instant Food (8)", val: inc?.salesInstantFood ?? 0, desc: `Ach ${formatPct(cat?.div8.pct ?? 0)}` },
                { label: "Sales Home Care (16)", val: inc?.salesHomeCare ?? 0, desc: `Ach ${formatPct(cat?.div16.pct ?? 0)}` },
                { label: "Effective Call", val: inc?.effectiveCall ?? 0, desc: `EC ${formatPct(ec?.pct ?? 0)}` },
                { label: "VIR (Visit in Radius)", val: inc?.vir ?? 0, desc: `VIR ${formatPct(vir?.actualVir ?? 0, 2)}` },
              ].map((c) => (
                <div
                  key={c.label}
                  className={`rounded-xl border p-3.5 ${
                    c.val > 0
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="text-xs font-bold text-slate-700">
                    {c.label}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{c.desc}</div>
                  <div
                    className={`text-lg font-extrabold tabular-nums mt-2 ${
                      c.val > 0 ? "text-emerald-700" : "text-slate-400"
                    }`}
                  >
                    {c.val > 0 ? `Rp ${formatRp(c.val)}` : "Rp 0"}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-slate-900 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Total Perolehan Insentif MTD
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Perhitungan otomatis mengikuti ketentuan insentif Supervisor
                </div>
              </div>
              <div className="text-3xl font-black text-amber-400 tabular-nums">
                Rp {formatRp(inc?.total ?? 0)}
              </div>
            </div>
          </div>

          {/* Mobile quick access to Retur */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setActiveTab("retur")}
              className="w-full flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-4 shadow-card font-bold text-sm text-slate-800"
            >
              <span className="flex items-center gap-2.5">
                <RotateCcw className="w-4 h-4 text-rose-600" />
                Lihat Detail Retur ({formatRp(my.returSummary?.totalRetur ?? 0)})
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      )}

      {/* OA Detail Modal when OA Card is clicked */}
      {oaModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          onClick={() => setOaModalOpen(false)}
        >
          <div
            className="w-full max-w-[1400px] max-h-[92vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Daftar Outlet Aktif & Belum Order
                </h2>
                <p className="text-xs text-slate-500">
                  {user.employeeId} — {user.name} • Klik ikon filter pada header
                  kolom seperti Excel
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOaModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 sm:p-5 overflow-y-auto flex-1 bg-slate-50/60">
              <OaDetailTable
                rows={my.oaDetail}
                promoColumns={data.promoColumns}
                title={`OA Detail — ${user.name}`}
              />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
