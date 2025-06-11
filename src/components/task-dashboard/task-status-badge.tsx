import type { BadgeProps } from "@mantine/core";
import { Badge } from "@mantine/core";
import { useTranslation } from "react-i18next";

import type { TaskStatus } from "@/lib/validator/task";

interface TaskStatusBadgeProps {
  status: TaskStatus;
  size?: BadgeProps["size"];
}

export function TaskStatusBadge({ status, size = "md" }: TaskStatusBadgeProps) {
  const { t } = useTranslation("tasks");
  
  const getColorAndLabel = (): {
    color: BadgeProps["color"];
    label: string;
  } => {
    switch (status) {
      case "pending":
        return { color: "gray", label: t("status.pending") };
      case "queued":
        return { color: "cyan", label: t("status.queued") };
      case "running":
        return { color: "blue", label: t("status.running") };
      case "completed":
        return { color: "green", label: t("status.completed") };
      case "failed":
        return { color: "red", label: t("status.failed") };
      case "stopped":
        return { color: "orange", label: t("status.stopped") };
      case "cancelled":
        return { color: "pink", label: t("status.cancelled") };
      default:
        return { color: "gray", label: t("status.unknown") };
    }
  };

  const { color, label } = getColorAndLabel();

  return (
    <Badge color={color} size={size} radius="sm">
      {label}
    </Badge>
  );
}
