import { FiLayers } from "react-icons/fi";

import LogoutButton from "@/features/auth/components/LogoutButton";

export default function Header({ user }) {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">

      <div className="flex items-center gap-3">

        <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground">
          <FiLayers
            size={20}
            aria-hidden="true"
          />
        </div>

        <span className="text-lg font-bold text-text-primary">
          IssueFlow
        </span>

      </div>

      <div className="flex min-w-0 items-center gap-3">

        <div className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary sm:flex">
          {initials}
        </div>

        <div className="hidden min-w-0 sm:block">

          <p className="truncate text-label text-text-primary">
            {user.name}
          </p>

          <p className="truncate text-caption text-text-secondary">
            {user.email}
          </p>

        </div>

        <LogoutButton />

      </div>

    </header>
  );
}