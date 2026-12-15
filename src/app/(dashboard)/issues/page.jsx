import { redirect } from "next/navigation";

import { FiClipboard } from "react-icons/fi";

import { getCurrentUser } from "@/server/modules/auth/session";

import CreateIssueDialog from "@/features/issues/components/CreateIssueDialog";

export const metadata = {
  title: "Issues | IssueFlow",
};

export default async function IssuesPage() {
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

      <div className="rounded-card border border-border bg-surface p-8">

        <div className="flex flex-col items-center py-8 text-center">

          <div className="mb-4 flex size-14 items-center justify-center rounded-panel bg-surface-secondary text-text-secondary">
            <FiClipboard
              size={28}
              aria-hidden="true"
            />
          </div>

          <h2 className="text-component-title text-text-primary">
            Your issue workspace
          </h2>

          <p className="mt-2 max-w-sm text-body text-text-secondary">
            Create issues to organize and track your software tasks.
          </p>

        </div>

      </div>

    </section>
  );
}