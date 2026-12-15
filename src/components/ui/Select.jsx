
import { FiChevronDown } from "react-icons/fi";

export default function Select({
  options = [],
  placeholder = "Select an option",
  error = false,
  size = "md",
  className = "",
  ...props
}) {
  const sizes = {
    sm: "h-8 text-xs",
    md: "h-10 text-sm",
    lg: "h-12 text-base",
  };

  return (
    <div className="relative w-full">
      <select
        defaultValue=""
        aria-invalid={error || undefined}
        className={`
          w-full appearance-none rounded-lg border bg-surface
          px-3 pr-10 text-text-primary
          outline-none transition-colors
          focus:border-primary focus:ring-2 focus:ring-primary/10
          disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:opacity-60
          ${error ? "border-danger focus:border-danger focus:ring-danger/10" : "border-border"}
          ${sizes[size] ?? sizes.md}
          ${className}
        `}
        {...props}
      >
        <option value="" disabled>
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>

      <FiChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
      />
    </div>
  );
}
