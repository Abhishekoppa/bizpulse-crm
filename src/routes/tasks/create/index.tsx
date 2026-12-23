import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { apiGet } from "@/providers/bizpulse";

import { TaskModal } from "../components/task-modal";
import { type EmployeeRef, normalizeStatus, unwrapArray } from "../types";

export const TasksCreatePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [employees, setEmployees] = useState<EmployeeRef[]>([]);

  const initialStatus = normalizeStatus(searchParams.get("status"));

  useEffect(() => {
    apiGet<unknown>("/api/employees")
      .then((res) => setEmployees(unwrapArray<EmployeeRef>(res)))
      .catch(() => setEmployees([]));
  }, []);

  const handleClose = () => {
    navigate("/tasks", { replace: true });
  };

  return (
    <TaskModal
      open
      mode="create"
      initialStatus={initialStatus}
      employees={employees}
      onClose={handleClose}
      onSaved={handleClose}
    />
  );
};
