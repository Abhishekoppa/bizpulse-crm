import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  BankOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  MailOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Col,
  Drawer,
  Empty,
  Form,
  Input,
  Popconfirm,
  Row,
  Select,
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
import { formatDateDDMMYYYY, INDIAN_STATES, validateGSTIN } from "@/utilities";

import {
  type CompanyRecord,
  getRecordId,
  getRefId,
  getRefName,
  gstinValidationRule,
  normalizeIndianPhoneRule,
} from "../companies/types";

interface CustomerRecord {
  _id: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  company?: CompanyRecord | string | null;
  gstin?: string;
  city?: string;
  state?: string;
  country?: string;
  status?: string;
  jobTitle?: string;
  createdAt?: string;
}

const CUSTOMER_STATUSES = ["Active", "VIP", "Prospect", "New", "Inactive", "Churned"];

const STATUS_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  Active: { color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
  VIP: { color: "#1D4ED8", bg: "#EFF6FF", border: "#BFDBFE" },
  Prospect: { color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  New: { color: "#0891B2", bg: "#ECFEFF", border: "#A5F3FC" },
  Inactive: { color: "#475467", bg: "#F2F4F7", border: "#EAECF0" },
  Churned: { color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
};

export const CustomersPage: React.FC = () => {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [stateFilter, setStateFilter] = useState<string | undefined>();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "Admin";
  const canCreateOrEdit = user?.role === "Admin" || user?.role === "Manager";

  const fetchCustomers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ data: CustomerRecord[] }>("/api/customers");
      setCustomers(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load customers");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchCompanies = useCallback(async () => {
    try {
      const res = await apiGet<{ data: CompanyRecord[] }>("/api/companies");
      setCompanies(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
    fetchCompanies();
  }, [fetchCustomers, fetchCompanies]);

  useSocketEvent("customer:created", () => fetchCustomers(true));
  useSocketEvent("customer:updated", () => fetchCustomers(true));
  useSocketEvent("customer:deleted", () => fetchCustomers(true));
  useSocketEvent("company:created", () => fetchCompanies());
  useSocketEvent("demo:reset", () => {
    fetchCustomers(true);
    fetchCompanies();
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (stateFilter && c.state !== stateFilter) return false;
      if (!q) return true;
      return [
        c.name,
        c.email,
        c.phone,
        c.gstin,
        c.city,
        c.state,
        c.jobTitle,
        getRefName(c.company),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [customers, search, statusFilter, stateFilter]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ status: "Active", country: "India" });
    setDrawerOpen(true);
  };

  const openEdit = (record: CustomerRecord) => {
    setEditing(record);
    form.setFieldsValue({
      name: record.name,
      email: record.email,
      phone: record.phone || "",
      company: getRefId(record.company),
      gstin: record.gstin || "",
      city: record.city || "",
      state: record.state || undefined,
      country: "India",
      status: record.status || "Active",
      jobTitle: record.jobTitle || "",
    });
    setDrawerOpen(true);
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        country: "India",
        gstin:
          typeof values.gstin === "string" && values.gstin.trim()
            ? values.gstin.trim().toUpperCase()
            : undefined,
      };
      if (editing) {
        await apiPut(`/api/customers/${getRecordId(editing)}`, payload);
        message.success("Customer updated");
      } else {
        await apiPost("/api/customers", payload);
        message.success("Customer registered");
      }
      setDrawerOpen(false);
      fetchCustomers(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to save customer");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await apiDelete(`/api/customers/${id}`);
      message.success(`Deleted ${name}`);
      setCustomers((prev) => prev.filter((c) => getRecordId(c) !== id));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete customer");
    }
  };

  const hasFilters = Boolean(search || statusFilter || stateFilter);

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
            Customers
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#667085" }}>
            Manage customer contacts, Indian state distribution &amp; GSTIN details
          </p>
        </div>
        <Space size={10}>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchCustomers()}
            style={{ borderRadius: 10 }}
          >
            Refresh
          </Button>
          {canCreateOrEdit && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openCreate}
              style={{ borderRadius: 10, fontWeight: 500 }}
            >
              Add Customer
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
          placeholder="Search name, email, company, GSTIN..."
          style={{ width: 290, borderRadius: 10 }}
        />
        <Select
          allowClear
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="Status"
          style={{ minWidth: 140 }}
          options={CUSTOMER_STATUSES.map((s) => ({ label: s, value: s }))}
        />
        <Select
          allowClear
          showSearch
          value={stateFilter}
          onChange={setStateFilter}
          placeholder="Indian State"
          style={{ minWidth: 170 }}
          options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
        />
        {hasFilters && (
          <Button
            type="link"
            size="small"
            onClick={() => {
              setSearch("");
              setStatusFilter(undefined);
              setStateFilter(undefined);
            }}
          >
            Clear filters
          </Button>
        )}
        <div style={{ marginLeft: "auto", fontSize: 12.5, color: "#667085" }}>
          <strong style={{ color: "#0F172A" }}>{filtered.length}</strong> of{" "}
          {customers.length} customers
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Could not load customers"
          description={error}
          action={
            <Button size="small" onClick={() => fetchCustomers()}>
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
        <Table<CustomerRecord>
          className="fintech-table"
          loading={loading}
          dataSource={filtered}
          rowKey={(r) => getRecordId(r)}
          scroll={{ x: 1320 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  hasFilters
                    ? "No customers match your filters"
                    : "No customers registered yet"
                }
              />
            ),
          }}
          pagination={{
            pageSize: 12,
            showSizeChanger: true,
            pageSizeOptions: ["12", "24", "48"],
            style: { padding: "12px 18px", margin: 0 },
            showTotal: (total, range) => (
              <span style={{ fontSize: 12.5, color: "#667085" }}>
                Showing {range[0]}-{range[1]} of {total} customers
              </span>
            ),
          }}
        >
          <Table.Column<CustomerRecord>
            title="Customer"
            width={230}
            sorter={(a, b) => (a.name || "").localeCompare(b.name || "")}
            render={(_, record) => (
              <Space size={12}>
                <CustomAvatar size={36} name={record.name} />
                <div>
                  <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13.5 }}>
                    {record.name}
                  </div>
                  <div style={{ fontSize: 12, color: "#667085" }}>
                    {record.jobTitle || "Customer"}
                  </div>
                </div>
              </Space>
            )}
          />
          <Table.Column<CustomerRecord>
            title="Contact"
            width={235}
            render={(_, record) => (
              <div style={{ fontSize: 12.5 }}>
                <div style={{ color: "#344054", display: "flex", alignItems: "center", gap: 6 }}>
                  <MailOutlined style={{ color: "#98A2B3", fontSize: 11 }} />
                  {record.email}
                </div>
                {record.phone && (
                  <div
                    className="tabular-nums"
                    style={{ color: "#667085", marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <PhoneOutlined style={{ color: "#98A2B3", fontSize: 11 }} />
                    {record.phone}
                  </div>
                )}
              </div>
            )}
          />
          <Table.Column<CustomerRecord>
            title="Company"
            width={185}
            render={(_, record) => {
              const name = getRefName(record.company);
              return name ? (
                <Space size={6} style={{ fontSize: 13, color: "#344054" }}>
                  <BankOutlined style={{ color: "#667085" }} />
                  {name}
                </Space>
              ) : (
                <span style={{ color: "#98A2B3", fontSize: 12 }}>Independent</span>
              );
            }}
          />
          <Table.Column<CustomerRecord>
            title="GSTIN"
            width={170}
            render={(_, record) =>
              record.gstin ? (
                <Tag
                  style={{
                    fontFamily: "monospace",
                    fontSize: 11,
                    borderRadius: 6,
                    background: "#F9FAFB",
                    border: "1px solid #EAECF0",
                    margin: 0,
                  }}
                >
                  {record.gstin}
                </Tag>
              ) : (
                <span style={{ color: "#98A2B3", fontSize: 12 }}>—</span>
              )
            }
          />
          <Table.Column<CustomerRecord>
            title="Location"
            width={170}
            render={(_, record) => (
              <span style={{ fontSize: 13, color: "#344054" }}>
                <EnvironmentOutlined style={{ color: "#98A2B3", marginRight: 5 }} />
                {[record.city, record.state].filter(Boolean).join(", ") || "India"}
              </span>
            )}
          />
          <Table.Column<CustomerRecord>
            title="Status"
            width={110}
            render={(_, record) => {
              const s = record.status || "Active";
              const st = STATUS_STYLE[s] || STATUS_STYLE.Inactive;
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
                  {s}
                </span>
              );
            }}
          />
          <Table.Column<CustomerRecord>
            title="Added"
            width={115}
            render={(_, record) => (
              <span className="tabular-nums" style={{ fontSize: 12.5, color: "#667085" }}>
                {record.createdAt ? formatDateDDMMYYYY(record.createdAt) : "—"}
              </span>
            )}
          />
          <Table.Column<CustomerRecord>
            title="Actions"
            fixed="right"
            align="right"
            width={105}
            render={(_, record) => {
              const id = getRecordId(record);
              return (
                <Space size={6}>
                  {canCreateOrEdit && (
                    <Tooltip title="Edit customer">
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => openEdit(record)}
                        style={{ borderRadius: 8, width: 32, height: 32 }}
                      />
                    </Tooltip>
                  )}
                  {isAdmin && (
                    <Popconfirm
                      title={`Delete ${record.name}?`}
                      description="This action permanently deletes this customer."
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(id, record.name)}
                    >
                      <Tooltip title="Delete customer (Admin)">
                        <Button
                          size="small"
                          danger
                          icon={<DeleteOutlined />}
                          style={{ borderRadius: 8, width: 32, height: 32 }}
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

      {/* Create / Edit Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={480}
        title={
          <span style={{ fontWeight: 600, color: "#0F172A" }}>
            {editing ? `Edit Customer — ${editing.name}` : "Register New Customer"}
          </span>
        }
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)} style={{ borderRadius: 10 }}>
              Cancel
            </Button>
            <Button
              type="primary"
              loading={saving}
              onClick={() => form.submit()}
              style={{ borderRadius: 10, fontWeight: 500 }}
            >
              {editing ? "Save Changes" : "Register"}
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="name"
            label="Full Name"
            rules={[{ required: true, message: "Customer name is required" }]}
          >
            <Input placeholder="e.g., Kavita Menon" />
          </Form.Item>

          <Row gutter={12}>
            <Col span={14}>
              <Form.Item
                name="email"
                label="Email Address"
                rules={[
                  { required: true, message: "Email is required" },
                  { type: "email", message: "Enter a valid email" },
                ]}
              >
                <Input placeholder="kavita@company.in" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="status" label="Status">
                <Select options={CUSTOMER_STATUSES.map((s) => ({ label: s, value: s }))} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="Phone (+91)"
                rules={[normalizeIndianPhoneRule()]}
              >
                <Input placeholder="+91 98450 22311" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="jobTitle" label="Job Title">
                <Input placeholder="VP Procurement" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="company" label="Linked Company">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select company (optional)"
              options={companies.map((c) => ({
                label: c.name,
                value: getRecordId(c),
              }))}
            />
          </Form.Item>

          <Form.Item
            name="gstin"
            label="GSTIN (Optional)"
            rules={[gstinValidationRule(validateGSTIN)]}
          >
            <Input
              placeholder="27AABCU9603R1ZM"
              maxLength={15}
              style={{ textTransform: "uppercase", fontFamily: "monospace" }}
            />
          </Form.Item>

          <Row gutter={12}>
            <Col span={10}>
              <Form.Item name="city" label="City">
                <Input placeholder="e.g., Hyderabad" />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item name="state" label="State">
                <Select
                  showSearch
                  allowClear
                  placeholder="Select state"
                  options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="country" label="Country">
            <Input disabled value="India" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
};
