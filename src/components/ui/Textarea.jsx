export default function Textarea({
  invalid = false,
  disabled = false,
  rows = 4,
  className = "",
  ref,
  ...props
}) {
  return (
    <textarea
      {...props}
      ref={ref}
      rows={rows}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      className={`
        block w-full resize-y
        rounded-control border
        bg-surface px-3 py-2
        text-body text-text-primary
        placeholder:text-text-muted
        transition-colors
        disabled:cursor-not-allowed
        disabled:opacity-60
        ${
          invalid
            ? "border-danger"
            : "border-border-strong"
        }
        ${className}
      `}
    />
  );
}