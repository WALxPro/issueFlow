"use client";

import { FiAlertTriangle } from "react-icons/fi";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";

import {
  useDeleteIssue,
} from "@/features/issues/hooks/useDeleteIssue";

export default function DeleteIssueDialog({
  issue,
  onClose,
  onSuccess,
}) {
  const {
    mutateAsync,
    isPending,
    error,
    reset,
  } = useDeleteIssue();

  async function handleDelete() {
    if (isPending) {
      return;
    }

    reset();

    try {
      await mutateAsync(issue.id);
    } catch {
      return;
    }

    onSuccess();
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      size="sm"
      dismissible={!isPending}
    >
      <Modal.Header>
        <Modal.Title>
          Delete Issue
        </Modal.Title>

        <Modal.Close />
      </Modal.Header>

      <Modal.Body>
        <div className="space-y-4">

          {error && (
            <Alert variant="error">
              {error.message ||
                "Unable to delete issue."}
            </Alert>
          )}

          <div className="flex items-start gap-3">

            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
              <FiAlertTriangle
                size={22}
                aria-hidden="true"
              />
            </div>

            <div className="min-w-0 space-y-2">

              <p className="text-body text-text-primary">
                Are you sure you want to delete
                {" "}
                <strong className="wrap-anywhere">
                  {issue.title}
                </strong>
                ?
              </p>

              <p className="text-caption text-text-secondary">
                This action cannot be undone.
                The issue will be permanently removed.
              </p>

            </div>

          </div>

        </div>
      </Modal.Body>

      <Modal.Footer>

        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={onClose}
          autoFocus
        >
          Cancel
        </Button>

        <Button
          type="button"
          variant="danger"
          isLoading={isPending}
          onClick={handleDelete}
        >
          {isPending
            ? "Deleting..."
            : "Delete Issue"}
        </Button>

      </Modal.Footer>
    </Modal>
  );
}