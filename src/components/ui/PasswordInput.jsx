"use client";

import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

import Input from "@/components/ui/Input";

export default function PasswordInput({
  disabled = false,
  className = "",
  ...props
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        disabled={disabled}
        className={`pr-11 ${className}`}
      />

      <button
        type="button"
        disabled={disabled}
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((value) => !value)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-control text-text-secondary hover:text-text-primary disabled:opacity-60"
      >
        {visible ? (
          <FiEyeOff size={18} aria-hidden="true" />
        ) : (
          <FiEye size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}