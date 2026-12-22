"use client";

import React from "react";

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}

export default function ProgressRing({
  percent,
  size = 76,
  strokeWidth = 7,
  color = "#2563EB",
  trackColor = "#E2E8F0",
  label,
}: ProgressRingProps) {
  const safePct = Number.isFinite(percent) ? Math.max(0, percent) : 0;
  const clamped = Math.min(100, safePct);
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span
        className="absolute font-bold tabular-nums leading-none text-center"
        style={{ color, fontSize: size >= 96 ? 18 : size >= 70 ? 14 : 11 }}
      >
        {label ?? `${Math.round(safePct)}%`}
      </span>
    </div>
  );
}
