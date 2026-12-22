"use client";

import React, { useMemo, useState } from "react";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  History,
  Info,
} from "lucide-react";
import ExcelTable, { type ExcelColumn } from "../ExcelTable";
import {
  parseDmpText,
  parseEdiFlagText,
  parseLbpText,
} from "@/lib/parsers";
import type { OutletTotal, UploadHistoryItem } from "@/lib/types";

interface UploadPanelProps {
  allowedOutletCodes: string[];
  uploadHistory: UploadHistoryItem[];
  onUploadSuccess: () => Promise<void>;
}

type UploadKind = "LBP" | "DMP" | "EDI_FLAG";

export default function UploadPanel({
  allowedOutletCodes,
  uploadHistory,
  onUploadSuccess,
}: UploadPanelProps) {
  const [busy, setBusy] = useState<UploadKind | null>(null);
  const [progressMsg, setProgressMsg] = useState<string>("");
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [dragOver, setDragOver] = useState<UploadKind | null>(null);

  async function processFile(kind: UploadKind, file: File) {
    setBusy(kind);
    setToast(null);
    setProgressMsg(`Membaca ${file.name}...`);

    try {
      const text = await file.text();

      if (kind === "DMP") {
        setProgressMsg("Memparsing & memfilter data TO/TOG...");
        const parsed = parseDmpText(text);
        setProgressMsg(
          `Mengirim ${parsed.dmpRows.length.toLocaleString("en-US")} outlet TO/TOG...`
        );
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "DMP",
            fileName: file.name,
            dmpRows: parsed.dmpRows,
            salesmen: parsed.salesmen,
            totalLines: parsed.totalLines,
            rowsProcessed: parsed.filteredRows,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload DMP gagal.");
        setToast({
          type: "ok",
          text: `DMP berhasil diperbarui: ${parsed.filteredRows.toLocaleString("en-US")} outlet TO/TOG dari ${parsed.totalLines.toLocaleString("en-US")} baris.`,
        });
      } else if (kind === "LBP") {
        setProgressMsg("Memparsing LBP (Divisi 23 dikecualikan)...");
        const allowedOutlets = new Set(allowedOutletCodes);
        const parsed = parseLbpText(
          text,
          allowedOutlets.size > 0 ? allowedOutlets : undefined
        );

        // Split outletTotals into safe chunks (< 1.5MB each) so Vercel never hits 4.5MB limit
        const entries = Object.entries(parsed.outletTotals);
        const CHUNK_SIZE = 700;
        const chunks: Array<Record<string, OutletTotal>> = [];
        for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
          chunks.push(Object.fromEntries(entries.slice(i, i + CHUNK_SIZE)));
        }

        const firstChunk = chunks[0] ?? {};
        const pareto = parsed.paretoOutlets ?? [];
        const hasMoreOutlets = chunks.length > 1;
        const hasPareto = pareto.length > 0;
        const onlyOne = !hasMoreOutlets && !hasPareto;

        setProgressMsg("Mengirim ringkasan LBP & retur...");
        const res1 = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "LBP_META",
            fileName: file.name,
            weeks: parsed.weeks,
            periode: parsed.periode,
            tahun: parsed.tahun,
            lastUpdateDate: parsed.lastUpdateDate,
            salesLbpSummary: parsed.salesLbpSummary,
            returRows: parsed.returRows,
            paretoOutlets: [],
            products: parsed.products,
            outletTotals: firstChunk,
            rowsProcessed: parsed.rowsProcessed,
            excludedDiv23: parsed.excludedDiv23,
            isFinal: onlyOne,
          }),
        });
        const d1 = await res1.json();
        if (!res1.ok) throw new Error(d1.error || "Upload LBP gagal.");

        for (let i = 1; i < chunks.length; i++) {
          setProgressMsg(
            `Mengirim detail outlet (${i + 1}/${chunks.length})...`
          );
          const isFinal = !hasPareto && i === chunks.length - 1;
          const resC = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "LBP_OUTLETS_CHUNK",
              fileName: file.name,
              outletTotals: chunks[i],
              rowsProcessed: parsed.rowsProcessed,
              excludedDiv23: parsed.excludedDiv23,
              isFinal,
            }),
          });
          const dc = await resC.json();
          if (!resC.ok) throw new Error(dc.error || "Upload chunk LBP gagal.");
        }

        const PARETO_CHUNK = 350;
        const pChunks = [];
        for (let i = 0; i < pareto.length; i += PARETO_CHUNK) {
          pChunks.push(pareto.slice(i, i + PARETO_CHUNK));
        }
        for (let i = 0; i < pChunks.length; i++) {
          setProgressMsg(
            `Mengirim data Outlet Pareto (${i + 1}/${pChunks.length})...`
          );
          const isFinal = i === pChunks.length - 1;
          const resP = await fetch("/api/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "LBP_PARETO_CHUNK",
              fileName: file.name,
              paretoOutlets: pChunks[i],
              replace: i === 0,
              rowsProcessed: parsed.rowsProcessed,
              excludedDiv23: parsed.excludedDiv23,
              isFinal,
            }),
          });
          const dp = await resP.json();
          if (!resP.ok) throw new Error(dp.error || "Upload chunk Pareto gagal.");
        }

        setToast({
          type: "ok",
          text: `LBP berhasil diperbarui: ${parsed.rowsProcessed.toLocaleString("en-US")} baris diproses (${parsed.excludedDiv23} baris Divisi 23 dikecualikan).`,
        });
      } else if (kind === "EDI_FLAG") {
        setProgressMsg("Menghitung Flag Final & VIR...");
        const parsed = parseEdiFlagText(text);
        setProgressMsg("Menyimpan hasil VIR...");
        const res = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "EDI_FLAG",
            fileName: file.name,
            salesVirSummary: parsed.salesVirSummary,
            cabang: parsed.cabang,
            flagLastDate: parsed.flagLastDate,
            rowsProcessed: parsed.rowsProcessed,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload EDI FLAG gagal.");
        setToast({
          type: "ok",
          text: `EDI FLAG berhasil diperbarui: ${parsed.rowsProcessed.toLocaleString("en-US")} kunjungan TO/TOG diproses.`,
        });
      }

      await onUploadSuccess();
    } catch (err) {
      setToast({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal mengunggah file.",
      });
    } finally {
      setBusy(null);
      setProgressMsg("");
    }
  }

  const cards: Array<{
    kind: UploadKind;
    title: string;
    desc: string;
    hint: string;
    accent: string;
  }> = [
    {
      kind: "LBP",
      title: "Upload LBP",
      desc: "Laporan Buku Penjualan (.txt, delimiter |)",
      hint: "Otomatis kecualikan Divisi 23 & fokus TO/TOG",
      accent: "blue",
    },
    {
      kind: "DMP",
      title: "Upload DMP",
      desc: "Data Master Pelanggan (.txt, delimiter |)",
      hint: "Filter aktif 120-TG & 121-TR untuk CB Cover & OA",
      accent: "emerald",
    },
    {
      kind: "EDI_FLAG",
      title: "Upload EDI FLAG",
      desc: "Audit Flag Radius (.txt, pipe-delimited |)",
      hint: "Hitung Flag Final otomatis (ALOR Reason awalan '3' = 1)",
      accent: "red",
    },
  ];

  const historyColumns = useMemo<ExcelColumn<UploadHistoryItem>[]>(
    () => [
      {
        key: "type",
        label: "Tipe Data",
        minWidth: 100,
        stickyLeft: true,
        accessor: (r) => r.type,
        render: (r) => (
          <span
            className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-bold ${
              r.type === "LBP"
                ? "bg-blue-50 text-blue-700 border border-blue-200"
                : r.type === "DMP"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-red-50 text-brand-red border border-red-200"
            }`}
          >
            {r.type}
          </span>
        ),
      },
      {
        key: "fileName",
        label: "Nama File",
        minWidth: 210,
        accessor: (r) => r.fileName,
        render: (r) => (
          <span className="font-semibold text-slate-800">{r.fileName}</span>
        ),
      },
      {
        key: "uploadedAt",
        label: "Tanggal & Jam Upload",
        minWidth: 160,
        accessor: (r) => r.uploadedAt,
        render: (r) => {
          const d = new Date(r.uploadedAt);
          return isNaN(d.getTime())
            ? r.uploadedAt
            : d.toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
        },
      },
      {
        key: "rowsProcessed",
        label: "Baris Diproses",
        align: "right",
        isNumeric: true,
        minWidth: 120,
        accessor: (r) => r.rowsProcessed,
        render: (r) => (
          <span className="font-mono font-bold text-slate-800">
            {r.rowsProcessed.toLocaleString("en-US")}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        align: "center",
        minWidth: 95,
        accessor: (r) => r.status,
        render: (r) => (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              r.status === "Success"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            {r.status === "Success" ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <AlertCircle className="w-3 h-3" />
            )}
            {r.status}
          </span>
        ),
      },
      {
        key: "note",
        label: "Catatan",
        minWidth: 220,
        accessor: (r) => r.note ?? "-",
        render: (r) => <span className="text-slate-500">{r.note || "-"}</span>,
      },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-blue-50 border border-blue-200/80 px-4 py-3 flex items-start gap-2.5 text-xs text-blue-900">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
        <div>
          <strong>Aman untuk Vercel (File Besar &gt; 4.5 MB):</strong> File{" "}
          <code>.txt</code> diproses langsung di browser, disaring khusus{" "}
          <strong>120-TG & 121-TR</strong> (Divisi 23 dikecualikan), lalu
          diunggah dalam potongan kecil ke database agar mengganti data aktif
          secara otomatis tanpa error batas ukuran payload.
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center gap-2.5 text-sm font-medium ${
            toast.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* 3 Separate Upload Dropzones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c) => {
          const isBusy = busy === c.kind;
          const isOver = dragOver === c.kind;
          const last = uploadHistory.find((h) => h.type === c.kind);
          const colorCls =
            c.accent === "blue"
              ? "bg-blue-50 text-blue-600 border-blue-200"
              : c.accent === "emerald"
              ? "bg-emerald-50 text-emerald-600 border-emerald-200"
              : "bg-red-50 text-brand-red border-red-200";

          return (
            <div
              key={c.kind}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(c.kind);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const file = e.dataTransfer.files?.[0];
                if (file && !busy) processFile(c.kind, file);
              }}
              className={`bg-white rounded-2xl border-2 border-dashed p-5 transition shadow-card flex flex-col justify-between ${
                isOver
                  ? "border-brand-red bg-red-50/40 scale-[1.01]"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center ${colorCls}`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-5 h-5" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    .TXT PIPE
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {c.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{c.desc}</p>
                <p className="text-[11px] text-slate-400 mt-2">{c.hint}</p>
              </div>

              <div className="mt-4 space-y-2.5">
                <label
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold cursor-pointer transition ${
                    busy
                      ? "bg-slate-100 text-slate-400 pointer-events-none"
                      : "bg-slate-900 hover:bg-brand-red text-white"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {isBusy ? progressMsg || "Memproses..." : `Pilih / Drop File ${c.kind}`}
                  <input
                    type="file"
                    accept=".txt,.csv"
                    className="sr-only"
                    disabled={Boolean(busy)}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) processFile(c.kind, file);
                    }}
                  />
                </label>

                {last && (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1.5 text-[10px] text-slate-500 flex items-center justify-between gap-2">
                    <span className="truncate font-medium">
                      Terakhir: <strong className="text-slate-700">{last.fileName}</strong>
                    </span>
                    <span className="shrink-0 font-mono">
                      {last.rowsProcessed.toLocaleString("en-US")} rows
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload History Table */}
      <ExcelTable
        data={uploadHistory}
        columns={historyColumns}
        rowKey={(r) => r.id}
        title="Riwayat Terakhir Upload Data"
        subtitle="Daftar penggantian file LBP, DMP, dan EDI FLAG yang aktif digunakan"
        headerRight={
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <History className="w-3.5 h-3.5" />
            {uploadHistory.length} entri
          </span>
        }
        exportFileName="riwayat-upload.csv"
      />
    </div>
  );
}
