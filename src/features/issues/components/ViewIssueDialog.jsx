"use client";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";

import {
  IssueStatusBadge,
  IssuePriorityBadge,
} from "@/features/issues/components/IssueBadge";

import {
  useIssue,
} from "@/features/issues/hooks/useIssue";

import {
  formatDate,
} from "@/lib/format-date";

export default function ViewIssueDialog({
  issueId,
  onClose,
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

  function renderContent() {
    if (isPending) {
      return (
        <LoadingState message="Loading issue..." />
      );
    }

    if (isError) {
      return (
        <ErrorState
          message={
            error?.message ??
            "Unable to load issue."
          }
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      );
    }

    if (!issue) {
      return (
        <ErrorState
          message="Issue details are unavailable."
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      );
    }

    return (
      <div className="space-y-6">

        <div>
          <h3 className="wrap-anywhere text-component-title text-text-primary">
            {issue.title}
          </h3>

          <div className="mt-3 flex flex-wrap gap-2">
            <IssueStatusBadge
              status={issue.status}
            />

            <IssuePriorityBadge
              priority={issue.priority}
            />
          </div>
        </div>

        <div>
          <h4 className="mb-2 text-label text-text-primary">
            Description
          </h4>

          <p className="whitespace-pre-wrap wrap-anywhere text-body text-text-secondary">
            {issue.description ||
              "No description provided."}
          </p>
        </div>

        <dl className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">

          <div>
            <dt className="text-caption text-text-secondary">
              Created
            </dt>

            <dd className="mt-1 text-body text-text-primary">
              <time dateTime={issue.createdAt}>
                {formatDate(issue.createdAt)}
              </time>
            </dd>
          </div>

          <div>
            <dt className="text-caption text-text-secondary">
              Last updated
            </dt>

            <dd className="mt-1 text-body text-text-primary">
              <time dateTime={issue.updatedAt}>
                {formatDate(issue.updatedAt)}
              </time>
            </dd>
          </div>

        </dl>

      </div>
    );
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      size="lg"
    >
      <Modal.Header>
        <Modal.Title>
          Issue Details
        </Modal.Title>

        <Modal.Close />
      </Modal.Header>

      <Modal.Body>
        {renderContent()}
      </Modal.Body>

      <Modal.Footer>
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
        >
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
}