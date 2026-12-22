import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SupervisorDashboard from "@/components/SupervisorDashboard";

export const dynamic = "force-dynamic";

export default async function SupervisorPage() {
  const user = await getSession();
  if (!user) {
    redirect("/");
  }
  if (user.role !== "SUPERVISOR") {
    redirect("/salesman");
  }
  return <SupervisorDashboard />;
}
