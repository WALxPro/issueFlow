"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";

import IssueFormFields from "@/features/issues/components/IssueFormFields";

import { useCreateIssue } from "@/features/issues/hooks/useCreateIssue";

import { createIssueSchema } from "@/shared/schemas/issue.schema";

export default function CreateIssueForm({
  onClose,
  onSuccess,
}) {
  const {
    mutateAsync,
    isPending,
    error,
    reset: resetMutation,
  } = useCreateIssue();

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm({
    resolver: zodResolver(createIssueSchema),

    mode: "onTouched",

    defaultValues: {
      title: "",
      description: "",
      priority: "MEDIUM",
    },
  });

  const isBusy = isPending || isSubmitting;

  async function onSubmit(data) {
    resetMutation();

    try {
      await mutateAsync(data);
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
      dismissible={!isBusy}
    >
      <Modal.Header>
        <Modal.Title>Create Issue</Modal.Title>
        <Modal.Close />
      </Modal.Header>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <Modal.Body>
          <div className="space-y-5">

            <p className="text-body text-text-secondary">
              Add a new issue to your workspace.
            </p>

            {error && (
              <Alert variant="error">
                {error.message}
              </Alert>
            )}

            <IssueFormFields
              idPrefix="create-issue"
              register={register}
              errors={errors}
              disabled={isBusy}
            />

            <Alert variant="info">
              New issues are created with Open status.
            </Alert>

          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button
            type="button"
            variant="secondary"
            disabled={isBusy}
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            isLoading={isBusy}
          >
            {isBusy
              ? "Creating..."
              : "Create Issue"}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}