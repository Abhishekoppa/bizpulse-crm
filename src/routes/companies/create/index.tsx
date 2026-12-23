import React, { useState } from "react";
import { useNavigate } from "react-router";

import { Card, Col, Form, Input, InputNumber, Row, Select, Button, App, Space } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";

import { apiGet, apiPost } from "@/providers/bizpulse";
import { INDIAN_STATES, validateGSTIN } from "@/utilities";

import {
  BUSINESS_TYPE_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  getRecordId,
  gstinValidationRule,
  INDUSTRY_OPTIONS,
  normalizeIndianPhoneRule,
  type UserRef,
} from "../types";

export const CompanyCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [submitting, setSubmitting] = useState(false);
  const [employees, setEmployees] = useState<UserRef[]>([]);

  React.useEffect(() => {
    apiGet<{ data: UserRef[] }>("/api/employees")
      .then((res) => setEmployees(res?.data || []))
      .catch(() => {});
  }, []);

  const handleFinish = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    try {
      await apiPost("/api/companies", {
        ...values,
        country: "India",
        gstin:
          typeof values.gstin === "string" && values.gstin.trim()
            ? values.gstin.trim().toUpperCase()
            : undefined,
      });
      message.success("Company created successfully");
      navigate("/companies");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to create company");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <Space style={{ marginBottom: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/companies")}
          style={{ borderRadius: 10 }}
        >
          Back to Companies
        </Button>
      </Space>

      <Card
        className="fintech-card"
        title={
          <span style={{ fontSize: 16, fontWeight: 600, color: "#0F172A" }}>
            Create New Company
          </span>
        }
        style={{ maxWidth: 820 }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          initialValues={{ country: "India", totalRevenue: 0 }}
        >
          <Row gutter={16}>
            <Col xs={24} md={14}>
              <Form.Item
                name="name"
                label="Company Name"
                rules={[{ required: true, message: "Company name is required" }]}
              >
                <Input placeholder="e.g., Deccan Precision Systems Pvt Ltd" />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item
                name="gstin"
                label="GSTIN (Optional)"
                rules={[gstinValidationRule(validateGSTIN)]}
              >
                <Input
                  placeholder="29AABCU9603R1ZM"
                  maxLength={15}
                  style={{ textTransform: "uppercase", fontFamily: "monospace" }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={10}>
              <Form.Item
                name="industry"
                label="Industry"
                rules={[{ required: true, message: "Select an industry" }]}
              >
                <Select
                  showSearch
                  placeholder="Select industry"
                  options={INDUSTRY_OPTIONS.map((i) => ({ label: i, value: i }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={7}>
              <Form.Item name="companySize" label="Company Size">
                <Select allowClear placeholder="Select size" options={COMPANY_SIZE_OPTIONS} />
              </Form.Item>
            </Col>
            <Col xs={24} md={7}>
              <Form.Item name="businessType" label="Business Type">
                <Select allowClear placeholder="Select type" options={BUSINESS_TYPE_OPTIONS} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item
                name="city"
                label="City"
                rules={[{ required: true, message: "City is required" }]}
              >
                <Input placeholder="e.g., Pune" />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item
                name="state"
                label="State"
                rules={[{ required: true, message: "State is required" }]}
              >
                <Select
                  showSearch
                  placeholder="Select Indian state"
                  options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item name="country" label="Country">
                <Input disabled />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="phone"
                label="Phone (+91)"
                rules={[normalizeIndianPhoneRule()]}
              >
                <Input placeholder="+91 98201 44510" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="website" label="Website">
                <Input placeholder="https://company.in" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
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
            <Col xs={24} md={12}>
              <Form.Item name="salesOwner" label="Sales Owner">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Assign sales owner"
                  options={employees.map((e) => ({
                    label: `${e.name}${e.role ? ` (${e.role})` : ""}`,
                    value: getRecordId(e),
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Space style={{ marginTop: 8 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              style={{ borderRadius: 10, fontWeight: 500 }}
            >
              Create Company
            </Button>
            <Button onClick={() => navigate("/companies")} style={{ borderRadius: 10 }}>
              Cancel
            </Button>
          </Space>
        </Form>
      </Card>
    </div>
  );
};
