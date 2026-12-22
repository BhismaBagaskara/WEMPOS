import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSession();
  if (user) {
    if (user.role === "SUPERVISOR") {
      redirect("/supervisor");
    }
    redirect("/salesman");
  }
  return <LoginForm />;
}
