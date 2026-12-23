import React, { useCallback, useEffect, useState } from "react";

import { MailOutlined, PhoneOutlined, TeamOutlined } from "@ant-design/icons";
import { Card, Empty, Space, Table, Tag } from "antd";

import { CustomAvatar } from "@/components/custom-avatar";
import { apiGet, useSocketEvent } from "@/providers/bizpulse";

import { getRecordId, getRefId } from "../types";

interface CompanyCustomer {
  _id: string;
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  status?: string;
  city?: string;
  state?: string;
  company?: { _id?: string; id?: string; name?: string } | string | null;
}

const STATUS_COLORS: Record<string, string> = {
  Active: "green",
  VIP: "blue",
  Prospect: "gold",
  Inactive: "default",
  New: "cyan",
  Churned: "red",
};

export const CompanyContactsTable: React.FC<{ companyId: string }> = ({ companyId }) => {
  const [contacts, setContacts] = useState<CompanyCustomer[]>([]);
  const [loading, setLoading] = useState(true);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<{ data: CompanyCustomer[] }>("/api/customers");
      const list = Array.isArray(res?.data) ? res.data : [];
      setContacts(list.filter((c) => getRefId(c.company) === companyId));
    } catch {
      setContacts([]);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    if (companyId) loadContacts();
  }, [companyId, loadContacts]);

  useSocketEvent("customer:created", () => loadContacts());
  useSocketEvent("customer:updated", () => loadContacts());
  useSocketEvent("customer:deleted", () => loadContacts());
  useSocketEvent("demo:reset", () => loadContacts());

  return (
    <Card
      className="fintech-card"
      title={
        <Space>
          <TeamOutlined style={{ color: "#1D4ED8" }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: "#0F172A" }}>
            Linked Customers
          </span>
        </Space>
      }
      extra={
        <Tag style={{ borderRadius: 9999, margin: 0, fontWeight: 600 }}>
          {contacts.length}
        </Tag>
      }
      styles={{ body: { padding: 0 } }}
    >
      <Table<CompanyCustomer>
        className="fintech-table"
        loading={loading}
        dataSource={contacts}
        rowKey={(r) => getRecordId(r)}
        pagination={{ pageSize: 8, hideOnSinglePage: true }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No customers linked to this company yet"
            />
          ),
        }}
      >
        <Table.Column<CompanyCustomer>
          title="Customer"
          render={(_, record) => (
            <Space size={10}>
              <CustomAvatar size={30} name={record.name} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>
                  {record.name}
                </div>
                <div style={{ fontSize: 11.5, color: "#667085" }}>
                  {record.jobTitle || "Contact"}
                </div>
              </div>
            </Space>
          )}
        />
        <Table.Column<CompanyCustomer>
          title="Contact"
          render={(_, record) => (
            <div style={{ fontSize: 12 }}>
              {record.email && (
                <div style={{ color: "#344054" }}>
                  <MailOutlined style={{ marginRight: 5, color: "#98A2B3" }} />
                  {record.email}
                </div>
              )}
              {record.phone && (
                <div className="tabular-nums" style={{ color: "#667085", marginTop: 2 }}>
                  <PhoneOutlined style={{ marginRight: 5, color: "#98A2B3" }} />
                  {record.phone}
                </div>
              )}
            </div>
          )}
        />
        <Table.Column<CompanyCustomer>
          title="Status"
          width={100}
          render={(_, record) => (
            <Tag
              color={STATUS_COLORS[record.status || "Active"] || "default"}
              style={{ borderRadius: 9999, margin: 0, fontWeight: 500 }}
            >
              {record.status || "Active"}
            </Tag>
          )}
        />
      </Table>
    </Card>
  );
};
