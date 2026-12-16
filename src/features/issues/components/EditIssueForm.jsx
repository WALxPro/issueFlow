"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";

import IssueFormFields from "@/features/issues/components/IssueFormFields";

import {
  updateIssueSchema,
} from "@/shared/schemas/issue.schema";

import {
  useUpdateIssue,
} from "@/features/issues/hooks/useUpdateIssue";

export default function EditIssueForm({
  issue,
  onClose,
  onSuccess,
}) {
  const {
    register,
    handleSubmit,

    formState: {
      errors,
      dirtyFields,
      isDirty,
      isSubmitting,
    },
  } = useForm({
    resolver: zodResolver(updateIssueSchema),

    mode: "onTouched",

    defaultValues: {
      title: issue.title,
      description: issue.description ?? "",
      status: issue.status,
      priority: issue.priority,
    },
  });

  const {
    mutateAsync,
    isPending,
    error,
    reset,
  } = useUpdateIssue();

  const busy = isPending || isSubmitting;

  async function onSubmit(data) {
    const changes = Object.fromEntries(
      Object.entries(data).filter(
        ([field]) => dirtyFields[field]
      )
    );

    if (Object.keys(changes).length === 0) {
      return;
    }

    reset();

    try {
      await mutateAsync({
        issueId: issue.id,
        data: changes,
      });
    } catch {
      return;
    }

    onSuccess();
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      size="md"
      dismissible={!busy}
    >
      <Modal.Header>
        <Modal.Title>
          Edit Issue
        </Modal.Title>

        <Modal.Close />
      </Modal.Header>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <Modal.Body>

          <div className="space-y-4">

            <p className="text-body text-text-secondary">
              Update the details and progress of your issue.
            </p>

            {error && (
              <Alert variant="error">
                {error.message ||
                  "Unable to update issue."}
              </Alert>
            )}

            <IssueFormFields
              idPrefix="edit-issue"
              register={register}
              errors={errors}
              disabled={busy}
              showStatus
            />

          </div>

        </Modal.Body>

        <Modal.Footer>

          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={!isDirty || busy}
            isLoading={busy}
          >
            {busy
              ? "Saving..."
              : "Save Changes"}
          </Button>

        </Modal.Footer>
      </form>

    </Modal>
  );
}