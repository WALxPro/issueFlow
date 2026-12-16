"use client";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";

import EditIssueForm from "@/features/issues/components/EditIssueForm";

import {
  useIssue,
} from "@/features/issues/hooks/useIssue";

export default function EditIssueDialog({
  issueId,
  onClose,
  onSuccess,
}) {
  const {
    data,
    error,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useIssue(issueId);

  const issue = data?.issue;

  if (issue) {
    return (
      <EditIssueForm
        key={issue.id}
        issue={issue}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      size="md"
    >
      <Modal.Header>
        <Modal.Title>
          Edit Issue
        </Modal.Title>

        <Modal.Close />
      </Modal.Header>

      <Modal.Body>
        {isPending ? (
          <LoadingState message="Loading issue..." />
        ) : (
          <ErrorState
            message={
              isError
                ? error?.message ??
                  "Unable to load issue."
                : "Issue details are unavailable."
            }
            onRetry={() => refetch()}
            isRetrying={isFetching}
          />
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
        >
          Cancel
        </Button>
      </Modal.Footer>
    </Modal>
  );
}