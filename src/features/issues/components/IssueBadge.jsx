import Badge from "@/components/ui/Badge";

const statusConfig = {
  OPEN: {
    label: "Open",
    variant: "info",
  },

  IN_PROGRESS: {
    label: "In Progress",
    variant: "warning",
  },

  RESOLVED: {
    label: "Resolved",
    variant: "success",
  },
};

const priorityConfig = {
  LOW: {
    label: "Low",
    variant: "neutral",
  },

  MEDIUM: {
    label: "Medium",
    variant: "warning",
  },

  HIGH: {
    label: "High",
    variant: "danger",
  },
};

export function IssueStatusBadge({ status }) {
  const config = statusConfig[status];

  return (
    <Badge variant={config?.variant ?? "neutral"}>
      {config?.label ?? status}
    </Badge>
  );
}

export function IssuePriorityBadge({ priority }) {
  const config = priorityConfig[priority];

  return (
    <Badge variant={config?.variant ?? "neutral"}>
      {config?.label ?? priority}
    </Badge>
  );
}