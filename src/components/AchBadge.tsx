"use client";

import React from "react";

export default function AchBadge({
  pct,
  decimals = 1,
}: {
  pct: number;
  decimals?: number;
}) {
  const safe = Number.isFinite(pct) ? pct : 0;
  let cls = "bg-rose-500 text-white";
  if (safe >= 100) cls = "bg-emerald-500 text-white";
  else if (safe >= 85) cls = "bg-amber-500 text-white";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${cls}`}
    >
      {safe.toFixed(decimals)}%
    </span>
  );
}
