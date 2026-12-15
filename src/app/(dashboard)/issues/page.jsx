import { FiClipboard } from "react-icons/fi";

import { redirect } from "next/navigation";

import {
  getCurrentUser,
} from "@/server/modules/auth/session";

export const metadata = {
  title: "Issues",
  description: "Manage and track your software issues.",
};

export default async function IssuesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <section>

      <div className="mb-8">
        <h1 className="text-page-title text-text-primary">
          Issues
        </h1>

        <p className="mt-2 text-body text-text-secondary">
          Manage and track your software issues.
        </p>
      </div>

      <div className="flex flex-col items-center rounded-card border border-border bg-surface px-6 py-16 text-center">

        <div className="mb-4 flex size-14 items-center justify-center rounded-panel bg-primary/10 text-primary">
          <FiClipboard size={26} aria-hidden="true" />
        </div>

        <h2 className="text-component-title text-text-primary">
          Your issue workspace
        </h2>

        <p className="mt-2 max-w-sm text-body text-text-secondary">
          Track, organize and resolve your issues
          in one place.
        </p>

      </div>

    </section>
  );
}