import { useEffect, useState } from "react";

import { DeleteOutlined } from "@ant-design/icons";
import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";

import { CustomAvatar } from "@/components";
import {
  apiDelete,
  apiPost,
  apiPut,
  useAuth,
} from "@/providers/bizpulse";

import {
  type EmployeeRef,
  getEmployeeId,
  getTaskId,
  normalizeTask,
  PRIORITY_CONFIG,
  PRIORITY_OPTIONS,
  TASK_COLUMNS,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
  unwrapObject,
} from "../types";

type FormValues = {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: Dayjs | null;
  assignee?: string | null;
};

type TaskModalProps = {
  open: boolean;
  mode: "create" | "edit";
  initialStatus?: TaskStatus;
  task?: TaskItem | null;
  employees: EmployeeRef[];
  onClose: () => void;
  onSaved: (task: TaskItem) => void;
  onDeleted?: (taskId: string) => void;
};

export const TaskModal = ({
  open,
  mode,
  initialStatus = "Pending",
  task,
  employees,
  onClose,
  onSaved,
  onDeleted,
}: TaskModalProps) => {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [form] = Form.useForm<FormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canDelete = user?.role === "Admin" || user?.role === "Manager";
  const taskId = getTaskId(task);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && task) {
      form.setFieldsValue({
        title: task.title,
        description: task.description ?? "",
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate ? dayjs(task.dueDate) : null,
        assignee: getEmployeeId(task.assignee) || undefined,
      });
    } else {
      form.setFieldsValue({
        title: "",
        description: "",
        status: initialStatus,
        priority: "Medium",
        dueDate: dayjs().add(3, "day"),
        assignee: undefined,
      });
    }
  }, [open, mode, task, initialStatus, form]);

  const handleSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const payload = {
        title: values.title.trim(),
        description: values.description?.trim() ?? "",
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate ? values.dueDate.toISOString() : null,
        assignee: values.assignee || null,
      };

      if (mode === "edit" && taskId) {
        const res = await apiPut<unknown>(`/api/tasks/${taskId}`, payload);
        const obj = unwrapObject(res);
        const updated = obj ? normalizeTask(obj) : { ...task!, ...payload };
        message.success("Task updated");
        onSaved(updated);
      } else {
        const res = await apiPost<unknown>("/api/tasks", payload);
        const obj = unwrapObject(res);
        if (!obj) {
          throw new Error("Unexpected response while creating task");
        }
        const created = normalizeTask(obj);
        message.success("Task created");
        onSaved(created);
      }
      onClose();
    } catch (err) {
      message.error(
        err instanceof Error
          ? err.message
          : `Failed to ${mode === "edit" ? "update" : "create"} task`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!taskId) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/tasks/${taskId}`);
      message.success("Task deleted");
      onDeleted?.(taskId);
      onClose();
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to delete task",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={mode === "edit" ? "Edit Task" : "Add New Task"}
      width={540}
      destroyOnHidden
      footer={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div>
            {mode === "edit" && canDelete && taskId && (
              <Popconfirm
                title="Delete this task?"
                description="This action cannot be undone."
                okText="Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true, loading: deleting }}
                onConfirm={handleDelete}
              >
                <Button
                  danger
                  type="text"
                  icon={<DeleteOutlined />}
                  loading={deleting}
                >
                  Delete task
                </Button>
              </Popconfirm>
            )}
          </div>
          <Space>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              type="primary"
              loading={submitting}
              onClick={() => form.submit()}
            >
              {mode === "edit" ? "Save Changes" : "Create Task"}
            </Button>
          </Space>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ marginTop: 14 }}
      >
        <Form.Item
          label="Title"
          name="title"
          rules={[
            { required: true, message: "Please enter a task title" },
            { max: 140, message: "Keep the title under 140 characters" },
          ]}
        >
          <Input placeholder="e.g., Prepare GST proposal for Reliance Retail" />
        </Form.Item>

        <Form.Item label="Description" name="description">
          <Input.TextArea
            rows={3}
            placeholder="Add context, deliverables, or client notes..."
          />
        </Form.Item>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
          }}
        >
          <Form.Item
            label="Status"
            name="status"
            rules={[{ required: true }]}
          >
            <Select
              options={TASK_COLUMNS.map((col) => ({
                value: col.id,
                label: (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        backgroundColor: col.dotColor,
                        display: "inline-block",
                      }}
                    />
                    {col.title}
                  </span>
                ),
              }))}
            />
          </Form.Item>

          <Form.Item
            label="Priority"
            name="priority"
            rules={[{ required: true }]}
          >
            <Select
              options={PRIORITY_OPTIONS.map((priority) => {
                const cfg = PRIORITY_CONFIG[priority];
                return {
                  value: priority,
                  label: (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        color: cfg.color,
                        fontWeight: 600,
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: "50%",
                          backgroundColor: cfg.color,
                          display: "inline-block",
                        }}
                      />
                      {priority}
                    </span>
                  ),
                };
              })}
            />
          </Form.Item>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
          }}
        >
          <Form.Item label="Due Date" name="dueDate">
            <DatePicker
              format="DD/MM/YYYY"
              placeholder="DD/MM/YYYY"
              style={{ width: "100%" }}
            />
          </Form.Item>

          <Form.Item label="Assignee" name="assignee">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select employee"
              options={employees.map((emp) => ({
                value: getEmployeeId(emp),
                label: emp.name,
                emp,
              }))}
              optionRender={(option) => {
                const emp = option.data.emp as EmployeeRef;
                return (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <CustomAvatar
                      name={emp.name}
                      src={emp.avatarUrl}
                      size={22}
                      style={{ fontSize: 10, fontWeight: 600 }}
                    />
                    <div style={{ lineHeight: 1.2 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: "#0F172A" }}>
                        {emp.name}
                      </div>
                      {emp.role && (
                        <div style={{ fontSize: 11, color: "#667085" }}>
                          {emp.role}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }}
            />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
