import { FiSearch } from "react-icons/fi";

import Input from "@/components/ui/Input";

export default function SearchInput({
  className = "",
  placeholder = "Search...",
  "aria-label": ariaLabel = "Search",
  ...props
}) {
  return (
    <div className="relative w-full">
      <FiSearch
        size={18}
        aria-hidden="true"
        className="
          pointer-events-none
          absolute left-3 top-1/2
          -translate-y-1/2
          text-text-secondary
        "
      />

      <Input
        {...props}
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        className={`pl-10 ${className}`}
      />
    </div>
  );
}