const variants = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover",

  secondary:
    "border border-border-strong bg-surface text-text-primary hover:bg-surface-secondary",

  danger:
    "bg-danger text-white hover:brightness-90",

  ghost:
    "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
};

const sizes = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  isLoading = false,
  disabled = false,
  className = "",
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={[
        "inline-flex items-center justify-center gap-2",
        "rounded-control font-medium transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      ].join(" ")}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}

      {children}
    </button>
  );
}