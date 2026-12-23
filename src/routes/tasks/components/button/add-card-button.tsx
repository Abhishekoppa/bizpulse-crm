import React from "react";

import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";

interface Props {
  onClick: () => void;
}

export const KanbanAddCardButton = ({
  children,
  onClick,
}: React.PropsWithChildren<Props>) => {
  return (
    <Button
      className="kanban-add-btn"
      block
      icon={<PlusOutlined style={{ fontSize: 13 }} />}
      style={{
        height: 40,
        fontWeight: 500,
        fontSize: 13,
      }}
      onClick={onClick}
    >
      {children ?? "Add new card"}
    </Button>
  );
};
