"use client";

import { FiLogOut } from "react-icons/fi";

import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";

import { useLogout } from "@/features/auth/hooks/useLogout";

export default function LogoutButton() {
  const {
    mutate,
    isPending,
    error,
  } = useLogout();

  return (
    <div className="relative">

      <Button
        type="button"
        variant="secondary"
        size="sm"
        isLoading={isPending}
        onClick={() => mutate()}
      >
        {!isPending && (
          <FiLogOut
            size={16}
            aria-hidden="true"
          />
        )}

        {isPending ? "Logging out..." : "Logout"}
      </Button>

      {error && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64">
          <Alert variant="error">
            {error.message}
          </Alert>
        </div>
      )}

    </div>
  );
}