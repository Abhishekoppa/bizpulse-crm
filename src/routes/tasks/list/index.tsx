import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { Alert, App, Button, Input, Select } from "antd";

import {
  apiDelete,
  apiGet,
  apiPut,
  useAuth,
  useSocket,
  useSocketEvent,
} from "@/providers/bizpulse";

import { KanbanAddCardButton, TaskModal } from "../components";
import {
  type EmployeeRef,
  getTaskId,
  normalizeTask,
  PRIORITY_OPTIONS,
  resolveAssignee,
  TASK_COLUMNS,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
  unwrapArray,
  unwrapObject,
} from "../types";
import { KanbanBoard, KanbanBoardContainer } from "./kanban/board";
import { ProjectCard, ProjectCardMemo, ProjectCardSkeleton } from "./kanban/card";
import { KanbanColumn, KanbanColumnSkeleton } from "./kanban/column";
import { KanbanItem } from "./kanban/item";

export const TasksListPage = ({ children }: React.PropsWithChildren) => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const { connected } = useSocket();
  const canDelete = user?.role === "Admin" || user?.role === "Manager";

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeRef[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "All">("All");

  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [modalInitialStatus, setModalInitialStatus] =
    useState<TaskStatus>("Pending");
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);

  const fetchTasksAndEmployees = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      setError(null);
      const [tasksRes, employeesRes] = await Promise.all([
        apiGet<unknown>("/api/tasks"),
        apiGet<unknown>("/api/employees").catch(() => ({ data: [] })),
      ]);

      const rawTasks = unwrapArray<Record<string, unknown>>(tasksRes);
      setTasks(rawTasks.map(normalizeTask));
      setEmployees(unwrapArray<EmployeeRef>(employeesRes));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasksAndEmployees();
  }, [fetchTasksAndEmployees]);

  // Real-time Socket.IO sync across tabs/users
  useSocketEvent("task:created", (payload: unknown) => {
    const obj = unwrapObject(payload);
    if (!obj) return;
    const incoming = normalizeTask(obj);
    const id = getTaskId(incoming);
    if (!id) return;

    setTasks((prev) => {
      if (prev.some((t) => getTaskId(t) === id)) {
        return prev.map((t) => (getTaskId(t) === id ? incoming : t));
      }
      return [incoming, ...prev];
    });
  });

  useSocketEvent("task:updated", (payload: unknown) => {
    const obj = unwrapObject(payload);
    if (!obj) return;
    const incoming = normalizeTask(obj);
    const id = getTaskId(incoming);
    if (!id) return;

    setTasks((prev) => {
      if (!prev.some((t) => getTaskId(t) === id)) {
        return [incoming, ...prev];
      }
      return prev.map((t) => (getTaskId(t) === id ? { ...t, ...incoming } : t));
    });
  });

  useSocketEvent("task:deleted", (payload: unknown) => {
    let deletedId = "";
    if (typeof payload === "string") {
      deletedId = payload;
    } else if (payload && typeof payload === "object") {
      const obj = payload as Record<string, unknown>;
      const nested =
        obj.data && typeof obj.data === "object"
          ? (obj.data as Record<string, unknown>)
          : obj;
      deletedId = String(nested._id ?? nested.id ?? nested.taskId ?? "");
    }
    if (!deletedId) return;
    setTasks((prev) => prev.filter((t) => getTaskId(t) !== deletedId));
  });

  useSocketEvent("demo:reset", () => {
    fetchTasksAndEmployees(true);
  });

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (priorityFilter !== "All" && task.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      const assignee = resolveAssignee(task.assignee, employees);
      return (
        task.title.toLowerCase().includes(q) ||
        (task.description ?? "").toLowerCase().includes(q) ||
        (assignee?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [tasks, searchQuery, priorityFilter, employees]);

  const groupedColumns = useMemo(() => {
    return TASK_COLUMNS.map((column) => ({
      ...column,
      tasks: filteredTasks.filter((task) => task.status === column.id),
    }));
  }, [filteredTasks]);

  const activeTask = useMemo(() => {
    if (!activeTaskId) return null;
    return tasks.find((t) => getTaskId(t) === activeTaskId) ?? null;
  }, [activeTaskId, tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  };

  const handleDragCancel = () => {
    setActiveTaskId(null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTaskId(null);
    const overId = event.over?.id ? String(event.over.id) : null;
    const taskId = String(event.active.id);

    if (!overId) return;
    const newStatus = overId as TaskStatus;
    if (!TASK_COLUMNS.some((c) => c.id === newStatus)) return;

    const existing = tasks.find((t) => getTaskId(t) === taskId);
    if (!existing || existing.status === newStatus) return;

    // Optimistic update with rollback on API failure
    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((t) => (getTaskId(t) === taskId ? { ...t, status: newStatus } : t)),
    );

    try {
      const res = await apiPut<unknown>(`/api/tasks/${taskId}`, {
        status: newStatus,
      });
      const updatedObj = unwrapObject(res);
      if (updatedObj) {
        const updated = normalizeTask(updatedObj);
        setTasks((prev) =>
          prev.map((t) => (getTaskId(t) === taskId ? { ...t, ...updated } : t)),
        );
      }
      message.success(`Moved to ${newStatus}`);
    } catch (err) {
      setTasks(previousTasks);
      message.error(
        err instanceof Error
          ? `Could not move task: ${err.message}`
          : "Could not move task. Reverted to previous column.",
      );
    }
  };

  const handleOpenCreateModal = (status: TaskStatus = "Pending") => {
    setModalMode("create");
    setModalInitialStatus(status);
    setSelectedTask(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = useCallback(
    (taskId: string) => {
      const found = tasks.find((t) => getTaskId(t) === taskId);
      if (!found) return;
      setModalMode("edit");
      setSelectedTask(found);
      setModalOpen(true);
    },
    [tasks],
  );

  const handleQuickDelete = useCallback(
    async (taskId: string) => {
      const previous = tasks;
      setTasks((prev) => prev.filter((t) => getTaskId(t) !== taskId));
      try {
        await apiDelete(`/api/tasks/${taskId}`);
        message.success("Task deleted");
      } catch (err) {
        setTasks(previous);
        message.error(
          err instanceof Error ? err.message : "Failed to delete task",
        );
      }
    },
    [tasks, message],
  );

  const handleTaskSaved = (saved: TaskItem) => {
    const id = getTaskId(saved);
    if (!id) return;
    setTasks((prev) => {
      if (prev.some((t) => getTaskId(t) === id)) {
        return prev.map((t) => (getTaskId(t) === id ? { ...t, ...saved } : t));
      }
      return [saved, ...prev];
    });
  };

  const handleTaskDeleted = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => getTaskId(t) !== taskId));
  };

  const header = (
    <div style={{ marginBottom: 18, flexShrink: 0 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: "#0F172A",
            }}
          >
            Tasks Kanban Board
          </h1>
          <p style={{ margin: "2px 0 0 0", fontSize: 13, color: "#667085" }}>
            Drag cards across workflow stages — updates sync instantly to all
            connected tabs.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 9999,
              fontSize: 12,
              fontWeight: 600,
              color: connected ? "#059669" : "#D97706",
              backgroundColor: connected ? "#ECFDF5" : "#FFFBEB",
              border: `1px solid ${connected ? "#A7F3D0" : "#FDE68A"}`,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: connected ? "#059669" : "#D97706",
                display: "inline-block",
              }}
            />
            {connected ? "Live Sync" : "Reconnecting"}
          </span>

          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchTasksAndEmployees(true)}
            style={{ borderRadius: 10, fontWeight: 500 }}
          >
            Refresh
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => handleOpenCreateModal("Pending")}
            style={{ borderRadius: 10, fontWeight: 500 }}
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* Search + Priority Filter Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          background: "#FFFFFF",
          border: "1px solid #EAECF0",
          borderRadius: 12,
          padding: "10px 14px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            flex: 1,
          }}
        >
          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: "#98A2B3" }} />}
            placeholder="Search tasks by title, description, or assignee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ maxWidth: 340, borderRadius: 8 }}
          />
          <Select
            value={priorityFilter}
            onChange={setPriorityFilter}
            style={{ width: 160 }}
            options={[
              { value: "All", label: "All Priorities" },
              ...PRIORITY_OPTIONS.map((p) => ({ value: p, label: p })),
            ]}
          />
          {(searchQuery || priorityFilter !== "All") && (
            <Button
              size="small"
              type="link"
              onClick={() => {
                setSearchQuery("");
                setPriorityFilter("All");
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
        <span
          className="tabular-nums"
          style={{ fontSize: 12.5, fontWeight: 500, color: "#667085" }}
        >
          Showing {filteredTasks.length} of {tasks.length} tasks
        </span>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginTop: 12, borderRadius: 10 }}
          message="Failed to load Kanban board"
          description={error}
          action={
            <Button size="small" danger onClick={() => fetchTasksAndEmployees()}>
              Retry
            </Button>
          }
        />
      )}
    </div>
  );

  if (isLoading) {
    return (
      <KanbanBoardContainer header={header}>
        {TASK_COLUMNS.map((col) => (
          <KanbanColumnSkeleton key={col.id}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <ProjectCardSkeleton key={idx} />
            ))}
          </KanbanColumnSkeleton>
        ))}
      </KanbanBoardContainer>
    );
  }

  return (
    <>
      <KanbanBoardContainer header={header}>
        <KanbanBoard
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
          overlay={
            activeTask ? (
              <ProjectCard
                id={getTaskId(activeTask)}
                title={activeTask.title}
                description={activeTask.description}
                status={activeTask.status}
                priority={activeTask.priority}
                dueDate={activeTask.dueDate}
                assignee={resolveAssignee(activeTask.assignee, employees)}
                updatedAt={activeTask.updatedAt}
              />
            ) : null
          }
        >
          {groupedColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              title={column.title}
              dotColor={column.dotColor}
              count={column.tasks.length}
              onAddClick={() => handleOpenCreateModal(column.id)}
            >
              {column.tasks.map((task) => {
                const taskId = getTaskId(task);
                return (
                  <KanbanItem key={taskId} id={taskId} data={task}>
                    <ProjectCardMemo
                      id={taskId}
                      title={task.title}
                      description={task.description}
                      status={task.status}
                      priority={task.priority}
                      dueDate={task.dueDate}
                      assignee={resolveAssignee(task.assignee, employees)}
                      updatedAt={task.updatedAt}
                      canDelete={canDelete}
                      onEdit={handleOpenEditModal}
                      onDelete={handleQuickDelete}
                    />
                  </KanbanItem>
                );
              })}

              <KanbanAddCardButton
                onClick={() => handleOpenCreateModal(column.id)}
              >
                Add new card
              </KanbanAddCardButton>
            </KanbanColumn>
          ))}
        </KanbanBoard>
      </KanbanBoardContainer>

      <TaskModal
        open={modalOpen}
        mode={modalMode}
        initialStatus={modalInitialStatus}
        task={selectedTask}
        employees={employees}
        onClose={() => setModalOpen(false)}
        onSaved={handleTaskSaved}
        onDeleted={handleTaskDeleted}
      />

      {children}
    </>
  );
};
