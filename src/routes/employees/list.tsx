import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  CheckSquareOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  HistoryOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Badge,
  Button,
  Col,
  Divider,
  Drawer,
  Empty,
  Form,
  Input,
  List,
  Modal,
  Popconfirm,
  Row,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Tooltip,
} from "antd";

import { CustomAvatar } from "@/components/custom-avatar";
import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  useAuth,
  useSocketEvent,
} from "@/providers/bizpulse";
import {
  formatDateDDMMYYYY,
  formatINR,
  INDIAN_STATES,
  SALES_REGIONS,
} from "@/utilities";

import { getRecordId, normalizeIndianPhoneRule } from "../companies/types";

interface EmployeeRecord {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: "Admin" | "Manager" | "Employee";
  jobTitle?: string;
  department?: string;
  phone?: string;
  city?: string;
  state?: string;
  region?: string;
  avatarUrl?: string;
  isOnline?: boolean;
  lastSeen?: string;
  assignedTasksCount?: number;
  salesTotal?: number;
  assignedTasks?: Array<{
    _id: string;
    title: string;
    status: string;
    priority: string;
    dueDate?: string;
  }>;
  recentActivities?: Array<{
    _id: string;
    action?: string;
    description?: string;
    createdAt?: string;
  }>;
}

const ROLE_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  Admin: { color: "#1D4ED8", bg: "#EFF6FF", border: "#BFDBFE" },
  Manager: { color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
  Employee: { color: "#475467", bg: "#F2F4F7", border: "#EAECF0" },
};

const DEPARTMENTS = [
  "Sales & Revenue",
  "Enterprise Accounts",
  "Customer Success",
  "Business Development",
  "Operations",
  "Marketing",
  "Leadership",
];

