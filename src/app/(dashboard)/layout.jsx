import { redirect } from "next/navigation";

import {
  getCurrentUser,
} from "@/server/modules/auth/session";

import DashboardShell from "@/components/layout/DashboardShell";

export default async function DashboardLayout({
  children,
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <DashboardShell user={user}>
      {children}
    </DashboardShell>
  );
}