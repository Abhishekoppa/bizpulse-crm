import React from "react";

import {
  useDraggable,
  type UseDraggableArguments,
} from "@dnd-kit/core";

interface Props {
  id: string;
  data?: UseDraggableArguments["data"];
}

export const KanbanItem = ({
  children,
  id,
  data,
}: React.PropsWithChildren<Props>) => {
  const { attributes, listeners, setNodeRef, active } = useDraggable({
    id,
    data,
  });

  const isDragging = active?.id === id;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={{
        opacity: isDragging ? 0.3 : 1,
        borderRadius: 12,
        cursor: isDragging ? "grabbing" : "grab",
        transition: "opacity 0.15s ease",
      }}
    >
      {children}
    </div>
  );
};
