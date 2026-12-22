import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SalesmanDashboard from "@/components/SalesmanDashboard";

export const dynamic = "force-dynamic";

export default async function SalesmanPage() {
  const user = await getSession();
  if (!user) {
    redirect("/");
  }
  if (user.role === "SUPERVISOR") {
    redirect("/supervisor");
  }
  return <SalesmanDashboard />;
}
