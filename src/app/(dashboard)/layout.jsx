import { Suspense } from "react";
import { redirect } from "next/navigation";

import {
  getCurrentUser,
} from "@/server/modules/auth/session";

import DashboardShell from "@/components/layout/DashboardShell";
import LoadingState from "@/components/ui/LoadingState";

async function ProtectedDashboard({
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

export default function DashboardLayout({
  children,
}) {
  return (
    <Suspense
      fallback={
        <LoadingState message="Loading dashboard..." />
      }
    >
      <ProtectedDashboard>
        {children}
      </ProtectedDashboard>
    </Suspense>
  );
}