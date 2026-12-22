"use client";

import React, { useMemo, useState, useRef, useEffect } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Filter,
  Search,
  X,
  Download,
  Check,
} from "lucide-react";

export interface ExcelColumn<T> {
  key: string;
  label: string;
  group?: string;
  align?: "left" | "right" | "center";
  minWidth?: number;
  stickyLeft?: boolean;
  accessor: (row: T) => string | number;
  render?: (row: T) => React.ReactNode;
  formatFilterValue?: (val: string) => string;
  isNumeric?: boolean;
  footer?: (filteredRows: T[]) => React.ReactNode;
}

interface ExcelTableProps<T> {
  data: T[];
  columns: ExcelColumn<T>[];
  rowKey: (row: T, index: number) => string;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  emptyMessage?: string;
  pageSize?: number;
  compact?: boolean;
  showSearch?: boolean;
  showExport?: boolean;
  exportFileName?: string;
  onRowClick?: (row: T) => void;
  maxHeightClass?: string;
  tableId?: string;
}

interface ActiveFilterState {
  selected: Set<string>;
}

export default function ExcelTable<T>({
  data,
  columns,
  rowKey,
  title,
  subtitle,
  headerRight,
  emptyMessage = "Tidak ada data yang cocok dengan filter.",
  pageSize = 50,
  compact = false,
  showSearch = true,
  showExport = true,
  exportFileName = "wempos-export.csv",
  onRowClick,
  maxHeightClass = "max-h-[600px]",
}: ExcelTableProps<T>) {
  const [globalSearch, setGlobalSearch] = useState("");
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [filters, setFilters] = useState<Record<string, ActiveFilterState>>({});
  const [openFilterKey, setOpenFilterKey] = useState<string | null>(null);
  const [filterSearch, setFilterSearch] = useState("");
  const [draftSelected, setDraftSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setOpenFilterKey(null);
      }
    }
    if (openFilterKey) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [openFilterKey]);

  const toFilterKey = (col: ExcelColumn<T>, row: T): string => {
    const raw = col.accessor(row);
    return raw === null || raw === undefined || raw === ""
      ? "(Kosong)"
      : String(raw);
  };

  // Unique values per column (from full data so user can always uncheck/recheck)
  const uniqueValuesByCol = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const col of columns) {
      const s = new Set<string>();
      for (const row of data) {
        s.add(toFilterKey(col, row));
      }
      const arr = Array.from(s);
      if (col.isNumeric) {
        arr.sort((a, b) => Number(a) - Number(b));
      } else {
        arr.sort((a, b) => a.localeCompare(b, "id"));
      }
      map[col.key] = arr;
    }
    return map;
  }, [data, columns]);

  const filteredData = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    let result = data.filter((row) => {
      // Column filters
      for (const [key, fState] of Object.entries(filters)) {
        const col = columns.find((c) => c.key === key);
        if (!col) continue;
        if (!fState.selected.has(toFilterKey(col, row))) {
          return false;
        }
      }
      // Global search
      if (q) {
        let hit = false;
        for (const col of columns) {
          const val = String(col.accessor(row) ?? "").toLowerCase();
          if (val.includes(q)) {
            hit = true;
            break;
          }
        }
        if (!hit) return false;
      }
      return true;
    });

    if (sortCol) {
      const col = columns.find((c) => c.key === sortCol);
      if (col) {
        result = [...result].sort((a, b) => {
          const va = col.accessor(a);
          const vb = col.accessor(b);
          let cmp = 0;
          if (col.isNumeric || (typeof va === "number" && typeof vb === "number")) {
            cmp = Number(va) - Number(vb);
          } else {
            cmp = String(va).localeCompare(String(vb), "id", { numeric: true });
          }
          return sortDir === "asc" ? cmp : -cmp;
        });
      }
    }
    return result;
  }, [data, columns, filters, globalSearch, sortCol, sortDir]);

  useEffect(() => {
    setPage(1);
  }, [globalSearch, filters, sortCol, sortDir]);

  const activeFilterCount = Object.keys(filters).length;
  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, page, pageSize]);

  const hasFooter = columns.some((c) => typeof c.footer === "function");

  // Group headers (optional)
  const hasGroups = columns.some((c) => Boolean(c.group));
  const groupSpans = useMemo(() => {
    if (!hasGroups) return [];
    const spans: Array<{ label: string; colSpan: number }> = [];
    for (const c of columns) {
      const label = c.group ?? "";
      const prev = spans[spans.length - 1];
      if (prev && prev.label === label) {
        prev.colSpan++;
      } else {
        spans.push({ label, colSpan: 1 });
      }
    }
    return spans;
  }, [columns, hasGroups]);

  function openFilter(colKey: string) {
    if (openFilterKey === colKey) {
      setOpenFilterKey(null);
      return;
    }
    const existing = filters[colKey];
    const allVals = uniqueValuesByCol[colKey] ?? [];
    setDraftSelected(existing ? new Set(existing.selected) : new Set(allVals));
    setFilterSearch("");
    setOpenFilterKey(colKey);
  }

  function applyFilter(colKey: string) {
    const allVals = uniqueValuesByCol[colKey] ?? [];
    if (draftSelected.size >= allVals.length || draftSelected.size === 0) {
      const next = { ...filters };
      if (draftSelected.size === 0) {
        next[colKey] = { selected: new Set() };
      } else {
        delete next[colKey];
      }
      setFilters(next);
    } else {
      setFilters({
        ...filters,
        [colKey]: { selected: new Set(draftSelected) },
      });
    }
    setOpenFilterKey(null);
  }

  function clearColumnFilter(colKey: string) {
    const next = { ...filters };
    delete next[colKey];
    setFilters(next);
    setOpenFilterKey(null);
  }

  function resetAllFilters() {
    setFilters({});
    setGlobalSearch("");
    setSortCol(null);
  }

  function toggleSort(colKey: string) {
    if (sortCol === colKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(colKey);
      setSortDir("asc");
    }
  }

  function exportCsv() {
    const esc = (v: unknown) => {
      const s = String(v ?? "");
      if (s.includes(",") || s.includes('"') || s.includes("\n")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const header = columns.map((c) => esc(c.label)).join(",");
    const lines = filteredData.map((row) =>
      columns.map((c) => esc(c.accessor(row))).join(",")
    );
    const blob = new Blob([`\uFEFF${header}\n${lines.join("\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  const padCell = compact ? "px-2.5 py-1.5" : "px-3 py-2.5";

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
      {/* Toolbar */}
      {(title || showSearch || headerRight || showExport) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {showSearch && (
              <div className="relative flex-1 sm:flex-initial min-w-[170px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari di semua kolom..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-full sm:w-52 h-8.5 py-1.5 pl-8 pr-7 rounded-xl border border-slate-200 bg-slate-50/70 text-xs focus:bg-white focus:border-brand-blue focus:ring-2 focus:ring-blue-500/15 outline-none transition"
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            {(activeFilterCount > 0 || globalSearch) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition"
              >
                <X className="w-3 h-3" />
                Reset ({activeFilterCount})
              </button>
            )}
            {showExport && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>
            )}
            {headerRight}
          </div>
        </div>
      )}

      {/* Scrollable Table Wrapper */}
      <div className={`excel-table-wrap relative ${maxHeightClass} overflow-y-auto`}>
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-20">
            {hasGroups && (
              <tr className="bg-slate-800 text-white">
                {groupSpans.map((sp, i) => (
                  <th
                    key={i}
                    colSpan={sp.colSpan}
                    className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-center border-r border-slate-700 last:border-r-0"
                  >
                    {sp.label}
                  </th>
                ))}
              </tr>
            )}
            <tr className="bg-brand-red text-white">
              {columns.map((col, colIdx) => {
                const isFiltered = Boolean(filters[col.key]);
                const isSorted = sortCol === col.key;
                const isOpen = openFilterKey === col.key;
                const allVals = uniqueValuesByCol[col.key] ?? [];
                const visibleVals = allVals.filter((v) => {
                  const lbl = col.formatFilterValue
                    ? col.formatFilterValue(v)
                    : v;
                  return lbl.toLowerCase().includes(filterSearch.toLowerCase());
                });
                const isRightEdge = colIdx >= columns.length - 2;

                return (
                  <th
                    key={col.key}
                    style={{ minWidth: col.minWidth }}
                    className={`relative select-none border-r border-red-400/40 last:border-r-0 font-semibold whitespace-nowrap ${padCell} ${
                      col.stickyLeft
                        ? "sticky left-0 z-30 bg-brand-red shadow-[1px_0_0_rgba(255,255,255,0.2)]"
                        : ""
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1 ${
                        col.align === "right"
                          ? "justify-end"
                          : col.align === "center"
                          ? "justify-center"
                          : "justify-between"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:opacity-90 text-left"
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="w-3 h-3 shrink-0" />
                          ) : (
                            <ArrowDown className="w-3 h-3 shrink-0" />
                          )
                        ) : (
                          <ArrowUpDown className="w-2.5 h-2.5 opacity-60 shrink-0" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openFilter(col.key);
                        }}
                        title={`Filter ${col.label}`}
                        className={`p-0.5 rounded transition shrink-0 ${
                          isFiltered
                            ? "bg-white text-brand-red"
                            : "hover:bg-white/20 text-white/85"
                        }`}
                      >
                        <Filter className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Excel-like Filter Popover */}
                    {isOpen && (
                      <div
                        ref={popoverRef}
                        onClick={(e) => e.stopPropagation()}
                        className={`absolute top-full mt-1 z-50 w-64 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 p-2.5 text-left font-normal ${
                          isRightEdge ? "right-0" : "left-0"
                        }`}
                      >
                        <div className="flex gap-1 mb-2 pb-2 border-b border-slate-100">
                          <button
                            type="button"
                            onClick={() => {
                              setSortCol(col.key);
                              setSortDir("asc");
                              setOpenFilterKey(null);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 py-1 text-[11px] font-semibold text-slate-700"
                          >
                            <ArrowUp className="w-3 h-3" /> A→Z
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortCol(col.key);
                              setSortDir("desc");
                              setOpenFilterKey(null);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 py-1 text-[11px] font-semibold text-slate-700"
                          >
                            <ArrowDown className="w-3 h-3" /> Z→A
                          </button>
                        </div>

                        <div className="relative mb-2">
                          <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Cari nilai..."
                            value={filterSearch}
                            onChange={(e) => setFilterSearch(e.target.value)}
                            className="w-full h-7 pl-7 pr-2 rounded-lg border border-slate-200 text-[11px] outline-none focus:border-brand-blue"
                            autoFocus
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] mb-1.5 px-1">
                          <button
                            type="button"
                            onClick={() =>
                              setDraftSelected(new Set(visibleVals))
                            }
                            className="text-brand-blue font-semibold hover:underline"
                          >
                            Pilih Semua
                          </button>
                          <button
                            type="button"
                            onClick={() => setDraftSelected(new Set())}
                            className="text-slate-500 hover:underline"
                          >
                            Kosongkan
                          </button>
                        </div>

                        <div className="max-h-44 overflow-y-auto space-y-0.5 pr-1">
                          {visibleVals.slice(0, 200).map((val) => {
                            const checked = draftSelected.has(val);
                            const labelText = col.formatFilterValue
                              ? col.formatFilterValue(val)
                              : val;
                            return (
                              <label
                                key={val}
                                className="flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-slate-50 cursor-pointer text-[11px]"
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? "bg-brand-blue border-brand-blue text-white"
                                      : "border-slate-300 bg-white"
                                  }`}
                                >
                                  {checked && <Check className="w-2.5 h-2.5" />}
                                </span>
                                <input
                                  type="checkbox"
                                  className="sr-only"
                                  checked={checked}
                                  onChange={() => {
                                    const next = new Set(draftSelected);
                                    if (next.has(val)) next.delete(val);
                                    else next.add(val);
                                    setDraftSelected(next);
                                  }}
                                />
                                <span className="truncate">{labelText}</span>
                              </label>
                            );
                          })}
                          {visibleVals.length > 200 && (
                            <p className="text-[10px] text-slate-400 px-1.5 py-1">
                              +{visibleVals.length - 200} nilai lainnya (ketik
                              untuk mencari)
                            </p>
                          )}
                          {visibleVals.length === 0 && (
                            <p className="text-[11px] text-slate-400 px-1.5 py-2 text-center">
                              Nilai tidak ditemukan
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1.5 mt-2.5 pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => clearColumnFilter(col.key)}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFilter(col.key)}
                            className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-brand-red text-white hover:bg-brand-red-dark"
                          >
                            Terapkan
                          </button>
                        </div>
                      </div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {pagedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-10 text-center text-slate-400 text-xs"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pagedRows.map((row, idx) => (
                <tr
                  key={rowKey(row, idx)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors ${
                    idx % 2 === 1 ? "bg-slate-50/40" : "bg-white"
                  } ${
                    onRowClick
                      ? "hover:bg-blue-50/60 cursor-pointer"
                      : "hover:bg-slate-50"
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`whitespace-nowrap border-r border-slate-100 last:border-r-0 ${padCell} ${
                        col.align === "right"
                          ? "text-right tabular-nums"
                          : col.align === "center"
                          ? "text-center"
                          : "text-left"
                      } ${
                        col.stickyLeft
                          ? `sticky left-0 z-10 shadow-[1px_0_0_rgba(226,232,240,0.9)] ${
                              idx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white"
                            }`
                          : ""
                      }`}
                    >
                      {col.render
                        ? col.render(row)
                        : String(col.accessor(row) ?? "-")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>

          {hasFooter && filteredData.length > 0 && (
            <tfoot className="sticky bottom-0 z-10 bg-slate-900 text-white font-bold">
              <tr>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`whitespace-nowrap border-r border-slate-700 last:border-r-0 ${padCell} ${
                      col.align === "right"
                        ? "text-right tabular-nums"
                        : col.align === "center"
                        ? "text-center"
                        : "text-left"
                    } ${
                      col.stickyLeft
                        ? "sticky left-0 z-20 bg-slate-900"
                        : ""
                    }`}
                  >
                    {col.footer ? col.footer(filteredData) : ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Footer Info & Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 text-[11px] text-slate-500">
        <span>
          Menampilkan{" "}
          <strong className="text-slate-700">{pagedRows.length}</strong> dari{" "}
          <strong className="text-slate-700">
            {filteredData.length.toLocaleString("en-US")}
          </strong>{" "}
          baris
          {filteredData.length !== data.length && (
            <span> (total {data.length.toLocaleString("en-US")})</span>
          )}
        </span>
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold disabled:opacity-40 hover:bg-slate-50"
            >
              Prev
            </button>
            <span className="px-2 font-semibold text-slate-700">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
