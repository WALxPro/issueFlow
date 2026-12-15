import Link from "next/link";
import { FiClipboard } from "react-icons/fi";

export default function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-border bg-surface p-4 md:block">

      <p className="mb-3 px-3 text-caption font-semibold uppercase tracking-wider text-text-secondary">
        Workspace
      </p>

      <nav aria-label="Workspace navigation">

        <Link
          href="/issues"
          aria-current="page"
          className="flex items-center gap-3 rounded-control bg-primary/10 px-3 py-3 text-label text-primary"
        >
          <FiClipboard size={18} aria-hidden="true" />
          Issues
        </Link>

      </nav>

    </aside>
  );
}