import { FiChevronDown } from "react-icons/fi";

export default function Select({
  children,
  invalid = false,
  disabled = false,
  className = "",
  ref,
  ...props
}) {
  return (
    <div className="relative w-full">

      <select
        {...props}
        ref={ref}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={`
          h-11 w-full appearance-none
          rounded-control border
          bg-surface pl-3 pr-10
          text-body text-text-primary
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
      >
        {children}
      </select>

      <FiChevronDown
        size={18}
        aria-hidden="true"
        className="
          pointer-events-none
          absolute right-3 top-1/2
          -translate-y-1/2
          text-text-secondary
        "
      />

    </div>
  );
}