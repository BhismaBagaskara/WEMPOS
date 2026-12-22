"use client";

import React, { useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Save,
  CheckCircle2,
} from "lucide-react";
import type { MonitoringProgramItem, MonitoringStatus } from "@/lib/types";

const COLUMNS: Array<{
  id: MonitoringStatus;
  title: string;
  badgeCls: string;
  headerCls: string;
}> = [
  {
    id: "PLANNED",
    title: "Planned / Persiapan",
    badgeCls: "bg-slate-200 text-slate-700",
    headerCls: "border-t-slate-400",
  },
  {
    id: "ON_GOING",
    title: "On Going",
    badgeCls: "bg-blue-100 text-blue-700",
    headerCls: "border-t-blue-500",
  },
  {
    id: "CLOSING",
    title: "Closing / Final",
    badgeCls: "bg-emerald-100 text-emerald-700",
    headerCls: "border-t-emerald-500",
  },
];

function SortableProgramCard({
  item,
  onMoveStatus,
  onDelete,
  onUpdateActual,
}: {
  item: MonitoringProgramItem;
  onMoveStatus: (id: string, next: MonitoringStatus) => void;
  onDelete: (id: string) => void;
  onUpdateActual: (id: string, val: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const pct =
    item.targetValue > 0
      ? Math.min(100, Math.round((item.actualValue / item.targetValue) * 100))
      : 0;
  const order: MonitoringStatus[] = ["PLANNED", "ON_GOING", "CLOSING"];
  const idx = order.indexOf(item.status);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl bg-white border p-3.5 shadow-sm transition ${
        isDragging ? "border-brand-red shadow-xl ring-2 ring-red-200 z-50" : "border-slate-200"
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          title="Geser untuk mengurutkan prioritas"
          className="mt-0.5 p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">
              {item.title}
            </div>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 shrink-0"
              title="Hapus program"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">{item.subtitle}</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
              {item.channel}
            </span>
            {item.pcode && (
              <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-mono font-bold text-blue-700">
                Pcode {item.pcode}
              </span>
            )}
            {item.dueDate && (
              <span className="text-[10px] text-slate-400">{item.dueDate}</span>
            )}
          </div>

          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">
                Progres:{" "}
                <input
                  type="number"
                  value={item.actualValue}
                  onChange={(e) =>
                    onUpdateActual(item.id, Number(e.target.value) || 0)
                  }
                  className="w-16 rounded border border-slate-200 px-1.5 py-0.5 font-bold text-slate-800 text-right tabular-nums"
                />{" "}
                / {item.targetValue} {item.unit}
              </span>
              <span className="font-extrabold text-slate-800">{pct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  pct >= 100
                    ? "bg-emerald-500"
                    : pct >= 70
                    ? "bg-blue-500"
                    : "bg-amber-500"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => idx > 0 && onMoveStatus(item.id, order[idx - 1])}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 px-2 py-1 text-[10px] font-bold text-slate-700"
            >
              <ArrowLeft className="w-3 h-3" /> Mundur
            </button>
            <span className="text-[10px] text-slate-400 font-mono">
              #{item.priority}
            </span>
            <button
              type="button"
              disabled={idx === order.length - 1}
              onClick={() =>
                idx < order.length - 1 && onMoveStatus(item.id, order[idx + 1])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 px-2 py-1 text-[10px] font-bold text-slate-700"
            >
              Lanjut <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MonitoringBoard({
  initialItems,
  onSave,
}: {
  initialItems: MonitoringProgramItem[];
  onSave: (items: MonitoringProgramItem[]) => Promise<void>;
}) {
  const [items, setItems] = useState<MonitoringProgramItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState({
    title: "",
    subtitle: "",
    channel: "All TO/TOG",
    targetValue: 100,
    actualValue: 0,
    unit: "Outlet",
    pcode: "",
    dueDate: "31 Des 2026",
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const targetStatus = items[newIndex].status;
    const moved = arrayMove(items, oldIndex, newIndex).map((it, idx) => ({
      ...it,
      status: it.id === active.id ? targetStatus : it.status,
      priority: idx + 1,
    }));
    setItems(moved);
    setSavedFlag(false);
  }

  function moveStatus(id: string, next: MonitoringStatus) {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, status: next } : it))
    );
    setSavedFlag(false);
  }

  function deleteItem(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSavedFlag(false);
  }

  function updateActual(id: string, val: number) {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, actualValue: val } : it))
    );
    setSavedFlag(false);
  }

  function addProgram(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const newItem: MonitoringProgramItem = {
      id: `mon-${Date.now()}`,
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim() || "Program monitoring aktif",
      channel: draft.channel.trim() || "All TO/TOG",
      targetValue: Number(draft.targetValue) || 0,
      actualValue: Number(draft.actualValue) || 0,
      unit: draft.unit.trim() || "Outlet",
      status: "ON_GOING",
      priority: items.length + 1,
      pcode: draft.pcode.trim() || undefined,
      dueDate: draft.dueDate.trim() || undefined,
    };
    setItems((prev) => [newItem, ...prev]);
    setDraft({
      title: "",
      subtitle: "",
      channel: "All TO/TOG",
      targetValue: 100,
      actualValue: 0,
      unit: "Outlet",
      pcode: "",
      dueDate: "31 Des 2026",
    });
    setShowAdd(false);
    setSavedFlag(false);
  }

  async function saveChanges() {
    setSaving(true);
    try {
      await onSave(items);
      setSavedFlag(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 shadow-card px-4 py-3.5">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Monitoring Program (Drag & Drop Prioritas)
          </h3>
          <p className="text-xs text-slate-500">
            Seret ikon titik-titik untuk mengurutkan prioritas atau gunakan
            tombol untuk memindahkan status program
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Program
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={saveChanges}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red hover:bg-brand-red-dark px-3.5 py-2 text-xs font-bold text-white shadow-sm"
          >
            {savedFlag ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {saving ? "Menyimpan..." : savedFlag ? "Tersimpan" : "Simpan Board"}
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={addProgram}
          className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            placeholder="Judul program *"
            required
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <input
            placeholder="Deskripsi singkat"
            value={draft.subtitle}
            onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <input
            placeholder="Channel (mis. RT / SG)"
            value={draft.channel}
            onChange={(e) => setDraft({ ...draft, channel: e.target.value })}
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <input
            placeholder="Pcode (opsional)"
            value={draft.pcode}
            onChange={(e) => setDraft({ ...draft, pcode: e.target.value })}
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <input
            type="number"
            placeholder="Target"
            value={draft.targetValue}
            onChange={(e) =>
              setDraft({ ...draft, targetValue: Number(e.target.value) })
            }
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <input
            type="number"
            placeholder="Actual"
            value={draft.actualValue}
            onChange={(e) =>
              setDraft({ ...draft, actualValue: Number(e.target.value) })
            }
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <input
            placeholder="Satuan (Outlet / Carton / %)"
            value={draft.unit}
            onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
            className="h-9 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-blue"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 h-9 rounded-xl bg-slate-900 hover:bg-brand-red text-white text-xs font-bold"
            >
              Tambahkan
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="h-9 px-3 rounded-xl bg-slate-100 text-xs font-semibold text-slate-600"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {COLUMNS.map((col) => {
              const colItems = items.filter((i) => i.status === col.id);
              return (
                <div
                  key={col.id}
                  className={`rounded-2xl bg-slate-100/80 border border-slate-200/80 border-t-4 ${col.headerCls} p-3 space-y-3 min-h-[260px]`}
                >
                  <div className="flex items-center justify-between px-1">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      {col.title}
                    </h4>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${col.badgeCls}`}
                    >
                      {colItems.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {colItems.map((it) => (
                      <SortableProgramCard
                        key={it.id}
                        item={it}
                        onMoveStatus={moveStatus}
                        onDelete={deleteItem}
                        onUpdateActual={updateActual}
                      />
                    ))}
                    {colItems.length === 0 && (
                      <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-[11px] text-slate-400">
                        Belum ada program di kolom ini
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
