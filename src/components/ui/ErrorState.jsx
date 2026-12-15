import { FiRefreshCw } from "react-icons/fi";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";

export default function ErrorState({
  message = "Something went wrong.",
  onRetry,
  isRetrying = false,
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-10">

      <div className="w-full max-w-md">
        <Alert variant="error">
          {message}
        </Alert>
      </div>

      {onRetry && (
        <Button
          type="button"
          variant="secondary"
          isLoading={isRetrying}
          onClick={onRetry}
        >
          {!isRetrying && (
            <FiRefreshCw
              size={16}
              aria-hidden="true"
            />
          )}

          Retry
        </Button>
      )}

    </div>
  );
}