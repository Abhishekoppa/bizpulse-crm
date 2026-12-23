import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

import { App, Spin } from "antd";

import { apiGet } from "@/providers/bizpulse";

import { TaskModal } from "../components/task-modal";
import {
  type EmployeeRef,
  normalizeTask,
  type TaskItem,
  unwrapArray,
  unwrapObject,
} from "../types";

export const TasksEditPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const [task, setTask] = useState<TaskItem | null>(null);
  const [employees, setEmployees] = useState<EmployeeRef[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      navigate("/tasks", { replace: true });
      return;
    }

    let cancelled = false;
    Promise.all([
      apiGet<unknown>(`/api/tasks/${id}`),
      apiGet<unknown>("/api/employees").catch(() => ({ data: [] })),
    ])
      .then(([taskRes, empRes]) => {
        if (cancelled) return;
        const obj = unwrapObject(taskRes);
        if (!obj) throw new Error("Task not found");
        setTask(normalizeTask(obj));
        setEmployees(unwrapArray<EmployeeRef>(empRes));
      })
      .catch((err) => {
        if (cancelled) return;
        message.error(
          err instanceof Error ? err.message : "Failed to load task",
        );
        navigate("/tasks", { replace: true });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, navigate, message]);

  const handleClose = () => {
    navigate("/tasks", { replace: true });
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "50vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Spin size="large" />
      </div>
    );
  }

  return (
    <TaskModal
      open={Boolean(task)}
      mode="edit"
      task={task}
      employees={employees}
      onClose={handleClose}
      onSaved={handleClose}
      onDeleted={handleClose}
    />
  );
};
