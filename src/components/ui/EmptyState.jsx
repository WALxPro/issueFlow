import { FiInbox } from "react-icons/fi";

export default function EmptyState({
  title = "No records found",
  description,
  icon: Icon = FiInbox,
  children,
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">

      <div className="mb-4 flex size-14 items-center justify-center rounded-panel bg-surface-secondary text-text-secondary">
        <Icon
          size={28}
          aria-hidden="true"
        />
      </div>

      <h2 className="text-component-title text-text-primary">
        {title}
      </h2>

      {description && (
        <p className="mt-2 max-w-sm text-body text-text-secondary">
          {description}
        </p>
      )}

      {children && (
        <div className="mt-5">
          {children}
        </div>
      )}

    </div>
  );
}