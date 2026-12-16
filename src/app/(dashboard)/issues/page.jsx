import { Suspense } from "react";
import { redirect } from "next/navigation";

import {
  getCurrentUser,
} from "@/server/modules/auth/session";

import CreateIssueDialog from "@/features/issues/components/CreateIssueDialog";
import IssueList from "@/features/issues/components/IssueList";

import LoadingState from "@/components/ui/LoadingState";

export const metadata = {
  title: "Issues | IssueFlow",
};

async function IssuesContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <section className="space-y-6">

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

        <div>
          <h1 className="text-page-title text-text-primary">
            Issues
          </h1>

          <p className="mt-1 text-body text-text-secondary">
            Manage and track your software issues.
          </p>
        </div>

        <CreateIssueDialog />

      </div>

      <Suspense
        fallback={
          <LoadingState message="Loading issues..." />
        }
      >
        <IssueList />
      </Suspense>

    </section>
  );
}

export default function IssuesPage() {
  return (
    <Suspense
      fallback={
        <LoadingState message="Loading workspace..." />
      }
    >
      <IssuesContent />
    </Suspense>
  );
}