import {
  FiEye,
  FiEdit2,
  FiTrash2,
} from "react-icons/fi";

import Table from "@/components/ui/Table";
import Button from "@/components/ui/Button";

import {
  IssueStatusBadge,
  IssuePriorityBadge,
} from "@/features/issues/components/IssueBadge";

import {
  formatDate,
} from "@/lib/format-date";

export default function IssueTable({
  issues,
  onView,
  onEdit,
  onDelete,
}) {
  return (
    <Table aria-label="Issues">

      <Table.Head>
        <Table.Row>
          <Table.Header>Title</Table.Header>
          <Table.Header>Status</Table.Header>
          <Table.Header>Priority</Table.Header>
          <Table.Header>Created</Table.Header>
          <Table.Header>Actions</Table.Header>
        </Table.Row>
      </Table.Head>

      <Table.Body>
        {issues.map((issue) => (
          <Table.Row key={issue.id}>

            <Table.Cell className="min-w-60">
              <div className="max-w-md">

                <p className="wrap-anywhere font-medium text-text-primary">
                  {issue.title}
                </p>

                {issue.description && (
                  <p className="mt-1 line-clamp-1 wrap-anywhere text-caption text-text-secondary">
                    {issue.description}
                  </p>
                )}

              </div>
            </Table.Cell>

            <Table.Cell>
              <IssueStatusBadge
                status={issue.status}
              />
            </Table.Cell>

            <Table.Cell>
              <IssuePriorityBadge
                priority={issue.priority}
              />
            </Table.Cell>

            <Table.Cell className="whitespace-nowrap text-text-secondary">
              <time dateTime={issue.createdAt}>
                {formatDate(issue.createdAt)}
              </time>
            </Table.Cell>

            <Table.Cell>

              <div className="flex items-center gap-1">

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`View ${issue.title}`}
                  onClick={() => onView(issue.id)}
                >
                  <FiEye
                    size={16}
                    aria-hidden="true"
                  />
                  View
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${issue.title}`}
                  onClick={() => onEdit(issue.id)}
                >
                  <FiEdit2
                    size={16}
                    aria-hidden="true"
                  />
                  Edit
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                  aria-label={`Delete ${issue.title}`}
                  onClick={() => onDelete(issue)}
                >
                  <FiTrash2
                    size={16}
                    aria-hidden="true"
                  />
                  Delete
                </Button>

              </div>

            </Table.Cell>

          </Table.Row>
        ))}
      </Table.Body>

    </Table>
  );
}