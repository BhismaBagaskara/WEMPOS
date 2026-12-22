import { NextRequest, NextResponse } from "next/server";
import { getStoreSection } from "@/lib/db";
import { getSupervisorIds, setSessionCookie } from "@/lib/auth";
import type { SessionUser } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const employeeIdRaw = String(body?.employeeId ?? "").trim();
    const passwordRaw = String(body?.password ?? "").trim();

    if (!employeeIdRaw || !passwordRaw) {
      return NextResponse.json(
        { error: "Employee ID dan Password wajib diisi." },
        { status: 400 }
      );
    }

    const employeeIdUpper = employeeIdRaw.toUpperCase();
    const passwordUpper = passwordRaw.toUpperCase();

    if (employeeIdUpper !== passwordUpper) {
      return NextResponse.json(
        { error: "Password harus sama dengan Employee ID (Kode Sales / NIK)." },
        { status: 401 }
      );
    }

    const supervisorIds = getSupervisorIds();
    if (supervisorIds.includes(employeeIdUpper)) {
      const user: SessionUser = {
        employeeId: employeeIdUpper,
        name: "SS",
        role: "SUPERVISOR",
      };
      await setSessionCookie(user);
      return NextResponse.json({ user });
    }

    const salesmen = await getStoreSection("salesmen");
    const found = salesmen.find(
      (s) => s.kodeSales.toUpperCase() === employeeIdUpper
    );
    if (!found) {
      return NextResponse.json(
        {
          error:
            "Employee ID tidak terdaftar sebagai Salesman TO/TOG aktif atau Supervisor.",
        },
        { status: 401 }
      );
    }

    const user: SessionUser = {
      employeeId: found.kodeSales,
      name: found.namaSales,
      role: "SALESMAN",
      salesforce: found.salesforce,
      tipe: found.tipe,
    };
    await setSessionCookie(user);
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat proses login." },
      { status: 500 }
    );
  }
}
