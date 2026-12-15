import Table from "@/components/ui/Table";

import {
  IssueStatusBadge,
  IssuePriorityBadge,
} from "@/features/issues/components/IssueBadge";

const dateFormatter = new Intl.DateTimeFormat(
  "en-GB",
  {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }
);

export default function IssueTable({ issues }) {
  return (
    <Table aria-label="Issues">

      <Table.Head>
        <Table.Row>
          <Table.Header>Title</Table.Header>
          <Table.Header>Status</Table.Header>
          <Table.Header>Priority</Table.Header>
          <Table.Header>Created</Table.Header>
        </Table.Row>
      </Table.Head>

      <Table.Body>
        {issues.map((issue) => (
          <Table.Row key={issue.id}>

            <Table.Cell className="min-w-60">
              <div className="max-w-md">

                <p className="break-words font-medium text-text-primary">
                  {issue.title}
                </p>

                {issue.description && (
                  <p className="mt-1 line-clamp-1 break-all text-caption text-text-secondary">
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
                {dateFormatter.format(
                  new Date(issue.createdAt)
                )}
              </time>
            </Table.Cell>

          </Table.Row>
        ))}
      </Table.Body>

    </Table>
  );
}