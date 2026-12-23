import React from "react";

import { PlusOutlined } from "@ant-design/icons";
import { useDroppable, type UseDroppableArguments } from "@dnd-kit/core";
import { Button, Skeleton, Space, Tooltip } from "antd";

import { Text } from "@/components";

type Props = {
  id: string;
  title: string;
  dotColor: string;
  description?: React.ReactNode;
  count: number;
  data?: UseDroppableArguments["data"];
  onAddClick?: (args: { id: string }) => void;
};

export const KanbanColumn = ({
  children,
  id,
  title,
  dotColor,
  description,
  count,
  data,
  onAddClick,
}: React.PropsWithChildren<Props>) => {
  const { isOver, setNodeRef } = useDroppable({
    id,
    data,
  });

  const onAddClickHandler = () => {
    onAddClick?.({ id });
  };

  return (
    <div
      ref={setNodeRef}
      className={`kanban-column${isOver ? " kanban-column-over" : ""}`}
      style={{
        flex: "1 1 220px",
        minWidth: 215,
        maxWidth: 420,
        minHeight: 520,
      }}
    >
      <div style={{ padding: "4px 4px 12px 4px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <Space size={8} align="center">
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                backgroundColor: dotColor,
                display: "inline-block",
                boxShadow: `0 0 0 3px ${dotColor}22`,
              }}
            />
            <Text
              ellipsis={{ tooltip: title }}
              strong
              style={{
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                fontSize: 12,
                letterSpacing: "0.04em",
                color: "#344054",
              }}
            >
              {title}
            </Text>
            <span
              className="tabular-nums"
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: "#475467",
                backgroundColor: "#FFFFFF",
                border: "1px solid #EAECF0",
                borderRadius: 9999,
                padding: "1px 8px",
                lineHeight: "18px",
              }}
            >
              {count}
            </span>
          </Space>
          <Tooltip title={`Add task to ${title}`}>
            <Button
              type="text"
              size="small"
              shape="circle"
              icon={<PlusOutlined style={{ fontSize: 13, color: "#475467" }} />}
              onClick={onAddClickHandler}
              style={{ width: 28, height: 28 }}
            />
          </Tooltip>
        </div>
        {description}
      </div>
      <div style={{ flex: 1, paddingRight: 2 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export const KanbanColumnSkeleton = ({ children }: React.PropsWithChildren) => {
  return (
    <div
      className="kanban-column"
      style={{
        flex: "1 1 220px",
        minWidth: 215,
        maxWidth: 420,
        minHeight: 520,
      }}
    >
      <div style={{ padding: "4px 4px 12px 4px" }}>
        <Space style={{ width: "100%", justifyContent: "space-between" }}>
          <Skeleton.Button active size="small" style={{ width: 125 }} />
          <Skeleton.Avatar active size={28} />
        </Space>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {children}
      </div>
    </div>
  );
};
