import React, { useCallback, useEffect, useState } from "react";

import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from "antd";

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

interface CompanyCreateModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess?: () => void;
}

export const CompanyCreateModal: React.FC<CompanyCreateModalProps> = ({
  open,
  onCancel,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [submitting, setSubmitting] = useState(false);
  const [employees, setEmployees] = useState<UserRef[]>([]);

  const loadEmployees = useCallback(async () => {
    try {
      const res = await apiGet<{ data: UserRef[] }>("/api/employees");
      setEmployees(res?.data || []);
    } catch {
      // Non-blocking fallback
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadEmployees();
      form.resetFields();
      form.setFieldsValue({ country: "India", totalRevenue: 0 });
    }
  }, [open, loadEmployees, form]);

  const handleSubmit = async (values: Record<string, unknown>) => {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        country: "India",
        gstin:
          typeof values.gstin === "string" && values.gstin.trim()
            ? values.gstin.trim().toUpperCase()
            : undefined,
      };
      await apiPost("/api/companies", payload);
      message.success("Company created successfully");
      form.resetFields();
      onSuccess?.();
      onCancel();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create company";
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={submitting}
      title={
        <div style={{ fontSize: 16, fontWeight: 600, color: "#0F172A" }}>
          Add New Company
        </div>
      }
      okText="Create Company"
      width={620}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        style={{ marginTop: 16 }}
        initialValues={{ country: "India", totalRevenue: 0 }}
      >
        <Row gutter={14}>
          <Col xs={24} sm={14}>
            <Form.Item
              name="name"
              label="Company Name"
              rules={[{ required: true, message: "Company name is required" }]}
            >
              <Input placeholder="e.g., Sahyadri Logistics Pvt Ltd" />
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
                style={{ textTransform: "uppercase", fontFamily: "monospace" }}
                maxLength={15}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={14}>
          <Col xs={24} sm={12}>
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
          <Col xs={24} sm={6}>
            <Form.Item name="companySize" label="Size">
              <Select placeholder="Size" options={COMPANY_SIZE_OPTIONS} allowClear />
            </Form.Item>
          </Col>
          <Col xs={24} sm={6}>
            <Form.Item name="businessType" label="Type">
              <Select placeholder="Type" options={BUSINESS_TYPE_OPTIONS} allowClear />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={14}>
          <Col xs={24} sm={8}>
            <Form.Item
              name="city"
              label="City"
              rules={[{ required: true, message: "City is required" }]}
            >
              <Input placeholder="e.g., Bengaluru" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={10}>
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
          <Col xs={24} sm={6}>
            <Form.Item name="country" label="Country">
              <Input disabled value="India" />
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
            <Form.Item name="totalRevenue" label="Annual Revenue / Pipeline (₹ INR)">
              <InputNumber<number>
                style={{ width: "100%" }}
                min={0}
                prefix="₹"
                placeholder="25,00,000"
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
                options={employees.map((emp) => ({
                  label: `${emp.name}${emp.role ? ` (${emp.role})` : ""}`,
                  value: getRecordId(emp),
                }))}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