export const EmployeesPage: React.FC = () => {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | undefined>();
  const [regionFilter, setRegionFilter] = useState<string | undefined>();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState<EmployeeRecord | null>(null);

  const isAdmin = user?.role === "Admin";
  const canManage = user?.role === "Admin" || user?.role === "Manager";

  const fetchEmployees = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ data: EmployeeRecord[] }>("/api/employees");
      setEmployees(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load employees");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // Real-time online/offline presence updates!
  useSocketEvent<{ userId?: string; id?: string; isOnline?: boolean; lastSeen?: string }>(
    "employee:presence",
    (payload) => {
      const targetId = payload?.userId || payload?.id;
      if (!targetId) return;
      setEmployees((prev) =>
        prev.map((emp) =>
          getRecordId(emp) === targetId
            ? {
                ...emp,
                isOnline: Boolean(payload.isOnline),
                lastSeen: payload.lastSeen || emp.lastSeen,
              }
            : emp,
        ),
      );
      setProfileData((prev) =>
        prev && getRecordId(prev) === targetId
          ? {
              ...prev,
              isOnline: Boolean(payload.isOnline),
              lastSeen: payload.lastSeen || prev.lastSeen,
            }
          : prev,
      );
    },
  );

  useSocketEvent("task:created", () => fetchEmployees(true));
  useSocketEvent("task:updated", () => fetchEmployees(true));
  useSocketEvent("task:deleted", () => fetchEmployees(true));
  useSocketEvent("sale:created", () => fetchEmployees(true));
  useSocketEvent("sale:updated", () => fetchEmployees(true));
  useSocketEvent("demo:reset", () => fetchEmployees(true));

  const onlineCount = useMemo(
    () => employees.filter((e) => e.isOnline).length,
    [employees],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (roleFilter && e.role !== roleFilter) return false;
      if (regionFilter && e.region !== regionFilter) return false;
      if (!q) return true;
      return [e.name, e.email, e.jobTitle, e.department, e.city, e.state, e.region]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [employees, search, roleFilter, regionFilter]);

  const openProfile = async (emp: EmployeeRecord) => {
    setProfileOpen(true);
    setProfileLoading(true);
    setProfileData(emp);
    try {
      const res = await apiGet<{ data: EmployeeRecord }>(
        `/api/employees/${getRecordId(emp)}`,
      );
      if (res?.data) setProfileData(res.data);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ role: "Employee", region: "West", department: "Sales & Revenue" });
    setModalOpen(true);
  };

  const openEdit = (emp: EmployeeRecord) => {
    setEditing(emp);
    form.setFieldsValue({
      name: emp.name,
      email: emp.email,
      role: emp.role,
      jobTitle: emp.jobTitle || "",
      department: emp.department || undefined,
      phone: emp.phone || "",
      city: emp.city || "",
      state: emp.state || undefined,
      region: emp.region || undefined,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      if (editing) {
        await apiPut(`/api/employees/${getRecordId(editing)}`, values);
        message.success("Employee updated");
      } else {
        await apiPost("/api/employees", values);
        message.success("Employee account created");
      }
      setModalOpen(false);
      fetchEmployees(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to save employee");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await apiDelete(`/api/employees/${id}`);
      message.success(`Removed ${name}`);
      setEmployees((prev) => prev.filter((e) => getRecordId(e) !== id));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete employee");
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 600,
              color: "#0F172A",
              letterSpacing: "-0.02em",
            }}
          >
            Team &amp; Employees
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#667085" }}>
            Live team presence, regional sales ownership &amp; task workload
          </p>
        </div>
        <Space size={10}>
          <div
            style={{
              padding: "6px 12px",
              borderRadius: 10,
              background: "#ECFDF5",
              border: "1px solid #A7F3D0",
              fontSize: 12.5,
              color: "#065F46",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Badge status="success" />
            {onlineCount} Online Now
          </div>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchEmployees()}
            style={{ borderRadius: 10 }}
          >
            Refresh
          </Button>
          {canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openCreate}
              style={{ borderRadius: 10, fontWeight: 500 }}
            >
              Add Employee
            </Button>
          )}
        </Space>
      </div>

      {/* Filters */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #EAECF0",
          borderRadius: 14,
          padding: "12px 16px",
          marginBottom: 16,
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
          boxShadow: "0 1px 2px rgba(16, 24, 40, 0.04)",
        }}
      >
        <Input
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          prefix={<SearchOutlined style={{ color: "#98A2B3" }} />}
          placeholder="Search name, email, department, city..."
          style={{ width: 280, borderRadius: 10 }}
        />
        <Select
          allowClear
          value={roleFilter}
          onChange={setRoleFilter}
          placeholder="Role"
          style={{ minWidth: 130 }}
          options={[
            { label: "Admin", value: "Admin" },
            { label: "Manager", value: "Manager" },
            { label: "Employee", value: "Employee" },
          ]}
        />
        <Select
          allowClear
          value={regionFilter}
          onChange={setRegionFilter}
          placeholder="Region"
          style={{ minWidth: 140 }}
          options={SALES_REGIONS.map((r) => ({ label: r, value: r }))}
        />
        <div style={{ marginLeft: "auto", fontSize: 12.5, color: "#667085" }}>
          <strong style={{ color: "#0F172A" }}>{filtered.length}</strong> of{" "}
          {employees.length} team members
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Could not load employees"
          description={error}
          action={
            <Button size="small" onClick={() => fetchEmployees()}>
              Retry
            </Button>
          }
          style={{ marginBottom: 16, borderRadius: 12 }}
        />
      )}

      {/* Table */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #EAECF0",
          borderRadius: 14,
          overflow: "hidden",
          boxShadow: "0 1px 2px rgba(16, 24, 40, 0.04)",
        }}
      >
        <Table<EmployeeRecord>
          className="fintech-table"
          loading={loading}
          dataSource={filtered}
          rowKey={(r) => getRecordId(r)}
          scroll={{ x: 1200 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No employees found"
              />
            ),
          }}
          pagination={{
            pageSize: 12,
            hideOnSinglePage: true,
            style: { padding: "12px 18px", margin: 0 },
          }}
        >
          <Table.Column<EmployeeRecord>
            title="Employee"
            width={255}
            render={(_, record) => (
              <Space size={12}>
                <Badge
                  dot
                  offset={[-4, 30]}
                  color={record.isOnline ? "#10B981" : "#CBD5E1"}
                  style={{ width: 10, height: 10, boxShadow: "0 0 0 2px #fff" }}
                >
                  <CustomAvatar size={38} name={record.name} src={record.avatarUrl} />
                </Badge>
                <div>
                  <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13.5 }}>
                    {record.name}
                  </div>
                  <div style={{ fontSize: 12, color: "#667085" }}>
                    {record.jobTitle || record.email}
                  </div>
                </div>
              </Space>
            )}
          />
          <Table.Column<EmployeeRecord>
            title="Role"
            width={110}
            render={(_, record) => {
              const st = ROLE_STYLE[record.role] || ROLE_STYLE.Employee;
              return (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    fontSize: 12,
                    fontWeight: 600,
                    color: st.color,
                    background: st.bg,
                    border: `1px solid ${st.border}`,
                    padding: "2px 10px",
                    borderRadius: 9999,
                  }}
                >
                  {record.role}
                </span>
              );
            }}
          />
          <Table.Column<EmployeeRecord>
            title="Presence"
            width={110}
            render={(_, record) => (
              <Space size={6}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: record.isOnline ? "#10B981" : "#94A3B8",
                    display: "inline-block",
                  }}
                />
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 500,
                    color: record.isOnline ? "#059669" : "#667085",
                  }}
                >
                  {record.isOnline ? "Online" : "Offline"}
                </span>
              </Space>
            )}
          />
          <Table.Column<EmployeeRecord>
            title="Department & Region"
            width={195}
            render={(_, record) => (
              <div>
                <div style={{ fontSize: 13, color: "#344054" }}>
                  {record.department || "Sales & Revenue"}
                </div>
                <div style={{ fontSize: 11.5, color: "#667085" }}>
                  <EnvironmentOutlined style={{ fontSize: 10, marginRight: 4 }} />
                  {[record.city, record.region].filter(Boolean).join(" • ") || "India"}
                </div>
              </div>
            )}
          />
          <Table.Column<EmployeeRecord>
            title="Phone"
            width={150}
            render={(_, record) =>
              record.phone ? (
                <span className="tabular-nums" style={{ fontSize: 12.5, color: "#475467" }}>
                  <PhoneOutlined style={{ marginRight: 5, fontSize: 11, color: "#98A2B3" }} />
                  {record.phone}
                </span>
              ) : (
                <span style={{ color: "#98A2B3", fontSize: 12 }}>—</span>
              )
            }
          />
          <Table.Column<EmployeeRecord>
            title="Tasks"
            align="center"
            width={85}
            render={(_, record) => (
              <Tag
                className="tabular-nums"
                style={{ borderRadius: 9999, margin: 0, fontWeight: 600 }}
              >
                {record.assignedTasksCount ?? 0}
              </Tag>
            )}
          />
          <Table.Column<EmployeeRecord>
            title="Sales (INR)"
            align="right"
            width={155}
            sorter={(a, b) => (Number(a.salesTotal) || 0) - (Number(b.salesTotal) || 0)}
            render={(_, record) => (
              <span
                className="tabular-nums"
                style={{
                  fontWeight: 600,
                  color: (record.salesTotal || 0) > 0 ? "#059669" : "#667085",
                  background: (record.salesTotal || 0) > 0 ? "#ECFDF5" : "#F2F4F7",
                  padding: "4px 10px",
                  borderRadius: 9999,
                  fontSize: 12.5,
                }}
              >
                {formatINR(Number(record.salesTotal) || 0)}
              </span>
            )}
          />
          <Table.Column<EmployeeRecord>
            title="Actions"
            fixed="right"
            align="right"
            width={140}
            render={(_, record) => {
              const id = getRecordId(record);
              const isSelf = getRecordId(user) === id;
              return (
                <Space size={6}>
                  <Tooltip title="View profile & activity">
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => openProfile(record)}
                      style={{ borderRadius: 8, width: 30, height: 30 }}
                    />
                  </Tooltip>
                  {canManage && (
                    <Tooltip title="Edit employee">
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => openEdit(record)}
                        style={{ borderRadius: 8, width: 30, height: 30 }}
                      />
                    </Tooltip>
                  )}
                  {isAdmin && !isSelf && (
                    <Popconfirm
                      title={`Remove ${record.name}?`}
                      description="This permanently removes their account."
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(id, record.name)}
                    >
                      <Tooltip title="Delete employee (Admin)">
                        <Button
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          style={{ borderRadius: 8, width: 30, height: 30 }}
                        />
                      </Tooltip>
                    </Popconfirm>
                  )}
                </Space>
              );
            }}
          />
        </Table>
      </div>

      {/* Employee Profile Drawer */}
      <Drawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        width={460}
        title={
          profileData ? (
            <Space size={12}>
              <Badge
                dot
                offset={[-3, 28]}
                color={profileData.isOnline ? "#10B981" : "#CBD5E1"}
              >
                <CustomAvatar size={36} name={profileData.name} src={profileData.avatarUrl} />
              </Badge>
              <div>
                <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 15 }}>
                  {profileData.name}
                </div>
                <div style={{ fontSize: 12, color: "#667085", fontWeight: 400 }}>
                  {profileData.jobTitle || profileData.role} •{" "}
                  {profileData.isOnline ? "Online" : "Offline"}
                </div>
              </div>
            </Space>
          ) : (
            "Employee Profile"
          )
        }
      >
        {profileLoading ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : profileData ? (
          <div>
            <Row gutter={12} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <div
                  style={{
                    background: "#F9FAFB",
                    border: "1px solid #EAECF0",
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <div style={{ fontSize: 11.5, color: "#667085" }}>Total Sales</div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 17, fontWeight: 700, color: "#059669", marginTop: 4 }}
                  >
                    {formatINR(Number(profileData.salesTotal) || 0)}
                  </div>
                </div>
              </Col>
              <Col span={12}>
                <div
                  style={{
                    background: "#F9FAFB",
                    border: "1px solid #EAECF0",
                    borderRadius: 12,
                    padding: 12,
                  }}
                >
                  <div style={{ fontSize: 11.5, color: "#667085" }}>Assigned Tasks</div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 17, fontWeight: 700, color: "#1D4ED8", marginTop: 4 }}
                  >
                    {profileData.assignedTasksCount ?? profileData.assignedTasks?.length ?? 0}
                  </div>
                </div>
              </Col>
            </Row>

            <div style={{ fontSize: 13, color: "#475467", display: "grid", gap: 6 }}>
              <div>
                <strong>Email:</strong> {profileData.email}
              </div>
              {profileData.phone && (
                <div className="tabular-nums">
                  <strong>Phone:</strong> {profileData.phone}
                </div>
              )}
              <div>
                <strong>Location:</strong>{" "}
                {[profileData.city, profileData.state, profileData.region]
                  .filter(Boolean)
                  .join(", ") || "India"}
              </div>
            </div>

            <Divider style={{ margin: "18px 0" }} />

            <div
              style={{
                fontWeight: 600,
                fontSize: 13.5,
                color: "#0F172A",
                marginBottom: 10,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CheckSquareOutlined style={{ color: "#1D4ED8" }} />
              Assigned Tasks
            </div>
            {profileData.assignedTasks && profileData.assignedTasks.length > 0 ? (
              <List
                size="small"
                dataSource={profileData.assignedTasks}
                renderItem={(task) => (
                  <List.Item style={{ padding: "8px 0" }}>
                    <div style={{ width: "100%" }}>
                      <div style={{ fontWeight: 500, fontSize: 13, color: "#0F172A" }}>
                        {task.title}
                      </div>
                      <Space size={6} style={{ marginTop: 4 }}>
                        <Tag style={{ margin: 0, fontSize: 11 }}>{task.status}</Tag>
                        <Tag color="blue" style={{ margin: 0, fontSize: 11 }}>
                          {task.priority}
                        </Tag>
                        {task.dueDate && (
                          <span className="tabular-nums" style={{ fontSize: 11, color: "#667085" }}>
                            Due {formatDateDDMMYYYY(task.dueDate)}
                          </span>
                        )}
                      </Space>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No tasks assigned"
              />
            )}

            <Divider style={{ margin: "18px 0" }} />

            <div
              style={{
                fontWeight: 600,
                fontSize: 13.5,
                color: "#0F172A",
                marginBottom: 10,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <HistoryOutlined style={{ color: "#059669" }} />
              Recent Activities
            </div>
            {profileData.recentActivities && profileData.recentActivities.length > 0 ? (
              <List
                size="small"
                dataSource={profileData.recentActivities}
                renderItem={(act) => (
                  <List.Item style={{ padding: "8px 0" }}>
                    <div>
                      <div style={{ fontSize: 12.5, color: "#344054" }}>
                        {act.description || act.action}
                      </div>
                      {act.createdAt && (
                        <div className="tabular-nums" style={{ fontSize: 11, color: "#98A2B3" }}>
                          {formatDateDDMMYYYY(act.createdAt)}
                        </div>
                      )}
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No recent activity recorded"
              />
            )}
          </div>
        ) : null}
      </Drawer>

      {/* Create / Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        title={
          <span style={{ fontWeight: 600, color: "#0F172A" }}>
            {editing ? `Edit Employee — ${editing.name}` : "Add New Employee"}
          </span>
        }
        okText={editing ? "Save Changes" : "Create Account"}
        width={580}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 14 }}>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="name"
                label="Full Name"
                rules={[{ required: true, message: "Name is required" }]}
              >
                <Input placeholder="e.g., Arjun Mehta" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="email"
                label="Work Email"
                rules={[
                  { required: true, message: "Email is required" },
                  { type: "email", message: "Enter a valid email" },
                ]}
              >
                <Input placeholder="arjun.mehta@bizpulse.in" disabled={Boolean(editing)} />
              </Form.Item>
            </Col>
          </Row>

          {!editing && (
            <Form.Item
              name="password"
              label="Temporary Password"
              rules={[
                { required: true, message: "Password is required" },
                { min: 6, message: "Minimum 6 characters" },
              ]}
            >
              <Input.Password placeholder="At least 6 characters" />
            </Form.Item>
          )}

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item name="role" label="Role" rules={[{ required: true }]}>
                <Select
                  disabled={!isAdmin && Boolean(editing)}
                  options={[
                    { label: "Employee", value: "Employee" },
                    { label: "Manager", value: "Manager" },
                    ...(isAdmin ? [{ label: "Admin", value: "Admin" }] : []),
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="jobTitle" label="Job Title">
                <Input placeholder="Account Executive" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="department" label="Department">
                <Select
                  allowClear
                  options={DEPARTMENTS.map((d) => ({ label: d, value: d }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="phone"
                label="Phone (+91)"
                rules={[normalizeIndianPhoneRule()]}
              >
                <Input placeholder="+91 98111 22334" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="region" label="Sales Region">
                <Select
                  allowClear
                  options={SALES_REGIONS.map((r) => ({ label: r, value: r }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="city" label="City">
                <Input placeholder="e.g., Delhi NCR" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="state" label="State">
                <Select
                  allowClear
                  showSearch
                  options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};
