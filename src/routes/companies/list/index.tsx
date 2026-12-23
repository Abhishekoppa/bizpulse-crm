import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import {
  BankOutlined,
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  GlobalOutlined,
  PhoneOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Empty,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
} from "antd";

import { CustomAvatar } from "@/components/custom-avatar";
import { apiDelete, apiGet, useAuth, useSocketEvent } from "@/providers/bizpulse";
import { formatINR, INDIAN_STATES } from "@/utilities";

import {
  type CompanyRecord,
  getRecordId,
  getRefName,
  INDUSTRY_OPTIONS,
} from "../types";
import { CompanyCreateModal } from "./create-modal";

export const CompanyListPage: React.FC<React.PropsWithChildren> = ({ children }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { message } = App.useApp();

  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState<string | undefined>();
  const [industryFilter, setIndustryFilter] = useState<string | undefined>();
  const [cityFilter, setCityFilter] = useState<string | undefined>();
  const [createOpen, setCreateOpen] = useState(false);

  const isAdmin = user?.role === "Admin";
  const canCreateOrEdit = user?.role === "Admin" || user?.role === "Manager";

  const fetchCompanies = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ data: CompanyRecord[]; total?: number }>("/api/companies");
      setCompanies(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load companies");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  useSocketEvent("company:created", () => fetchCompanies(true));
  useSocketEvent("company:updated", () => fetchCompanies(true));
  useSocketEvent("company:deleted", () => fetchCompanies(true));
  useSocketEvent("demo:reset", () => fetchCompanies(true));

  const cityOptions = useMemo(() => {
    const unique = Array.from(
      new Set(companies.map((c) => c.city?.trim()).filter(Boolean) as string[]),
    ).sort();
    return unique.map((city) => ({ label: city, value: city }));
  }, [companies]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (stateFilter && c.state !== stateFilter) return false;
      if (industryFilter && c.industry !== industryFilter) return false;
      if (cityFilter && c.city !== cityFilter) return false;
      if (!q) return true;
      return [
        c.name,
        c.gstin,
        c.industry,
        c.city,
        c.state,
        c.phone,
        getRefName(c.salesOwner),
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [companies, search, stateFilter, industryFilter, cityFilter]);

  const totalRevenue = useMemo(
    () => filteredCompanies.reduce((sum, c) => sum + (Number(c.totalRevenue) || 0), 0),
    [filteredCompanies],
  );

  const handleDelete = async (id: string, name: string) => {
    try {
      await apiDelete(`/api/companies/${id}`);
      message.success(`Deleted ${name}`);
      setCompanies((prev) => prev.filter((c) => getRecordId(c) !== id));
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to delete company");
    }
  };

  const hasActiveFilters = Boolean(search || stateFilter || industryFilter || cityFilter);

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
              lineHeight: 1.25,
            }}
          >
            Companies
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#667085" }}>
            Manage Indian enterprise accounts, GSTIN compliance &amp; revenue pipeline
          </p>
        </div>
        <Space size={10}>
          <div
            className="tabular-nums"
            style={{
              padding: "6px 12px",
              borderRadius: 10,
              background: "#ECFDF5",
              border: "1px solid #D1FAE5",
              fontSize: 12.5,
              color: "#065F46",
              fontWeight: 600,
            }}
          >
            Total: {formatINR(totalRevenue)}
          </div>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => fetchCompanies()}
            style={{ borderRadius: 10 }}
          >
            Refresh
          </Button>
          {canCreateOrEdit && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
              style={{ borderRadius: 10, fontWeight: 500 }}
            >
              Add Company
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
          placeholder="Search company, GSTIN, city, owner..."
          style={{ width: 280, borderRadius: 10 }}
        />
        <Select
          allowClear
          showSearch
          value={industryFilter}
          onChange={setIndustryFilter}
          placeholder="Industry"
          style={{ minWidth: 170 }}
          options={INDUSTRY_OPTIONS.map((i) => ({ label: i, value: i }))}
        />
        <Select
          allowClear
          showSearch
          value={stateFilter}
          onChange={setStateFilter}
          placeholder="State"
          style={{ minWidth: 160 }}
          options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
        />
        <Select
          allowClear
          showSearch
          value={cityFilter}
          onChange={setCityFilter}
          placeholder="City"
          style={{ minWidth: 140 }}
          options={cityOptions}
        />
        {hasActiveFilters && (
          <Button
            type="link"
            size="small"
            onClick={() => {
              setSearch("");
              setStateFilter(undefined);
              setIndustryFilter(undefined);
              setCityFilter(undefined);
            }}
          >
            Clear filters
          </Button>
        )}
        <div style={{ marginLeft: "auto", fontSize: 12.5, color: "#667085" }}>
          <strong style={{ color: "#0F172A" }}>{filteredCompanies.length}</strong> of{" "}
          {companies.length} companies
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Could not load companies"
          description={error}
          action={
            <Button size="small" onClick={() => fetchCompanies()}>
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
        <Table<CompanyRecord>
          className="fintech-table"
          loading={loading}
          dataSource={filteredCompanies}
          rowKey={(record) => getRecordId(record)}
          scroll={{ x: 1180 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  hasActiveFilters
                    ? "No companies match your filters"
                    : "No companies added yet"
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
                Showing {range[0]}-{range[1]} of {total} companies
              </span>
            ),
          }}
        >
          <Table.Column<CompanyRecord>
            title="Company"
            dataIndex="name"
            width={250}
            sorter={(a, b) => (a.name || "").localeCompare(b.name || "")}
            render={(_, record) => (
              <Space size={12}>
                <CustomAvatar
                  shape="square"
                  size={36}
                  name={record.name}
                  src={record.avatarUrl}
                  style={{ borderRadius: 10, fontWeight: 600 }}
                />
                <div>
                  <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13.5 }}>
                    {record.name}
                  </div>
                  <div style={{ fontSize: 12, color: "#667085", display: "flex", gap: 8 }}>
                    <span>{record.industry || "General"}</span>
                    {record.website && (
                      <a
                        href={
                          record.website.startsWith("http")
                            ? record.website
                            : `https://${record.website}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "#1D4ED8", display: "inline-flex", alignItems: "center", gap: 3 }}
                      >
                        <GlobalOutlined style={{ fontSize: 11 }} />
                        Site
                      </a>
                    )}
                  </div>
                </div>
              </Space>
            )}
          />
          <Table.Column<CompanyRecord>
            title="GSTIN"
            dataIndex="gstin"
            width={185}
            render={(gstin?: string) =>
              gstin ? (
                <Tag
                  style={{
                    fontFamily: "monospace",
                    fontSize: 11.5,
                    borderRadius: 6,
                    background: "#F9FAFB",
                    border: "1px solid #EAECF0",
                    color: "#344054",
                    margin: 0,
                  }}
                >
                  {gstin}
                </Tag>
              ) : (
                <span style={{ fontSize: 12, color: "#98A2B3" }}>Unregistered</span>
              )
            }
          />
          <Table.Column<CompanyRecord>
            title="Location"
            width={190}
            render={(_, record) => (
              <div>
                <div style={{ fontSize: 13, color: "#0F172A", display: "flex", alignItems: "center", gap: 5 }}>
                  <EnvironmentOutlined style={{ color: "#667085", fontSize: 12 }} />
                  {[record.city, record.state].filter(Boolean).join(", ") || "India"}
                </div>
                {record.phone && (
                  <div className="tabular-nums" style={{ fontSize: 11.5, color: "#667085", marginTop: 2 }}>
                    <PhoneOutlined style={{ fontSize: 10, marginRight: 4 }} />
                    {record.phone}
                  </div>
                )}
              </div>
            )}
          />
          <Table.Column<CompanyRecord>
            title="Sales Owner"
            width={175}
            render={(_, record) => {
              const ownerName = getRefName(record.salesOwner);
              if (!ownerName) {
                return <span style={{ fontSize: 12, color: "#98A2B3" }}>Unassigned</span>;
              }
              return (
                <Space size={8}>
                  <CustomAvatar size={24} name={ownerName} />
                  <span style={{ fontSize: 13, color: "#344054" }}>{ownerName}</span>
                </Space>
              );
            }}
          />
          <Table.Column<CompanyRecord>
            title="Revenue (INR)"
            dataIndex="totalRevenue"
            align="right"
            width={170}
            sorter={(a, b) => (Number(a.totalRevenue) || 0) - (Number(b.totalRevenue) || 0)}
            render={(value?: number) => {
              const amount = Number(value) || 0;
              return (
                <span
                  className="tabular-nums"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    fontSize: 13,
                    fontWeight: 600,
                    color: amount > 0 ? "#059669" : "#667085",
                    backgroundColor: amount > 0 ? "#ECFDF5" : "#F2F4F7",
                    padding: "4px 10px",
                    borderRadius: 9999,
                  }}
                >
                  {formatINR(amount)}
                </span>
              );
            }}
          />
          <Table.Column<CompanyRecord>
            title="Type"
            width={100}
            render={(_, record) =>
              record.businessType ? (
                <Tag
                  color="blue"
                  style={{ borderRadius: 6, fontSize: 11.5, margin: 0, fontWeight: 500 }}
                >
                  <BankOutlined style={{ marginRight: 4 }} />
                  {record.businessType}
                </Tag>
              ) : (
                <span style={{ color: "#98A2B3", fontSize: 12 }}>—</span>
              )
            }
          />
          <Table.Column<CompanyRecord>
            title="Actions"
            fixed="right"
            align="right"
            width={110}
            render={(_, record) => {
              const id = getRecordId(record);
              return (
                <Space size={6}>
                  <Tooltip title={canCreateOrEdit ? "Edit company" : "View company"}>
                    <Button
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => navigate(`/companies/edit/${id}`)}
                      style={{ borderRadius: 8, width: 32, height: 32 }}
                    />
                  </Tooltip>
                  {isAdmin && (
                    <Popconfirm
                      title={`Delete ${record.name}?`}
                      description="This action permanently removes the company record."
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(id, record.name)}
                    >
                      <Tooltip title="Delete company (Admin)">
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

      <CompanyCreateModal
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onSuccess={() => fetchCompanies(true)}
      />
      {children}
    </div>
  );
};
