"use client";

import React, { useMemo, useState } from "react";
import ExcelTable, { type ExcelColumn } from "./ExcelTable";
import { formatRp } from "@/lib/calculations";
import type { OaDetailRow, PromoColumnConfig } from "@/lib/types";
import { CheckCircle2, AlertTriangle } from "lucide-react";

export default function OaDetailTable({
  rows,
  promoColumns,
  title = "Detail Outlet Aktif & Belum Order",
  subtitle,
  compact = true,
}: {
  rows: OaDetailRow[];
  promoColumns: PromoColumnConfig[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">(
    "all"
  );

  const notActiveCount = useMemo(
    () => rows.filter((r) => !r.isActive).length,
    [rows]
  );

  const filtered = useMemo(() => {
    if (statusFilter === "active") return rows.filter((r) => r.isActive);
    if (statusFilter === "inactive") return rows.filter((r) => !r.isActive);
    return rows;
  }, [rows, statusFilter]);

  const columns = useMemo<ExcelColumn<OaDetailRow>[]>(() => {
    const base: ExcelColumn<OaDetailRow>[] = [
      {
        key: "kodeOutlet",
        label: "Kode Outlet",
        minWidth: 100,
        stickyLeft: true,
        accessor: (r) => r.kodeOutlet,
        render: (r) => (
          <span className="font-mono font-semibold text-slate-700">
            {r.kodeOutlet}
          </span>
        ),
        footer: () => "TOTAL",
      },
      {
        key: "namaOutlet",
        label: "Nama Outlet",
        minWidth: 165,
        accessor: (r) => r.namaOutlet,
        render: (r) => (
          <div className="font-semibold text-slate-800">{r.namaOutlet}</div>
        ),
      },
      {
        key: "namaChannel",
        label: "Nama Channel",
        minWidth: 140,
        accessor: (r) => r.namaChannel,
        render: (r) => (
          <span className="text-slate-600">{r.namaChannel}</span>
        ),
      },
      {
        key: "rayon",
        label: "Rayon",
        align: "center",
        minWidth: 68,
        accessor: (r) => r.rayon,
        render: (r) => (
          <span className="inline-flex rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
            {r.rayon || "-"}
          </span>
        ),
      },
      {
        key: "statusOa",
        label: "Status / Belum OA",
        minWidth: 135,
        accessor: (r) =>
          !r.isActive
            ? "Belum Order (5,6,8,16)"
            : r.missingLabels.length === 0
            ? "Lengkap (4 Div)"
            : `Belum: ${r.missingLabels.join(", ")}`,
        render: (r) =>
          !r.isActive ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
              <AlertTriangle className="w-3 h-3" />
              Belum OA
            </span>
          ) : r.missingLabels.length === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              <CheckCircle2 className="w-3 h-3" />
              Lengkap
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              Belum: {r.missingLabels.join(", ")}
            </span>
          ),
      },
      {
        key: "oaAll",
        label: "OA All",
        align: "right",
        isNumeric: true,
        minWidth: 100,
        accessor: (r) => r.oaAll,
        render: (r) =>
          r.oaAll > 0 ? (
            <span className="font-bold text-slate-900">{formatRp(r.oaAll)}</span>
          ) : (
            <span className="text-rose-400">-</span>
          ),
        footer: (list) =>
          formatRp(list.reduce((s, x) => s + x.oaAll, 0)),
      },
      {
        key: "oa5",
        label: "OA 5",
        align: "right",
        isNumeric: true,
        minWidth: 92,
        accessor: (r) => r.oa5,
        render: (r) =>
          r.oa5 > 0 ? formatRp(r.oa5) : <span className="text-slate-300">-</span>,
        footer: (list) => formatRp(list.reduce((s, x) => s + x.oa5, 0)),
      },
      {
        key: "oa6",
        label: "OA 6",
        align: "right",
        isNumeric: true,
        minWidth: 92,
        accessor: (r) => r.oa6,
        render: (r) =>
          r.oa6 > 0 ? formatRp(r.oa6) : <span className="text-slate-300">-</span>,
        footer: (list) => formatRp(list.reduce((s, x) => s + x.oa6, 0)),
      },
      {
        key: "oa8",
        label: "OA 8",
        align: "right",
        isNumeric: true,
        minWidth: 92,
        accessor: (r) => r.oa8,
        render: (r) =>
          r.oa8 > 0 ? formatRp(r.oa8) : <span className="text-slate-300">-</span>,
        footer: (list) => formatRp(list.reduce((s, x) => s + x.oa8, 0)),
      },
      {
        key: "oa16",
        label: "OA 16",
        align: "right",
        isNumeric: true,
        minWidth: 92,
        accessor: (r) => r.oa16,
        render: (r) =>
          r.oa16 > 0 ? formatRp(r.oa16) : <span className="text-slate-300">-</span>,
        footer: (list) => formatRp(list.reduce((s, x) => s + x.oa16, 0)),
      },
    ];

    for (const pc of promoColumns) {
      base.push({
        key: `promo_${pc.id}`,
        label: pc.label,
        align: "right",
        isNumeric: true,
        minWidth: 100,
        accessor: (r) => r.promoValues[pc.id] ?? 0,
        render: (r) => {
          const val = r.promoValues[pc.id] ?? 0;
          return val > 0 ? (
            <span className="font-semibold text-blue-700">{formatRp(val)}</span>
          ) : (
            <span className="text-slate-300">-</span>
          );
        },
        footer: (list) =>
          formatRp(list.reduce((s, x) => s + (x.promoValues[pc.id] ?? 0), 0)),
      });
    }

    return base;
  }, [promoColumns]);

  const headerRight = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-700">
        <span>Belum OA:</span>
        <span className="rounded bg-rose-600 text-white px-1.5 py-0.2">
          {notActiveCount}
        </span>
      </div>
      <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold">
        {(
          [
            ["all", "Semua"],
            ["active", "Aktif"],
            ["inactive", "Belum OA"],
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatusFilter(val)}
            className={`px-2.5 py-1 rounded-lg transition ${
              statusFilter === val
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <ExcelTable
      data={filtered}
      columns={columns}
      rowKey={(r) => `${r.kodeOutlet}-${r.no}`}
      title={title}
      subtitle={
        subtitle ??
        `Total ${rows.length} outlet • ${rows.length - notActiveCount} aktif • ${notActiveCount} belum order`
      }
      headerRight={headerRight}
      compact={compact}
      exportFileName="oa-detail.csv"
    />
  );
}
