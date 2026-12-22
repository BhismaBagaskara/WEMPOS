"use client";

import React, { useMemo } from "react";
import ExcelTable, { type ExcelColumn } from "./ExcelTable";
import { formatRp } from "@/lib/calculations";
import type { ProgramBerjalanRow } from "@/lib/types";

export default function ProgramBerjalanTable({
  rows,
  title = "Program Berjalan & Strata Discount",
  subtitle = "Daftar program aktif yang berlaku untuk salesman TO/TOG",
}: {
  rows: ProgramBerjalanRow[];
  title?: string;
  subtitle?: string;
}) {
  const columns = useMemo<ExcelColumn<ProgramBerjalanRow>[]>(
    () => [
      {
        key: "channel",
        label: "Channel",
        minWidth: 160,
        stickyLeft: true,
        accessor: (r) => r.channel,
        render: (r) => (
          <span className="inline-flex rounded-md bg-blue-50 border border-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
            {r.channel}
          </span>
        ),
      },
      {
        key: "product",
        label: "Product",
        minWidth: 250,
        accessor: (r) => r.product,
        render: (r) => (
          <div className="font-semibold text-slate-800">{r.product}</div>
        ),
      },
      {
        key: "pengambilan",
        label: "Pengambilan",
        minWidth: 150,
        accessor: (r) => r.pengambilan,
      },
      {
        key: "harga",
        label: "Harga",
        align: "right",
        isNumeric: true,
        minWidth: 100,
        accessor: (r) => r.harga,
        render: (r) => formatRp(r.harga),
      },
      {
        key: "potongan",
        label: "Potongan",
        align: "right",
        isNumeric: true,
        minWidth: 100,
        accessor: (r) => r.potongan,
        render: (r) => (
          <span className={r.potongan > 0 ? "text-emerald-700 font-semibold" : "text-slate-400"}>
            {r.potongan > 0 ? formatRp(r.potongan) : "-"}
          </span>
        ),
      },
      {
        key: "hargaNet",
        label: "Harga Net",
        align: "right",
        isNumeric: true,
        minWidth: 110,
        accessor: (r) => r.hargaNet,
        render: (r) => (
          <span className="font-bold text-slate-900">{formatRp(r.hargaNet)}</span>
        ),
      },
      {
        key: "catatan",
        label: "Keterangan",
        minWidth: 150,
        accessor: (r) => r.catatan ?? "-",
        render: (r) => (
          <span className="text-slate-500">{r.catatan || "-"}</span>
        ),
      },
    ],
    []
  );

  return (
    <ExcelTable
      data={rows}
      columns={columns}
      rowKey={(r) => r.id}
      title={title}
      subtitle={subtitle}
      exportFileName="program-berjalan.csv"
    />
  );
}
