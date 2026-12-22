"use client";

import React from "react";
import { Award } from "lucide-react";

export default function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center gap-0.5 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
        <Award className="w-3 h-3 text-amber-500" />
        #1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center gap-0.5 rounded-full bg-slate-100 border border-slate-300 px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
        <Award className="w-3 h-3 text-slate-500" />
        #2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center gap-0.5 rounded-full bg-orange-100 border border-orange-300 px-2 py-0.5 text-[11px] font-extrabold text-orange-800">
        <Award className="w-3 h-3 text-orange-500" />
        #3
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
      #{rank}
    </span>
  );
}
