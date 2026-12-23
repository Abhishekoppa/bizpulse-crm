import { memo, useMemo } from "react";

import {
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
} from "@ant-design/icons";
import type { MenuProps } from "antd";
import {
  Button,
  Card,
  ConfigProvider,
  Dropdown,
  Skeleton,
  Tag,
  Tooltip,
} from "antd";
import dayjs from "dayjs";

import { CustomAvatar, Text } from "@/components";
import { formatDateDDMMYYYY, getDateColor } from "@/utilities";

import {
  type EmployeeRef,
  PRIORITY_CONFIG,
  type TaskPriority,
  type TaskStatus,
} from "../../types";

export type ProjectCardProps = {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  assignee?: EmployeeRef | null;
  updatedAt?: string;
  canDelete?: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
};

const DUE_DATE_STYLES: Record<
  string,
  { color: string; bg: string; border: string; label?: string }
> = {
  error: {
    color: "#DC2626",
    bg: "#FEF2F2",
    border: "#FECACA",
    label: "Overdue",
  },
  warning: {
    color: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
    label: "Due soon",
  },
  completed: {
    color: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
  default: { color: "#475467", bg: "#F2F4F7", border: "#EAECF0" },
};

export const ProjectCard = ({
  id,
  title,
  description,
  status,
  priority,
  dueDate,
  assignee,
  canDelete = false,
  onEdit,
  onDelete,
}: ProjectCardProps) => {
  const priorityStyle = PRIORITY_CONFIG[priority] ?? PRIORITY_CONFIG.Medium;

  const dropdownItems = useMemo(() => {
    const items: MenuProps["items"] = [
      {
        label: "Edit task",
        key: "edit",
        icon: <EditOutlined />,
        onClick: () => onEdit?.(id),
      },
    ];

    if (canDelete && onDelete) {
      items.push({
        danger: true,
        label: "Delete task",
        key: "delete",
        icon: <DeleteOutlined />,
        onClick: () => onDelete(id),
      });
    }

    return items;
  }, [canDelete, id, onDelete, onEdit]);

  const dueDateOptions = useMemo(() => {
    if (!dueDate) return null;
    const d = dayjs(dueDate);
    if (!d.isValid()) return null;

    const colorKey =
      status === "Completed"
        ? "completed"
        : (getDateColor({ date: dueDate }) as string);

    const style = DUE_DATE_STYLES[colorKey] ?? DUE_DATE_STYLES.default;
    return {
      style,
      text: formatDateDDMMYYYY(dueDate),
    };
  }, [dueDate, status]);

  const shortAssigneeName = assignee?.name
    ? assignee.name.split(" ")[0]
    : null;

  return (
    <ConfigProvider
      theme={{
        components: {
          Card: {
            headerBg: "transparent",
          },
        },
      }}
    >
      <Card
        className="kanban-card"
        size="small"
        onClick={() => onEdit?.(id)}
        styles={{
          header: { padding: "10px 12px 0 12px", minHeight: 34 },
          body: { padding: "8px 12px 12px 12px" },
        }}
        title={
          <Tag
            bordered
            style={{
              marginInlineEnd: 0,
              borderRadius: 9999,
              fontSize: 11,
              fontWeight: 600,
              padding: "0 8px",
              lineHeight: "20px",
              color: priorityStyle.color,
              backgroundColor: priorityStyle.bg,
              borderColor: priorityStyle.border,
            }}
          >
            {priority}
          </Tag>
        }
        extra={
          onEdit ? (
            <Dropdown
              trigger={["click"]}
              menu={{
                items: dropdownItems,
                onPointerDown: (e) => e.stopPropagation(),
                onClick: (e) => e.domEvent.stopPropagation(),
              }}
              placement="bottomRight"
              arrow={{ pointAtCenter: true }}
            >
              <Button
                type="text"
                size="small"
                shape="circle"
                style={{ width: 26, height: 26, color: "#667085" }}
                icon={<MoreOutlined style={{ transform: "rotate(90deg)" }} />}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              />
            </Dropdown>
          ) : null
        }
      >
        <Text
          strong
          style={{
            fontSize: 13.5,
            color: "#0F172A",
            display: "block",
            lineHeight: 1.4,
            marginBottom: description ? 4 : 10,
          }}
        >
          {title}
        </Text>

        {description && (
          <div
            style={{
              fontSize: 12,
              color: "#667085",
              lineHeight: 1.4,
              marginBottom: 10,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {description}
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {dueDateOptions ? (
            <Tooltip title={dueDateOptions.style.label ?? "Deadline"}>
              <Tag
                bordered
                className="tabular-nums"
                icon={<ClockCircleOutlined style={{ fontSize: 11 }} />}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "1px 8px",
                  marginInlineEnd: 0,
                  borderRadius: 9999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: dueDateOptions.style.color,
                  backgroundColor: dueDateOptions.style.bg,
                  borderColor: dueDateOptions.style.border,
                }}
              >
                {dueDateOptions.text}
              </Tag>
            </Tooltip>
          ) : (
            <span style={{ fontSize: 11.5, color: "#98A2B3" }}>No deadline</span>
          )}

          {assignee ? (
            <Tooltip title={`${assignee.name}${assignee.role ? ` (${assignee.role})` : ""}`}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  maxWidth: 120,
                }}
              >
                <CustomAvatar
                  name={assignee.name}
                  src={assignee.avatarUrl}
                  size={24}
                  style={{
                    border: "1.5px solid #FFFFFF",
                    fontSize: 10,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: 11.5,
                    color: "#475467",
                    fontWeight: 500,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {shortAssigneeName}
                </span>
              </div>
            </Tooltip>
          ) : (
            <span style={{ fontSize: 11.5, color: "#98A2B3" }}>Unassigned</span>
          )}
        </div>
      </Card>
    </ConfigProvider>
  );
};

export const ProjectCardSkeleton = () => {
  return (
    <Card
      className="kanban-card"
      size="small"
      styles={{
        body: {
          display: "flex",
          flexDirection: "column",
          gap: 10,
        },
      }}
    >
      <Skeleton.Button active size="small" style={{ width: 64, height: 20 }} />
      <Skeleton.Button active size="small" style={{ width: "88%", height: 16 }} />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Skeleton.Button active size="small" style={{ width: 82, height: 22 }} />
        <Skeleton.Avatar active size={24} />
      </div>
    </Card>
  );
};

export const ProjectCardMemo = memo(ProjectCard, (prev, next) => {
  return (
    prev.id === next.id &&
    prev.title === next.title &&
    prev.description === next.description &&
    prev.status === next.status &&
    prev.priority === next.priority &&
    prev.dueDate === next.dueDate &&
    prev.assignee?.name === next.assignee?.name &&
    prev.assignee?.avatarUrl === next.assignee?.avatarUrl &&
    prev.canDelete === next.canDelete &&
    prev.updatedAt === next.updatedAt
  );
});
