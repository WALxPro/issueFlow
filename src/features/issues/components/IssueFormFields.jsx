import FormField from "@/components/ui/FormField";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";

export default function IssueFormFields({
  idPrefix,
  register,
  errors,
  disabled = false,
  showStatus = false,
}) {
  const titleId = `${idPrefix}-title`;

  const descriptionId =
    `${idPrefix}-description`;

  const priorityId = `${idPrefix}-priority`;

  const statusId = `${idPrefix}-status`;

  return (
    <div className="space-y-4">

      <FormField
        label="Title"
        htmlFor={titleId}
        required
        hint="Maximum 120 characters."
        error={errors.title?.message}
      >
        <Input
          id={titleId}
          disabled={disabled}
          invalid={Boolean(errors.title)}
          aria-describedby={
            errors.title
              ? `${titleId}-error`
              : `${titleId}-hint`
          }
          {...register("title")}
        />
      </FormField>

      <FormField
        label="Description"
        htmlFor={descriptionId}
        hint="Optional. Maximum 2000 characters."
        error={errors.description?.message}
      >
        <Textarea
          id={descriptionId}
          rows={4}
          disabled={disabled}
          invalid={
            Boolean(errors.description)
          }
          aria-describedby={
            errors.description
              ? `${descriptionId}-error`
              : `${descriptionId}-hint`
          }
          {...register("description")}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        <FormField
          label="Priority"
          htmlFor={priorityId}
          required
          error={errors.priority?.message}
        >
          <Select
            id={priorityId}
            disabled={disabled}
            invalid={
              Boolean(errors.priority)
            }
            aria-describedby={
              errors.priority
                ? `${priorityId}-error`
                : undefined
            }
            {...register("priority")}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </Select>
        </FormField>

        {showStatus && (
          <FormField
            label="Status"
            htmlFor={statusId}
            required
            error={errors.status?.message}
          >
            <Select
              id={statusId}
              disabled={disabled}
              invalid={
                Boolean(errors.status)
              }
              aria-describedby={
                errors.status
                  ? `${statusId}-error`
                  : undefined
              }
              {...register("status")}
            >
              <option value="OPEN">
                Open
              </option>

              <option value="IN_PROGRESS">
                In Progress
              </option>

              <option value="RESOLVED">
                Resolved
              </option>
            </Select>
          </FormField>
        )}

      </div>

    </div>
  );
}