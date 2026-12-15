const variants = {
  neutral: "bg-surface-secondary text-text-secondary",

  success: "bg-green-100 text-green-800",

  warning: "bg-amber-100 text-amber-800",

  danger: "bg-red-100 text-red-800",

  info: "bg-blue-100 text-blue-800",
};

export default function Badge({
  children,
  variant = "neutral",
  className = "",
  ...props
}) {
  const selectedVariant = Object.hasOwn(variants, variant)
    ? variant
    : "neutral";

  return (
    <span
      {...props}
      data-variant={selectedVariant}
      className={`
        inline-flex items-center gap-1
        whitespace-nowrap rounded-full
        px-2.5 py-1
        text-caption font-medium
        ${variants[selectedVariant]}
        ${className}
      `}
    >
      {children}
    </span>
  );
}