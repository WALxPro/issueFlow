export default function Input({
  type = "text",
  invalid = false,
  disabled = false,
  className = "",
  ref,
  ...props
}) {
  return (
    <input
      {...props}
      ref={ref}
      type={type}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      className={[
        "h-11 w-full rounded-control border",
        "bg-surface px-3 text-body text-text-primary",
        "placeholder:text-text-muted",
        "transition-colors",
        "focus:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-60",
        invalid ? "border-danger" : "border-border-strong",
        className,
      ].join(" ")}
    />
  );
}