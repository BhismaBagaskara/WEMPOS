"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, TrendingUp, ShieldCheck, AlertCircle } from "lucide-react";

export default function LoginForm() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }
      if (data.user?.role === "SUPERVISOR") {
        router.push("/supervisor");
      } else {
        router.push("/salesman");
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
      setLoading(false);
    }
  }

  function quickFill(id: string) {
    setEmployeeId(id);
    setPassword(id);
    setError(null);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#F4F6FA] via-white to-[#FEEBEC]/40">
      <div className="w-full max-w-[420px]">
        <div className="bg-white rounded-3xl shadow-card border border-slate-100 p-7 sm:p-9">
          {/* Logo Header inspired by FieldCommander */}
          <div className="flex items-center gap-3 mb-7">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 via-blue-500 to-brand-red p-[2px] shadow-sm">
              <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-brand-red" strokeWidth={2.4} />
              </div>
            </div>
            <div>
              <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                Wem<span className="text-brand-red">Pos</span>
              </span>
              <p className="text-[11px] font-medium text-slate-500 -mt-0.5">
                Web Monitoring Performa Salesman
              </p>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Please enter your account details to continue
          </p>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="employeeId"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Employee ID
              </label>
              <input
                id="employeeId"
                type="text"
                autoComplete="username"
                placeholder="Enter your NIK or Kode Sales"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-red focus:ring-2 focus:ring-brand-red/15 outline-none transition"
                required
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPwd ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Same as Employee ID"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-red focus:ring-2 focus:ring-brand-red/15 outline-none transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600"
                >
                  {showPwd ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-xl bg-brand-red hover:bg-brand-red-dark active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-brand-red/25 transition disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Quick Demo Account Pills */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
              Quick Fill Account
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => quickFill("148103")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200/80 px-2.5 py-1.5 text-xs font-semibold text-brand-red transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                SPV: 148103
              </button>
              <button
                type="button"
                onClick={() => quickFill("739004")}
                className="rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200/80 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition"
              >
                TR: 739004
              </button>
              <button
                type="button"
                onClick={() => quickFill("739027")}
                className="rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition"
              >
                TG: 739027
              </button>
            </div>
          </div>

          <div className="mt-6 text-center space-y-2.5">
            <p className="text-[11px] text-slate-400">
              © Antonius Anetha Bhisma Bagaskara - 2026
            </p>
            <div className="inline-flex items-center justify-center w-full py-2 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] font-bold text-blue-700 tracking-wide">
              VERSION 26.12.01
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
