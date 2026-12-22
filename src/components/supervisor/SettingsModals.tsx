"use client";

import React, { useState } from "react";
import { X, Plus, Trash2, Save } from "lucide-react";
import type {
  IncentiveRules,
  IncentiveTier,
  ProductMeta,
  PromoColumnConfig,
  SalesmanMeta,
  SalesTarget,
} from "@/lib/types";

export function TargetSettingModal({
  mode,
  salesmen,
  targets,
  onClose,
  onSave,
}: {
  mode: "omset" | "category" | "oa" | "ec" | "ipt";
  salesmen: SalesmanMeta[];
  targets: Record<string, SalesTarget>;
  onClose: () => void;
  onSave: (next: Record<string, SalesTarget>) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Record<string, SalesTarget>>(() =>
    JSON.parse(JSON.stringify(targets))
  );
  const [saving, setSaving] = useState(false);

  function setField(ks: string, field: keyof SalesTarget, val: number) {
    setDraft((prev) => ({
      ...prev,
      [ks]: {
        ...(prev[ks] ?? {
          omset: 0,
          div5: 0,
          div6: 0,
          div8: 0,
          div16: 0,
          oa: 0,
          ec: 0,
          ipt: 6,
        }),
        [field]: val,
      },
    }));
  }

  const titleMap = {
    omset: "Setting Target Omset per Salesman",
    category: "Setting Target per Category (Divisi 5, 6, 8, 16)",
    oa: "Setting Target OA per Salesman",
    ec: "Setting Target EC per Salesman",
    ipt: "Setting Target IPT per Salesman",
  };

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-extrabold text-slate-900">
            {titleMap[mode]}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 text-left">
                <th className="p-2 rounded-l-lg">Salesman</th>
                <th className="p-2">Tim</th>
                {mode === "omset" && <th className="p-2 text-right">Target Omset</th>}
                {mode === "category" && (
                  <>
                    <th className="p-2 text-right">Coffee (5)</th>
                    <th className="p-2 text-right">Cereal (6)</th>
                    <th className="p-2 text-right">Instant Food (8)</th>
                    <th className="p-2 text-right">Home Care (16)</th>
                  </>
                )}
                {mode === "oa" && <th className="p-2 text-right">Target OA</th>}
                {mode === "ec" && <th className="p-2 text-right">Target EC</th>}
                {mode === "ipt" && <th className="p-2 text-right">Target IPT</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salesmen.map((s) => {
                const t = draft[s.kodeSales] ?? {
                  omset: 0,
                  div5: 0,
                  div6: 0,
                  div8: 0,
                  div16: 0,
                  oa: 0,
                  ec: 0,
                  ipt: 6,
                };
                return (
                  <tr key={s.kodeSales}>
                    <td className="p-2 font-semibold text-slate-800 whitespace-nowrap">
                      <span className="font-mono text-slate-400 mr-1.5">
                        {s.kodeSales}
                      </span>
                      {s.namaSales}
                    </td>
                    <td className="p-2 text-slate-500 whitespace-nowrap">
                      {s.tipe}
                    </td>
                    {mode === "omset" && (
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          value={t.omset}
                          onChange={(e) =>
                            setField(s.kodeSales, "omset", Number(e.target.value) || 0)
                          }
                          className="w-40 h-8 rounded-lg border border-slate-200 px-2 text-right font-mono"
                        />
                      </td>
                    )}
                    {mode === "category" && (
                      <>
                        {(["div5", "div6", "div8", "div16"] as const).map((f) => (
                          <td key={f} className="p-2 text-right">
                            <input
                              type="number"
                              value={t[f]}
                              onChange={(e) =>
                                setField(s.kodeSales, f, Number(e.target.value) || 0)
                              }
                              className="w-28 h-8 rounded-lg border border-slate-200 px-2 text-right font-mono"
                            />
                          </td>
                        ))}
                      </>
                    )}
                    {mode === "oa" && (
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          value={t.oa}
                          onChange={(e) =>
                            setField(s.kodeSales, "oa", Number(e.target.value) || 0)
                          }
                          className="w-24 h-8 rounded-lg border border-slate-200 px-2 text-right font-mono"
                        />
                      </td>
                    )}
                    {mode === "ec" && (
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          value={t.ec}
                          onChange={(e) =>
                            setField(s.kodeSales, "ec", Number(e.target.value) || 0)
                          }
                          className="w-24 h-8 rounded-lg border border-slate-200 px-2 text-right font-mono"
                        />
                      </td>
                    )}
                    {mode === "ipt" && (
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={t.ipt}
                          onChange={(e) =>
                            setField(s.kodeSales, "ipt", Number(e.target.value) || 0)
                          }
                          className="w-24 h-8 rounded-lg border border-slate-200 px-2 text-right font-mono"
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-dark px-4 py-2 text-xs font-bold text-white"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Menyimpan..." : "Simpan Target"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TierEditor({
  title,
  tiers,
  onChange,
}: {
  title: string;
  tiers: IncentiveTier[];
  onChange: (next: IncentiveTier[]) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-800">{title}</h4>
        <button
          type="button"
          onClick={() => onChange([...tiers, { minPct: 100, amount: 0 }])}
          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 hover:bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700"
        >
          <Plus className="w-3 h-3" /> Tier
        </button>
      </div>
      <div className="space-y-1.5">
        {tiers.map((t, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 w-10">≥ %</span>
            <input
              type="number"
              step="0.5"
              value={t.minPct}
              onChange={(e) => {
                const next = [...tiers];
                next[i] = { ...t, minPct: Number(e.target.value) || 0 };
                onChange(next);
              }}
              className="w-20 h-7 rounded-lg border border-slate-200 px-2 text-right font-mono"
            />
            <span className="text-slate-400">→ Rp</span>
            <input
              type="number"
              value={t.amount}
              onChange={(e) => {
                const next = [...tiers];
                next[i] = { ...t, amount: Number(e.target.value) || 0 };
                onChange(next);
              }}
              className="flex-1 h-7 rounded-lg border border-slate-200 px-2 text-right font-mono"
            />
            <button
              type="button"
              onClick={() => onChange(tiers.filter((_, idx) => idx !== i))}
              className="p-1 text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IncentiveRulesModal({
  rules,
  onClose,
  onSave,
}: {
  rules: IncentiveRules;
  onClose: () => void;
  onSave: (next: IncentiveRules) => Promise<void>;
}) {
  const [draft, setDraft] = useState<IncentiveRules>(() =>
    JSON.parse(JSON.stringify(rules))
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-extrabold text-slate-900">
            Setting Ketentuan Insentif Dinamis
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <TierEditor
            title="Sales M245 — TO Retail (121-TR)"
            tiers={draft.salesM245TR}
            onChange={(next) => setDraft({ ...draft, salesM245TR: next })}
          />
          <TierEditor
            title="Sales M245 — TO Grosir (120-TG)"
            tiers={draft.salesM245TG}
            onChange={(next) => setDraft({ ...draft, salesM245TG: next })}
          />
          <TierEditor
            title="Per Divisi (5/6/8/16) — TO Retail"
            tiers={draft.divTR}
            onChange={(next) => setDraft({ ...draft, divTR: next })}
          />
          <TierEditor
            title="Per Divisi (5/6/8/16) — TO Grosir"
            tiers={draft.divTG}
            onChange={(next) => setDraft({ ...draft, divTG: next })}
          />
          <TierEditor
            title="Effective Call — TO Retail"
            tiers={draft.ecTR}
            onChange={(next) => setDraft({ ...draft, ecTR: next })}
          />
          <TierEditor
            title="Effective Call — TO Grosir"
            tiers={draft.ecTG}
            onChange={(next) => setDraft({ ...draft, ecTG: next })}
          />
          <div className="md:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 flex flex-wrap items-center gap-4 text-xs">
            <span className="font-bold text-emerald-900">Insentif VIR:</span>
            <label className="flex items-center gap-2">
              <span className="text-slate-600">Minimal VIR (%)</span>
              <input
                type="number"
                step="0.1"
                value={draft.virMinPct}
                onChange={(e) =>
                  setDraft({ ...draft, virMinPct: Number(e.target.value) || 0 })
                }
                className="w-20 h-8 rounded-lg border border-emerald-300 bg-white px-2 text-right font-mono"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-slate-600">Nominal (Rp)</span>
              <input
                type="number"
                value={draft.virAmount}
                onChange={(e) =>
                  setDraft({ ...draft, virAmount: Number(e.target.value) || 0 })
                }
                className="w-32 h-8 rounded-lg border border-emerald-300 bg-white px-2 text-right font-mono"
              />
            </label>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-dark px-4 py-2 text-xs font-bold text-white"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Menyimpan..." : "Simpan Ketentuan"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PromoPcodeModal({
  promoColumns,
  products,
  onClose,
  onSave,
}: {
  promoColumns: PromoColumnConfig[];
  products: ProductMeta[];
  onClose: () => void;
  onSave: (next: PromoColumnConfig[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState<PromoColumnConfig[]>(() =>
    JSON.parse(JSON.stringify(promoColumns))
  );
  const [saving, setSaving] = useState(false);

  function addColumn() {
    setDraft((prev) => [
      ...prev,
      {
        id: `promo_${Date.now()}`,
        label: "OA Promo Baru",
        pcodes: [],
      },
    ]);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Setting Kolom Promo OA Detail (by Pcode)
            </h3>
            <p className="text-xs text-slate-500">
              Pilih atau ketik kode Pcode (pisahkan dengan koma jika lebih dari 1)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5 space-y-3">
          {draft.map((col, idx) => (
            <div
              key={col.id}
              className="rounded-xl border border-slate-200 p-3.5 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  value={col.label}
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = { ...col, label: e.target.value };
                    setDraft(next);
                  }}
                  placeholder="Nama Kolom (mis. OA TSJ)"
                  className="flex-1 h-8 rounded-lg border border-slate-200 px-3 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => setDraft(draft.filter((_, i) => i !== idx))}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={col.pcodes.join(", ")}
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = {
                      ...col,
                      pcodes: e.target.value
                        .split(",")
                        .map((x) => x.trim())
                        .filter(Boolean),
                    };
                    setDraft(next);
                  }}
                  placeholder="Pcode dipisah koma (mis. 410868, 410869)"
                  className="flex-1 h-8 rounded-lg border border-slate-200 px-3 text-xs font-mono"
                />
                <select
                  value=""
                  onChange={(e) => {
                    const pc = e.target.value;
                    if (!pc) return;
                    const next = [...draft];
                    const merged = Array.from(new Set([...col.pcodes, pc]));
                    next[idx] = { ...col, pcodes: merged };
                    setDraft(next);
                  }}
                  className="sm:w-64 h-8 rounded-lg border border-slate-200 px-2 text-[11px] bg-slate-50"
                >
                  <option value="">+ Pilih dari katalog LBP...</option>
                  {products.map((p) => (
                    <option key={p.pcode} value={p.pcode}>
                      {p.pcode} — {p.namaProduk}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addColumn}
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-300 text-xs font-bold text-blue-600 flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Tambah Kolom Promo Baru
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-dark px-4 py-2 text-xs font-bold text-white"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Menyimpan..." : "Simpan Kolom Promo"}
          </button>
        </div>
      </div>
    </div>
  );
}
