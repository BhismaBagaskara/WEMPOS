"use client";

import React, { useState } from "react";
import { Plus, Trash2, ClipboardPaste, Save, CheckCircle2 } from "lucide-react";
import ProgramBerjalanTable from "../ProgramBerjalanTable";
import { parseProgramPaste } from "@/lib/parsers";
import type { ProgramBerjalanRow } from "@/lib/types";

export default function ProgramDropTable({
  initialRows,
  onSave,
}: {
  initialRows: ProgramBerjalanRow[];
  onSave: (rows: ProgramBerjalanRow[]) => Promise<void>;
}) {
  const [rows, setRows] = useState<ProgramBerjalanRow[]>(initialRows);
  const [pasteText, setPasteText] = useState("");
  const [replaceMode, setReplaceMode] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    channel: "",
    product: "",
    pengambilan: "",
    harga: "",
    potongan: "",
    catatan: "",
  });

  function handlePasteImport() {
    const parsed = parseProgramPaste(pasteText);
    if (parsed.length === 0) {
      setMsg("Tidak ada baris valid yang terbaca. Pastikan minimal 3 kolom.");
      return;
    }
    const mapped: ProgramBerjalanRow[] = parsed.map((p, idx) => ({
      id: `prg-${Date.now()}-${idx}`,
      ...p,
    }));
    setRows((prev) => (replaceMode ? mapped : [...mapped, ...prev]));
    setPasteText("");
    setMsg(
      `${mapped.length} baris berhasil di-import ke pratinjau. Klik "Simpan & Terbitkan" agar tampil di akun Salesman.`
    );
  }

  function addSingleRow(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.channel.trim() || !draft.product.trim()) return;
    const harga = Number(draft.harga) || 0;
    const potongan = Number(draft.potongan) || 0;
    setRows((prev) => [
      {
        id: `prg-${Date.now()}`,
        channel: draft.channel.trim(),
        product: draft.product.trim(),
        pengambilan: draft.pengambilan.trim() || "-",
        harga,
        potongan,
        hargaNet: Math.max(0, harga - potongan),
        catatan: draft.catatan.trim() || undefined,
      },
      ...prev,
    ]);
    setDraft({
      channel: "",
      product: "",
      pengambilan: "",
      harga: "",
      potongan: "",
      catatan: "",
    });
    setMsg("Baris ditambahkan ke pratinjau. Jangan lupa simpan perubahan.");
  }

  async function saveAll() {
    setSaving(true);
    setMsg(null);
    try {
      await onSave(rows);
      setMsg("Program berjalan berhasil disimpan & langsung tampil di akun Salesman!");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Paste Excel / CSV / Pipe Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ClipboardPaste className="w-4 h-4 text-brand-red" />
            <h3 className="text-sm font-bold text-slate-900">
              Drop Table via Paste Excel / CSV
            </h3>
          </div>
          <p className="text-[11px] text-slate-500">
            Salin langsung dari Excel (urutan kolom:{" "}
            <strong>
              Channel | Product | Pengambilan | Harga | Potongan | Harga Net
            </strong>
            ). Mendukung pemisah Tab, Pipe (<code>|</code>), atau Koma.
          </p>
          <textarea
            rows={4}
            placeholder={"RT - RETAIL LARGE\tTORABIKA CREAMY LATTE\tMin. 1 Carton\t189600\t6000\t183600"}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-mono outline-none focus:bg-white focus:border-brand-blue"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceMode}
                onChange={(e) => setReplaceMode(e.target.checked)}
                className="rounded border-slate-300"
              />
              Ganti seluruh tabel lama
            </label>
            <button
              type="button"
              onClick={handlePasteImport}
              className="rounded-xl bg-slate-900 hover:bg-brand-blue px-3.5 py-1.5 text-xs font-bold text-white transition"
            >
              Proses Paste
            </button>
          </div>
        </div>

        {/* Add Single Row Form */}
        <form
          onSubmit={addSingleRow}
          className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Tambah Program Manual
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              required
              placeholder="Channel *"
              value={draft.channel}
              onChange={(e) => setDraft({ ...draft, channel: e.target.value })}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
            />
            <input
              required
              placeholder="Nama Produk *"
              value={draft.product}
              onChange={(e) => setDraft({ ...draft, product: e.target.value })}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
            />
            <input
              placeholder="Pengambilan / Strata"
              value={draft.pengambilan}
              onChange={(e) =>
                setDraft({ ...draft, pengambilan: e.target.value })
              }
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
            />
            <input
              placeholder="Keterangan (opsional)"
              value={draft.catatan}
              onChange={(e) => setDraft({ ...draft, catatan: e.target.value })}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
            />
            <input
              type="number"
              placeholder="Harga"
              value={draft.harga}
              onChange={(e) => setDraft({ ...draft, harga: e.target.value })}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
            />
            <input
              type="number"
              placeholder="Potongan"
              value={draft.potongan}
              onChange={(e) => setDraft({ ...draft, potongan: e.target.value })}
              className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white"
            >
              + Tambah Baris
            </button>
          </div>
        </form>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200/80 px-4 py-3 shadow-card">
        <div className="text-xs text-slate-600">
          {msg ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {msg}
            </span>
          ) : (
            <span>
              Total <strong>{rows.length}</strong> program siap ditampilkan ke
              Salesman
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setRows([]);
              setMsg("Daftar dikosongkan. Klik Simpan untuk menerapkan.");
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700"
          >
            <Trash2 className="w-3.5 h-3.5" /> Kosongkan
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={saveAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-dark px-4 py-1.5 text-xs font-bold text-white shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Menyimpan..." : "Simpan & Terbitkan"}
          </button>
        </div>
      </div>

      <ProgramBerjalanTable
        rows={rows}
        title="Pratinjau Tabel Program Berjalan"
        subtitle="Langsung tersinkronisasi ke halaman Program di akun semua Salesman"
      />
    </div>
  );
}
