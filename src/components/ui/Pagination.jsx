import {
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

import Button from "@/components/ui/Button";

export default function Pagination({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  disabled = false,
  itemLabel = "records",
}) {
  if (total === 0) {
    return null;
  }

  const isOutOfRange = page > totalPages;

  const start = (page - 1) * limit + 1;

  const end = Math.min(page * limit, total);

  return (
    <nav
      aria-label="Pagination"
      className="
        flex flex-col gap-3
        border-t border-border
        px-5 py-4
        sm:flex-row sm:items-center
        sm:justify-between
      "
    >
      <p className="text-caption text-text-secondary">
        {isOutOfRange
          ? `No ${itemLabel} on this page`
          : `Showing ${start}–${end} of ${total} ${itemLabel}`}
      </p>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() =>
            onPageChange(
              Math.min(page - 1, totalPages)
            )
          }
        >
          <FiChevronLeft
            size={16}
            aria-hidden="true"
          />

          Previous
        </Button>

        <span className="whitespace-nowrap text-caption text-text-secondary">
          Page {page} of {totalPages}
        </span>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next

          <FiChevronRight
            size={16}
            aria-hidden="true"
          />
        </Button>
      </div>
    </nav>
  );
}