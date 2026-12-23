import React, { useCallback, useEffect, useMemo, useState } from "react";

import { Column } from "@ant-design/plots";
import {
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  RiseOutlined,
  SearchOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  DatePicker,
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
import dayjs from "dayjs";

import { CustomAvatar } from "@/components/custom-avatar";
import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  useAuth,
  useSocketEvent,
} from "@/providers/bizpulse";
import { formatDateDDMMYYYY, formatINR, SALES_REGIONS } from "@/utilities";

import {
  type CompanyRecord,
  getRecordId,
  getRefId,
  getRefName,
  type UserRef,
} from "../companies/types";

interface SaleRecord {
  _id: string;
  id?: string;
  title: string;
  amount: number;
  company?: CompanyRecord | string | null;
  customer?: { _id?: string; id?: string; name?: string } | string | null;
  status: "Open" | "Won" | "Lost";
  closeDate?: string;
  region?: "North" | "South" | "East" | "West" | "Central";
  owner?: UserRef | string | null;
  createdAt?: string;
}

interface CustomerOption {
  _id: string;
  id?: string;
  name: string;
}

const SALE_STATUSES = ["Open", "Won", "Lost"] as const;

const STATUS_STYLE: Record<string, { color: string; bg: string; border: string }> = {
  Won: { color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
  Open: { color: "#1D4ED8", bg: "#EFF6FF", border: "#BFDBFE" },
  Lost: { color: "#DC2626", bg: "#FEF2F2", border: "#FECACA" },
};

function formatCompactINR(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount}`;
}

export const SalesPage: React.FC = () => {
  const { user } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [employees, setEmployees] = useState<UserRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [regionFilter, setRegionFilter] = useState<string | undefined>();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SaleRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [closingId, setClosingId] = useState<string | null>(null);

  const isAdmin = user?.role === "Admin";
  const canCreateOrEdit = user?.role === "Admin" || user?.role === "Manager";

  const fetchSales = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ data: SaleRecord[] }>("/api/sales");
      setSales(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sales deals");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchLookups = useCallback(async () => {
    try {
      const [compRes, custRes, empRes] = await Promise.all([
        apiGet<{ data: CompanyRecord[] }>("/api/companies"),
        apiGet<{ data: CustomerOption[] }>("/api/customers"),
        apiGet<{ data: UserRef[] }>("/api/employees"),
      ]);
      setCompanies(compRes?.data || []);
      setCustomers(custRes?.data || []);
      setEmployees(empRes?.data || []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchSales();
    fetchLookups();
  }, [fetchSales, fetchLookups]);

  useSocketEvent("sale:created", () => fetchSales(true));
  useSocketEvent("sale:updated", () => fetchSales(true));
  useSocketEvent("sale:deleted", () => fetchSales(true));
  useSocketEvent("demo:reset", () => {
    fetchSales(true);
    fetchLookups();
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (statusFilter && s.status !== statusFilter) return false;
      if (regionFilter && s.region !== regionFilter) return false;
      if (!q) return true;
      return [
        s.title,
        s.region,
        getRefName(s.company),
        getRefName(s.customer),
        getRefName(s.owner),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [sales, search, statusFilter, regionFilter]);

  const kpis = useMemo(() => {
    const wonDeals = sales.filter((s) => s.status === "Won");
    const openDeals = sales.filter((s) => s.status === "Open");
    const lostDeals = sales.filter((s) => s.status === "Lost");
    const totalWon = wonDeals.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const openPipeline = openDeals.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const closedCount = wonDeals.length + lostDeals.length;
    const winRate = closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;
    return {
      totalWon,
      openPipeline,
      winRate,
      wonCount: wonDeals.length,
      openCount: openDeals.length,
    };
  }, [sales]);

  const regionChartData = useMemo(() => {
    const totals: Record<string, number> = {};
    SALES_REGIONS.forEach((r) => {
      totals[r] = 0;
    });
    sales.forEach((s) => {
      if (s.status === "Lost") return;
      const region = s.region || "West";
      totals[region] = (totals[region] || 0) + (Number(s.amount) || 0);
    });
    return SALES_REGIONS.map((region) => ({
      region,
      amount: totals[region] || 0,
    }));
  }, [sales]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      status: "Open",
      region: "West",
      amount: 0,
      closeDate: dayjs().add(14, "day"),
    });
    setModalOpen(true);
  };

  const openEdit = (sale: SaleRecord) => {
    setEditing(sale);
    form.setFieldsValue({
      title: sale.title,
      amount: sale.amount,
      company: getRefId(sale.company),
      customer: getRefId(sale.customer),
      status: sale.status,
      region: sale.region || "West",
      owner: getRefId(sale.owner),
      closeDate: sale.closeDate ? dayjs(sale.closeDate) : undefined,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        closeDate:
          values.closeDate && dayjs.isDayjs(values.closeDate)
            ? values.closeDate.toISOString()
            : values.closeDate,
      };
      if (editing) {
        await apiPut(`/api/sales/${getRecordId(editing)}`, payload);
        message.success("Sales deal updated");
      } else {
        await apiPost("/api/sales", payload);
        message.success("Sales deal created");
      }
      setModalOpen(false);
      fetchSales(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to save deal");
    } finally {
      setSaving(false);
    }
  };

  const handleCloseAsWon = async (sale: SaleRecord) => {
    const id = getRecordId(sale);
    setClosingId(id);
    try {
      await apiPut(`/api/sales/${id}`, {
        status: "Won",
        closeDate: new Date().toISOString(),
      });
      message.success(`Closed "${sale.title}" as Won (${formatINR(sale.amount)})`);
      fetchSales(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to close deal");
    } finally {
      setClosingId(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await apiDelete(`/api/sales/${id}`);
      message.success(`Deleted "${title}"`);
      setSales((prev) => prev.filter((s) => getRecordId(s) !== id));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete deal");
    }
  };

  const hasFilters = Boolean(search || statusFilter || regionFilter);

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
            Sales &amp; Deals
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#667085" }}>
            Track revenue pipeline, regional performance &amp; closed deals in INR
          </p>
        </div>
        <Space size={10}>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchSales()}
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
              Add Deal
            </Button>
          )}
        </Space>
      </div>

      {/* KPI Strip + Regional Chart */}
      <Row gutter={[16, 16]} style={{ marginBottom: 18 }}>
        <Col xs={24} lg={14}>
          <Row gutter={[16, 16]} style={{ height: "100%" }}>
            <Col xs={24} sm={8}>
              <Card className="fintech-card" style={{ height: "100%" }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "#667085",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <TrophyOutlined style={{ color: "#059669" }} />
                  Total Won Revenue
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: "#0F172A",
                    marginTop: 8,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {formatINR(kpis.totalWon)}
                </div>
                <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 500 }}>
                  {kpis.wonCount} closed-won deals
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card className="fintech-card" style={{ height: "100%" }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "#667085",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <RiseOutlined style={{ color: "#1D4ED8" }} />
                  Open Pipeline
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: "#0F172A",
                    marginTop: 8,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {formatINR(kpis.openPipeline)}
                </div>
                <div style={{ fontSize: 12, color: "#1D4ED8", marginTop: 4, fontWeight: 500 }}>
                  {kpis.openCount} active opportunities
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card className="fintech-card" style={{ height: "100%" }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: "#667085",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <CheckCircleOutlined style={{ color: "#D97706" }} />
                  Win Rate
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: "#0F172A",
                    marginTop: 8,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {kpis.winRate}%
                </div>
                <div style={{ fontSize: 12, color: "#667085", marginTop: 4 }}>
                  Won vs. closed deals
                </div>
              </Card>
            </Col>
          </Row>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            className="fintech-card"
            styles={{ body: { padding: "12px 16px 8px" } }}
          >
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: "#0F172A",
                marginBottom: 8,
              }}
            >
              Pipeline &amp; Won Revenue by Region (INR)
            </div>
            <div style={{ height: 118 }}>
              <Column
                data={regionChartData}
                xField="region"
                yField="amount"
                autoFit
                color="#1D4ED8"
                columnStyle={{ radius: [6, 6, 0, 0] }}
                xAxis={{
                  line: null,
                  tickLine: null,
                  label: { style: { fill: "#667085", fontSize: 11 } },
                }}
                yAxis={{
                  label: {
                    style: { fill: "#98A2B3", fontSize: 10 },
                    formatter: (val) => formatCompactINR(Number(val)),
                  },
                  grid: {
                    line: { style: { stroke: "#EAECF0", lineDash: [4, 4] } },
                  },
                }}
                tooltip={{
                  formatter: (datum) => ({
                    name: datum.region,
                    value: formatINR(Number(datum.amount) || 0),
                  }),
                }}
              />
            </div>
          </Card>
        </Col>
      </Row>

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
          placeholder="Search deal title, company, owner..."
          style={{ width: 280, borderRadius: 10 }}
        />
        <Select
          allowClear
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="Status"
          style={{ minWidth: 130 }}
          options={SALE_STATUSES.map((s) => ({ label: s, value: s }))}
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
              setStatusFilter(undefined);
              setRegionFilter(undefined);
            }}
          >
            Clear filters
          </Button>
        )}
        <div style={{ marginLeft: "auto", fontSize: 12.5, color: "#667085" }}>
          <strong style={{ color: "#0F172A" }}>{filtered.length}</strong> of {sales.length}{" "}
          deals
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Could not load sales deals"
          description={error}
          action={
            <Button size="small" onClick={() => fetchSales()}>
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
        <Table<SaleRecord>
          className="fintech-table"
          loading={loading}
          dataSource={filtered}
          rowKey={(r) => getRecordId(r)}
          scroll={{ x: 1180 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  hasFilters ? "No deals match your filters" : "No sales deals yet"
                }
              />
            ),
          }}
          pagination={{
            pageSize: 12,
            showSizeChanger: true,
            style: { padding: "12px 18px", margin: 0 },
            showTotal: (total, range) => (
              <span style={{ fontSize: 12.5, color: "#667085" }}>
                Showing {range[0]}-{range[1]} of {total} deals
              </span>
            ),
          }}
        >
          <Table.Column<SaleRecord>
            title="Deal"
            width={260}
            render={(_, record) => (
              <div>
                <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13.5 }}>
                  {record.title}
                </div>
                <div style={{ fontSize: 12, color: "#667085" }}>
                  {[getRefName(record.company), getRefName(record.customer)]
                    .filter(Boolean)
                    .join(" • ") || "Direct Deal"}
                </div>
              </div>
            )}
          />
          <Table.Column<SaleRecord>
            title="Amount (INR)"
            align="right"
            width={165}
            sorter={(a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0)}
            render={(_, record) => (
              <span
                className="tabular-nums"
                style={{
                  fontWeight: 600,
                  color: record.status === "Won" ? "#059669" : "#0F172A",
                  background: record.status === "Won" ? "#ECFDF5" : "#F2F4F7",
                  padding: "4px 10px",
                  borderRadius: 9999,
                  fontSize: 13,
                }}
              >
                {formatINR(Number(record.amount) || 0)}
              </span>
            )}
          />
          <Table.Column<SaleRecord>
            title="Status"
            width={105}
            render={(_, record) => {
              const st = STATUS_STYLE[record.status] || STATUS_STYLE.Open;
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
                  {record.status}
                </span>
              );
            }}
          />
          <Table.Column<SaleRecord>
            title="Region"
            width={110}
            render={(_, record) => (
              <Tag
                style={{
                  borderRadius: 6,
                  background: "#F9FAFB",
                  border: "1px solid #EAECF0",
                  margin: 0,
                }}
              >
                {record.region || "West"}
              </Tag>
            )}
          />
          <Table.Column<SaleRecord>
            title="Close Date"
            width={125}
            render={(_, record) => (
              <span className="tabular-nums" style={{ fontSize: 12.5, color: "#475467" }}>
                {record.closeDate ? formatDateDDMMYYYY(record.closeDate) : "—"}
              </span>
            )}
          />
          <Table.Column<SaleRecord>
            title="Owner"
            width={160}
            render={(_, record) => {
              const name = getRefName(record.owner);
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
          <Table.Column<SaleRecord>
            title="Actions"
            fixed="right"
            align="right"
            width={220}
            render={(_, record) => {
              const id = getRecordId(record);
              return (
                <Space size={6}>
                  {canCreateOrEdit && record.status === "Open" && (
                    <Button
                      size="small"
                      type="primary"
                      ghost
                      icon={<CheckCircleOutlined />}
                      loading={closingId === id}
                      onClick={() => handleCloseAsWon(record)}
                      style={{
                        borderRadius: 8,
                        fontSize: 12,
                        borderColor: "#059669",
                        color: "#059669",
                      }}
                    >
                      Close Won
                    </Button>
                  )}
                  {canCreateOrEdit && (
                    <Tooltip title="Edit deal">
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
                      <Tooltip title="Delete deal (Admin)">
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
            {editing ? "Edit Sales Deal" : "Create New Deal"}
          </span>
        }
        okText={editing ? "Save Changes" : "Create Deal"}
        width={580}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 14 }}>
          <Form.Item
            name="title"
            label="Deal Title"
            rules={[{ required: true, message: "Deal title is required" }]}
          >
            <Input placeholder="e.g., Annual Cloud Licensing — Infosys Partner" />
          </Form.Item>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="amount"
                label="Deal Amount (₹ INR)"
                rules={[{ required: true, message: "Enter deal amount" }]}
              >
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
            <Col xs={24} sm={6}>
              <Form.Item name="status" label="Status">
                <Select options={SALE_STATUSES.map((s) => ({ label: s, value: s }))} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={6}>
              <Form.Item name="region" label="Region">
                <Select options={SALES_REGIONS.map((r) => ({ label: r, value: r }))} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="company" label="Company">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select company"
                  options={companies.map((c) => ({
                    label: c.name,
                    value: getRecordId(c),
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="customer" label="Customer">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select customer"
                  options={customers.map((c) => ({
                    label: c.name,
                    value: getRecordId(c),
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="closeDate" label="Close Date (DD/MM/YYYY)">
                <DatePicker style={{ width: "100%" }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="owner" label="Deal Owner">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Assign owner"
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
