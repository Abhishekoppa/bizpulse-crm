import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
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
import {
  formatDateDDMMYYYY,
  formatINR,
  INDIAN_STATES,
  SALES_REGIONS,
} from "@/utilities";

import {
  getRecordId,
  getRefId,
  getRefName,
  normalizeIndianPhoneRule,
  type UserRef,
} from "../companies/types";

interface LeadRecord {
  _id: string;
  id?: string;
  title: string;
  contactName: string;
  companyName?: string;
  email?: string;
  phone?: string;
  value?: number;
  stage: "New" | "Contacted" | "Qualified" | "Proposal" | "Won" | "Lost";
  source?: string;
  city?: string;
  state?: string;
  region?: "North" | "South" | "East" | "West" | "Central";
  assignedTo?: UserRef | string | null;
  createdAt?: string;
}

const LEAD_STAGES = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal",
  "Won",
  "Lost",
] as const;

const LEAD_SOURCES = [
  "Website Inquiry",
  "IndiaMART",
  "LinkedIn India",
  "Partner Referral",
  "Trade Expo",
  "Cold Outreach",
  "Inbound Call",
  "WhatsApp Campaign",
];

const STAGE_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  New: { color: "#1D4ED8", bg: "#EFF6FF", border: "#BFDBFE" },
  Contacted: { color: "#0891B2", bg: "#ECFEFF", border: "#A5F3FC" },
  Qualified: { color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
  Proposal: { color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  Won: { color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
  Lost: { color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
};

export const LeadsPage: React.FC = () => {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [employees, setEmployees] = useState<UserRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string | undefined>();
  const [regionFilter, setRegionFilter] = useState<string | undefined>();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LeadRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const isAdmin = user?.role === "Admin";
  const canCreateOrEdit = user?.role === "Admin" || user?.role === "Manager";

  const fetchLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ data: LeadRecord[] }>("/api/leads");
      setLeads(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leads");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await apiGet<{ data: UserRef[] }>("/api/employees");
      setEmployees(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchLeads();
    fetchEmployees();
  }, [fetchLeads, fetchEmployees]);

  useSocketEvent("lead:created", () => fetchLeads(true));
  useSocketEvent("lead:updated", () => fetchLeads(true));
  useSocketEvent("lead:deleted", () => fetchLeads(true));
  useSocketEvent("demo:reset", () => fetchLeads(true));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter && l.stage !== stageFilter) return false;
      if (regionFilter && l.region !== regionFilter) return false;
      if (!q) return true;
      return [
        l.title,
        l.contactName,
        l.companyName,
        l.email,
        l.city,
        l.state,
        l.region,
        getRefName(l.assignedTo),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [leads, search, stageFilter, regionFilter]);

  const pipelineValue = useMemo(
    () =>
      filtered
        .filter((l) => l.stage !== "Lost")
        .reduce((sum, l) => sum + (Number(l.value) || 0), 0),
    [filtered],
  );

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ stage: "New", region: "West", value: 0 });
    setModalOpen(true);
  };

  const openEdit = (lead: LeadRecord) => {
    setEditing(lead);
    form.setFieldsValue({
      title: lead.title,
      contactName: lead.contactName,
      companyName: lead.companyName || "",
      email: lead.email || "",
      phone: lead.phone || "",
      value: lead.value ?? 0,
      stage: lead.stage,
      source: lead.source || undefined,
      city: lead.city || "",
      state: lead.state || undefined,
      region: lead.region || undefined,
      assignedTo: getRefId(lead.assignedTo),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      if (editing) {
        await apiPut(`/api/leads/${getRecordId(editing)}`, values);
        message.success("Lead updated");
      } else {
        await apiPost("/api/leads", values);
        message.success("Lead created");
      }
      setModalOpen(false);
      fetchLeads(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to save lead");
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async (lead: LeadRecord) => {
    const id = getRecordId(lead);
    setConvertingId(id);
    try {
      await apiPost(`/api/leads/${id}/convert`, {});
      message.success(
        `Converted "${lead.title}" into Customer & Deal (${formatINR(lead.value || 0)})`,
      );
      fetchLeads(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to convert lead");
    } finally {
      setConvertingId(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await apiDelete(`/api/leads/${id}`);
      message.success(`Deleted lead "${title}"`);
      setLeads((prev) => prev.filter((l) => getRecordId(l) !== id));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete lead");
    }
  };

  const hasFilters = Boolean(search || stageFilter || regionFilter);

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
            Leads Pipeline
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#667085" }}>
            Track incoming prospects by stage &amp; Indian region, and convert to customers
          </p>
        </div>
        <Space size={10}>
          <div
            className="tabular-nums"
            style={{
              padding: "6px 12px",
              borderRadius: 10,
              background: "#EFF6FF",
              border: "1px solid #BFDBFE",
              fontSize: 12.5,
              color: "#1D4ED8",
              fontWeight: 600,
            }}
          >
            Active Pipeline: {formatINR(pipelineValue)}
          </div>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchLeads()}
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
              Add Lead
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
          placeholder="Search lead, contact, company, city..."
          style={{ width: 280, borderRadius: 10 }}
        />
        <Select
          allowClear
          value={stageFilter}
          onChange={setStageFilter}
          placeholder="Stage"
          style={{ minWidth: 140 }}
          options={LEAD_STAGES.map((s) => ({ label: s, value: s }))}
        />
        <Select
          allowClear
          value={regionFilter}
          onChange={setRegionFilter}
          placeholder="Region"
          style={{ minWidth: 140 }}
          options={SALES_REGIONS.map((r) => ({ label: r, value: r }))}
        />
        {hasFilters && (
          <Button
            type="link"
            size="small"
            onClick={() => {
              setSearch("");
              setStageFilter(undefined);
              setRegionFilter(undefined);
            }}
          >
            Clear filters
          </Button>
        )}
        <div style={{ marginLeft: "auto", fontSize: 12.5, color: "#667085" }}>
          <strong style={{ color: "#0F172A" }}>{filtered.length}</strong> of {leads.length}{" "}
          leads
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Could not load leads"
          description={error}
          action={
            <Button size="small" onClick={() => fetchLeads()}>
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
        <Table<LeadRecord>
          className="fintech-table"
          loading={loading}
          dataSource={filtered}
          rowKey={(r) => getRecordId(r)}
          scroll={{ x: 1340 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  hasFilters ? "No leads match your filters" : "No leads in pipeline yet"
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
                Showing {range[0]}-{range[1]} of {total} leads
              </span>
            ),
          }}
        >
          <Table.Column<LeadRecord>
            title="Lead"
            width={250}
            render={(_, record) => (
              <div>
                <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13.5 }}>
                  {record.title}
                </div>
                <div style={{ fontSize: 12, color: "#667085" }}>
                  {record.companyName || "—"}
                  {record.source ? ` • ${record.source}` : ""}
                </div>
              </div>
            )}
          />
          <Table.Column<LeadRecord>
            title="Contact"
            width={195}
            render={(_, record) => (
              <div>
                <div style={{ fontSize: 13, color: "#0F172A", fontWeight: 500 }}>
                  {record.contactName}
                </div>
                {record.phone && (
                  <div className="tabular-nums" style={{ fontSize: 11.5, color: "#667085" }}>
                    <PhoneOutlined style={{ marginRight: 4, fontSize: 10 }} />
                    {record.phone}
                  </div>
                )}
              </div>
            )}
          />
          <Table.Column<LeadRecord>
            title="Stage"
            width={120}
            render={(_, record) => {
              const st = STAGE_STYLE[record.stage] || STAGE_STYLE.New;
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
                  {record.stage}
                </span>
              );
            }}
          />
          <Table.Column<LeadRecord>
            title="Region / City"
            width={165}
            render={(_, record) => (
              <div>
                <Tag
                  style={{
                    borderRadius: 6,
                    fontSize: 11,
                    margin: 0,
                    background: "#F9FAFB",
                    border: "1px solid #EAECF0",
                    color: "#344054",
                  }}
                >
                  {record.region || "India"}
                </Tag>
                {record.city && (
                  <div style={{ fontSize: 11.5, color: "#667085", marginTop: 2 }}>
                    <EnvironmentOutlined style={{ fontSize: 10, marginRight: 3 }} />
                    {record.city}
                  </div>
                )}
              </div>
            )}
          />
          <Table.Column<LeadRecord>
            title="Value (INR)"
            align="right"
            width={155}
            sorter={(a, b) => (Number(a.value) || 0) - (Number(b.value) || 0)}
            render={(_, record) => (
              <span
                className="tabular-nums"
                style={{
                  fontWeight: 600,
                  color: "#059669",
                  background: "#ECFDF5",
                  padding: "4px 10px",
                  borderRadius: 9999,
                  fontSize: 12.5,
                }}
              >
                {formatINR(Number(record.value) || 0)}
              </span>
            )}
          />
          <Table.Column<LeadRecord>
            title="Assignee"
            width={155}
            render={(_, record) => {
              const name = getRefName(record.assignedTo);
              return name ? (
                <Space size={6}>
                  <CustomAvatar size={24} name={name} />
                  <span style={{ fontSize: 12.5, color: "#344054" }}>{name}</span>
                </Space>
              ) : (
                <span style={{ fontSize: 12, color: "#98A2B3" }}>Unassigned</span>
              );
            }}
          />
          <Table.Column<LeadRecord>
            title="Created"
            width={105}
            render={(_, record) => (
              <span className="tabular-nums" style={{ fontSize: 12, color: "#667085" }}>
                {record.createdAt ? formatDateDDMMYYYY(record.createdAt) : "—"}
              </span>
            )}
          />
          <Table.Column<LeadRecord>
            title="Actions"
            fixed="right"
            align="right"
            width={205}
            render={(_, record) => {
              const id = getRecordId(record);
              const isConverted = record.stage === "Won";
              return (
                <Space size={6}>
                  {canCreateOrEdit && !isConverted && (
                    <Popconfirm
                      title="Convert Lead to Customer & Deal?"
                      description={`Creates a Customer for ${record.contactName} and a Sale deal worth ${formatINR(record.value || 0)}.`}
                      okText="Convert"
                      onConfirm={() => handleConvert(record)}
                    >
                      <Button
                        size="small"
                        type="primary"
                        ghost
                        icon={<SwapOutlined />}
                        loading={convertingId === id}
                        style={{ borderRadius: 8, fontSize: 12, fontWeight: 500 }}
                      >
                        Convert
                      </Button>
                    </Popconfirm>
                  )}
                  {isConverted && (
                    <Tag
                      icon={<CheckCircleOutlined />}
                      color="success"
                      style={{ borderRadius: 9999, margin: 0, fontSize: 11 }}
                    >
                      Won
                    </Tag>
                  )}
                  {canCreateOrEdit && (
                    <Tooltip title="Edit lead">
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => openEdit(record)}
                        style={{ borderRadius: 8, width: 30, height: 30 }}
                      />
                    </Tooltip>
                  )}
                  {isAdmin && (
                    <Popconfirm
                      title={`Delete "${record.title}"?`}
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(id, record.title)}
                    >
                      <Tooltip title="Delete lead (Admin)">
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        title={
          <span style={{ fontWeight: 600, color: "#0F172A" }}>
            {editing ? "Edit Lead" : "Add New Lead"}
          </span>
        }
        okText={editing ? "Save Changes" : "Create Lead"}
        width={620}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 14 }}>
          <Row gutter={12}>
            <Col xs={24} sm={14}>
              <Form.Item
                name="title"
                label="Lead Title"
                rules={[{ required: true, message: "Lead title is required" }]}
              >
                <Input placeholder="e.g., Enterprise ERP Rollout — Phase 1" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="stage" label="Stage" rules={[{ required: true }]}>
                <Select options={LEAD_STAGES.map((s) => ({ label: s, value: s }))} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="contactName"
                label="Contact Name"
                rules={[{ required: true, message: "Contact name is required" }]}
              >
                <Input placeholder="e.g., Rajesh Iyer" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="companyName" label="Company Name">
                <Input placeholder="e.g., Kaveri FinServ" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="email"
                label="Email"
                rules={[{ type: "email", message: "Invalid email" }]}
              >
                <Input placeholder="rajesh@kaverifinserv.in" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="phone"
                label="Phone (+91)"
                rules={[normalizeIndianPhoneRule()]}
              >
                <Input placeholder="+91 98200 11223" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={10}>
              <Form.Item name="value" label="Estimated Value (₹ INR)">
                <InputNumber<number>
                  style={{ width: "100%" }}
                  min={0}
                  prefix="₹"
                  formatter={(val) =>
                    val !== undefined && val !== null
                      ? new Intl.NumberFormat("en-IN").format(Number(val))
                      : ""
                  }
                  parser={(val) => Number((val || "").replace(/[^\d.]/g, "")) || 0}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item name="region" label="Region">
                <Select options={SALES_REGIONS.map((r) => ({ label: r, value: r }))} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={7}>
              <Form.Item name="source" label="Source">
                <Select
                  allowClear
                  options={LEAD_SOURCES.map((s) => ({ label: s, value: s }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item name="city" label="City">
                <Input placeholder="e.g., Chennai" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="state" label="State">
                <Select
                  allowClear
                  showSearch
                  options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="assignedTo" label="Assign To">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Assignee"
                  options={employees.map((e) => ({
                    label: e.name,
                    value: getRecordId(e),
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};
