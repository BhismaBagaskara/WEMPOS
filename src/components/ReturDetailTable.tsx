"use client";

import React, { useMemo, useState } from "react";
import ExcelTable, { type ExcelColumn } from "./ExcelTable";
import { dateStrToIso, formatNum, formatRp } from "@/lib/calculations";
import type { ReturRow } from "@/lib/types";
import { Calendar } from "lucide-react";

interface AggregatedReturRow {
  key: string;
  noOutlet: string;
  namaOutlet: string;
  namaProduk: string;
  qtyPcs: number;
  hargaBruto: number;
}

export default function ReturDetailTable({
  rows,
  weeks,
  title = "Jumlah Retur (Detail Outlet & Produk)",
}: {
  rows: ReturRow[];
  weeks: string[];
  title?: string;
}) {
  const [mode, setMode] = useState<"all" | "week" | "day">("all");
  const [selectedWeek, setSelectedWeek] = useState<string>(weeks[0] ?? "all");
  const [selectedDate, setSelectedDate] = useState<string>("all");

  const uniqueDates = useMemo(() => {
    const s = new Set(rows.map((r) => r.tanggal));
    return Array.from(s).sort((a, b) =>
      dateStrToIso(b).localeCompare(dateStrToIso(a))
    );
  }, [rows]);

  const filteredRaw = useMemo(() => {
    if (mode === "week" && selectedWeek !== "all") {
      return rows.filter((r) => r.week === selectedWeek);
    }
    if (mode === "day" && selectedDate !== "all") {
      return rows.filter((r) => r.tanggal === selectedDate);
    }
    return rows;
  }, [rows, mode, selectedWeek, selectedDate]);

  // Aggregate by No Outlet + Nama Outlet + Nama Produk like Excel PivotTable in PDF page 7
  const aggregated = useMemo<AggregatedReturRow[]>(() => {
    const map = new Map<string, AggregatedReturRow>();
    for (const r of filteredRaw) {
      const k = `${r.noOutlet}||${r.namaProduk}`;
      const existing = map.get(k);
      if (existing) {
        existing.qtyPcs += r.qtyPcs;
        existing.hargaBruto += r.hargaBruto;
      } else {
        map.set(k, {
          key: k,
          noOutlet: r.noOutlet,
          namaOutlet: r.namaOutlet,
          namaProduk: r.namaProduk,
          qtyPcs: r.qtyPcs,
          hargaBruto: r.hargaBruto,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.noOutlet.localeCompare(b.noOutlet) ||
      a.namaProduk.localeCompare(b.namaProduk)
    );
  }, [filteredRaw]);

  const columns = useMemo<ExcelColumn<AggregatedReturRow>[]>(
    () => [
      {
        key: "noOutlet",
        label: "No Outlet",
        minWidth: 105,
        stickyLeft: true,
        accessor: (r) => r.noOutlet,
        render: (r) => (
          <span className="font-mono font-semibold text-slate-700">
            {r.noOutlet}
          </span>
        ),
        footer: () => "Grand Total",
      },
      {
        key: "namaOutlet",
        label: "Nama Outlet",
        minWidth: 170,
        accessor: (r) => r.namaOutlet,
        render: (r) => <span className="font-medium text-slate-800">{r.namaOutlet}</span>,
      },
      {
        key: "namaProduk",
        label: "Nama Produk",
        minWidth: 250,
        accessor: (r) => r.namaProduk,
      },
      {
        key: "qtyPcs",
        label: "Sum of QTY PCS",
        align: "right",
        isNumeric: true,
        minWidth: 120,
        accessor: (r) => r.qtyPcs,
        render: (r) => formatNum(r.qtyPcs),
        footer: (list) =>
          formatNum(list.reduce((sum, x) => sum + x.qtyPcs, 0)),
      },
      {
        key: "hargaBruto",
        label: "Sum of Harga Bruto",
        align: "right",
        isNumeric: true,
        minWidth: 140,
        accessor: (r) => r.hargaBruto,
        render: (r) => (
          <span className="font-semibold text-rose-700">
            {formatRp(r.hargaBruto)}
          </span>
        ),
        footer: (list) =>
          formatRp(list.reduce((sum, x) => sum + x.hargaBruto, 0)),
      },
    ],
    []
  );

  const filterControls = (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setMode("all")}
          className={`px-2.5 py-1 rounded-lg transition ${
            mode === "all"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Semua
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("week");
            if (selectedWeek === "all" && weeks[0]) setSelectedWeek(weeks[0]);
          }}
          className={`px-2.5 py-1 rounded-lg transition ${
            mode === "week"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Per Minggu
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("day");
            if (selectedDate === "all" && uniqueDates[0]) {
              setSelectedDate(uniqueDates[0]);
            }
          }}
          className={`px-2.5 py-1 rounded-lg transition ${
            mode === "day"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Per Hari
        </button>
      </div>

      {mode === "week" && (
        <select
          value={selectedWeek}
          onChange={(e) => setSelectedWeek(e.target.value)}
          className="h-8 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-brand-blue"
        >
          <option value="all">Semua Week</option>
          {weeks.map((w, i) => (
            <option key={w} value={w}>
              W{String(i + 1).padStart(2, "0")} (Week {w})
            </option>
          ))}
        </select>
      )}

      {mode === "day" && (
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 h-8">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-[11px] font-semibold text-slate-700 outline-none bg-transparent"
          >
            <option value="all">Semua Tanggal</option>
            {uniqueDates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  return (
    <ExcelTable
      data={aggregated}
      columns={columns}
      rowKey={(r) => r.key}
      title={title}
      subtitle="Agregasi TRANSTYPE = R • Format minus dalam kurung"
      headerRight={filterControls}
      exportFileName="detail-retur.csv"
    />
  );
}
