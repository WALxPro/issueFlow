export default function FilterBar({
  children,
  className = "",
  "aria-label": ariaLabel = "Filters",
  ...props
}) {
  return (
    <div
      {...props}
      role="group"
      aria-label={ariaLabel}
      className={`
        flex flex-col gap-3
        border-b border-border
        p-4 sm:flex-row sm:items-center
        sm:flex-wrap
        ${className}
      `}
    >
      {children}
    </div>
  );
}