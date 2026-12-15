"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import FormField from "@/components/ui/FormField";
import Alert from "@/components/ui/Alert";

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

            <FormField
              label="Title"
              htmlFor="create-issue-title"
              required
              hint="Maximum 120 characters."
              error={errors.title?.message}
            >
              <Input
                id="create-issue-title"
                placeholder="Enter issue title"
                required
                disabled={isBusy}
                invalid={!!errors.title}
                aria-describedby={
                  errors.title
                    ? "create-issue-title-error"
                    : "create-issue-title-hint"
                }
                {...register("title")}
              />
            </FormField>

            <FormField
              label="Description"
              htmlFor="create-issue-description"
              hint="Optional. Maximum 2000 characters."
              error={errors.description?.message}
            >
              <Textarea
                id="create-issue-description"
                placeholder="Describe the issue..."
                rows={4}
                disabled={isBusy}
                invalid={!!errors.description}
                aria-describedby={
                  errors.description
                    ? "create-issue-description-error"
                    : "create-issue-description-hint"
                }
                {...register("description")}
              />
            </FormField>

            <FormField
              label="Priority"
              htmlFor="create-issue-priority"
              required
              error={errors.priority?.message}
            >
              <Select
                id="create-issue-priority"
                required
                disabled={isBusy}
                invalid={!!errors.priority}
                aria-describedby={
                  errors.priority
                    ? "create-issue-priority-error"
                    : undefined
                }
                {...register("priority")}
              >
                <option value="LOW">
                  Low
                </option>

                <option value="MEDIUM">
                  Medium
                </option>

                <option value="HIGH">
                  High
                </option>
              </Select>
            </FormField>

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