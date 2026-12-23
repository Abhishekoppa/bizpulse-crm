import React from "react";

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

type Props = {
  onDragStart?: (event: DragStartEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  onDragCancel?: () => void;
  overlay?: React.ReactNode;
};

export const KanbanBoard = ({
  onDragStart,
  onDragEnd,
  onDragCancel,
  overlay,
  children,
}: React.PropsWithChildren<Props>) => {
  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: {
      distance: 5,
    },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: {
      distance: 5,
    },
  });

  const sensors = useSensors(mouseSensor, touchSensor);

  const handleDragEnd = (event: DragEndEvent) => {
    if (event.over === null) {
      onDragCancel?.();
      return;
    }

    onDragEnd(event);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={onDragCancel}
    >
      {children}
      <DragOverlay zIndex={1000}>
        {overlay ? (
          <div
            style={{
              borderRadius: 12,
              boxShadow: "var(--shadow-drag)",
              transform: "rotate(1.5deg) scale(1.02)",
              cursor: "grabbing",
              width: 288,
            }}
          >
            {overlay}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

export const KanbanBoardContainer = ({
  header,
  children,
}: React.PropsWithChildren<{ header?: React.ReactNode }>) => {
  return (
    <div
      className="page-container"
      style={{
        width: "100%",
        minHeight: "calc(100vh - 128px)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {header}
      <div
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          alignItems: "stretch",
          gap: 16,
          overflowX: "auto",
          paddingBottom: 16,
        }}
      >
        {children}
      </div>
    </div>
  );
};
