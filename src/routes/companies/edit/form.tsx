import React, { useCallback, useEffect, useState } from "react";

import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Skeleton,
  Space,
} from "antd";

import { CustomAvatar } from "@/components/custom-avatar";
import { apiGet, apiPut, useAuth } from "@/providers/bizpulse";
import { INDIAN_STATES, validateGSTIN } from "@/utilities";

import {
  BUSINESS_TYPE_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  type CompanyRecord,
  getRecordId,
  getRefId,
  gstinValidationRule,
  INDUSTRY_OPTIONS,
  normalizeIndianPhoneRule,
  type UserRef,
} from "../types";

interface CompanyFormProps {
  companyId: string;
  onUpdated?: (company: CompanyRecord) => void;
}

export const CompanyForm: React.FC<CompanyFormProps> = ({ companyId, onUpdated }) => {
  const [form] = Form.useForm();
  const { user } = useAuth();
  const { message } = App.useApp();

  const [company, setCompany] = useState<CompanyRecord | null>(null);
  const [employees, setEmployees] = useState<UserRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEdit = user?.role === "Admin" || user?.role === "Manager";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [compRes, empRes] = await Promise.all([
        apiGet<{ data: CompanyRecord }>(`/api/companies/${companyId}`),
        apiGet<{ data: UserRef[] }>("/api/employees"),
      ]);
      const data = compRes?.data;
      setCompany(data);
      setEmployees(empRes?.data || []);
      form.setFieldsValue({
        name: data.name,
        gstin: data.gstin || "",
        industry: data.industry,
        companySize: data.companySize,
        businessType: data.businessType,
        city: data.city,
        state: data.state,
        country: "India",
        website: data.website,
        phone: data.phone,
        totalRevenue: data.totalRevenue ?? 0,
        salesOwner: getRefId(data.salesOwner),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load company details");
    } finally {
      setLoading(false);
    }
  }, [companyId, form]);

  useEffect(() => {
    if (companyId) loadData();
  }, [companyId, loadData]);

  const handleSave = async (values: Record<string, unknown>) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        country: "India",
        gstin:
          typeof values.gstin === "string" && values.gstin.trim()
            ? values.gstin.trim().toUpperCase()
            : "",
      };
      const res = await apiPut<{ data: CompanyRecord }>(
        `/api/companies/${companyId}`,
        payload,
      );
      if (res?.data) {
        setCompany(res.data);
        onUpdated?.(res.data);
      }
      message.success("Company updated successfully");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to update company");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="fintech-card">
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (error || !company) {
    return (
      <Alert
        type="error"
        showIcon
        message="Unable to load company"
        description={error || "Company not found"}
        action={<Button onClick={loadData}>Retry</Button>}
        style={{ borderRadius: 12 }}
      />
    );
  }

  return (
    <Card
      className="fintech-card"
      title={
        <Space size={12}>
          <CustomAvatar shape="square" size={38} name={company.name} src={company.avatarUrl} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#0F172A" }}>
              {company.name}
            </div>
            <div style={{ fontSize: 12, color: "#667085", fontWeight: 400 }}>
              {company.city ? `${company.city}, ${company.state || "India"}` : "India"}
            </div>
          </div>
        </Space>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSave}
        disabled={!canEdit}
      >
        <Row gutter={14}>
          <Col xs={24} sm={14}>
            <Form.Item
              name="name"
              label="Company Name"
              rules={[{ required: true, message: "Company name is required" }]}
            >
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} sm={10}>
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
          </Col>
        </Row>

        <Row gutter={14}>
          <Col xs={24} sm={12}>
            <Form.Item name="industry" label="Industry">
              <Select
                showSearch
                options={INDUSTRY_OPTIONS.map((i) => ({ label: i, value: i }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="companySize" label="Size">
              <Select allowClear options={COMPANY_SIZE_OPTIONS} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="businessType" label="Type">
              <Select allowClear options={BUSINESS_TYPE_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={14}>
          <Col xs={24} sm={8}>
            <Form.Item name="city" label="City">
              <Input placeholder="Mumbai" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={10}>
            <Form.Item name="state" label="State">
              <Select
                showSearch
                options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="country" label="Country">
              <Input disabled />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={14}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="phone"
              label="Phone (+91)"
              rules={[normalizeIndianPhoneRule()]}
            >
              <Input placeholder="+91 98201 44510" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="website" label="Website">
              <Input placeholder="https://example.in" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={14}>
          <Col xs={24} sm={12}>
            <Form.Item name="totalRevenue" label="Annual Revenue (₹ INR)">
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
          <Col xs={24} sm={12}>
            <Form.Item name="salesOwner" label="Sales Owner">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="Assign owner"
                options={employees.map((e) => ({
                  label: `${e.name}${e.role ? ` (${e.role})` : ""}`,
                  value: getRecordId(e),
                }))}
              />
            </Form.Item>
          </Col>
        </Row>

        {canEdit && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
              style={{ borderRadius: 10, fontWeight: 500 }}
            >
              Save Changes
            </Button>
          </div>
        )}
      </Form>
    </Card>
  );
};
