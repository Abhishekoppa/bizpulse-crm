import React, { useEffect, useState } from "react";

import { CloseOutlined } from "@ant-design/icons";
import {
  App as AntdApp,
  Button,
  Card,
  Col,
  Drawer,
  Form,
  Input,
  Row,
  Select,
  Tag,
} from "antd";

import { apiPut, useAuth } from "@/providers/bizpulse";
import {
  getNameInitials,
  INDIAN_STATES,
  SALES_REGIONS,
} from "@/utilities";

import { CustomAvatar } from "../../custom-avatar";
import { Text } from "../../text";

type Props = {
  opened: boolean;
  setOpened: (opened: boolean) => void;
  userId?: string;
};

type AccountFormValues = {
  name: string;
  jobTitle?: string;
  phone?: string;
  city?: string;
  state?: string;
  region?: string;
};

export const AccountSettings: React.FC<Props> = ({
  opened,
  setOpened,
  userId,
}) => {
  const { user, updateUser } = useAuth();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<AccountFormValues>();
  const [saving, setSaving] = useState(false);

  const targetId = userId || user?.id || user?._id || "";

  useEffect(() => {
    if (opened && user) {
      form.setFieldsValue({
        name: user.name,
        jobTitle: user.jobTitle || "",
        phone: user.phone || "",
        city: user.city || "",
        state: user.state || undefined,
        region: user.region || undefined,
      });
    }
  }, [opened, user, form]);

  const closeModal = () => {
    setOpened(false);
  };

  const handleFinish = async (values: AccountFormValues) => {
    if (!targetId) return;
    setSaving(true);
    try {
      const res = await apiPut<{ data?: Record<string, unknown> }>(
        `/api/employees/${targetId}`,
        values,
      );
      if (res?.data && typeof res.data === "object") {
        updateUser({
          ...values,
          name:
            typeof res.data.name === "string" ? res.data.name : values.name,
          jobTitle:
            typeof res.data.jobTitle === "string"
              ? res.data.jobTitle
              : values.jobTitle,
          phone:
            typeof res.data.phone === "string" ? res.data.phone : values.phone,
          city:
            typeof res.data.city === "string" ? res.data.city : values.city,
          state:
            typeof res.data.state === "string" ? res.data.state : values.state,
          region:
            typeof res.data.region === "string"
              ? res.data.region
              : values.region,
        });
      } else {
        updateUser(values);
      }
      message.success("Profile updated successfully");
      setOpened(false);
    } catch (err) {
      message.error(
        err instanceof Error ? err.message : "Failed to update profile",
      );
    } finally {
      setSaving(false);
    }
  };

  const roleColor =
    user?.role === "Admin"
      ? { bg: "#EFF6FF", color: "#1D4ED8", border: "#BFDBFE" }
      : user?.role === "Manager"
        ? { bg: "#ECFDF5", color: "#059669", border: "#A7F3D0" }
        : { bg: "#F2F4F7", color: "#344054", border: "#EAECF0" };

  return (
    <Drawer
      onClose={closeModal}
      open={opened}
      width={520}
      styles={{
        body: { background: "#F6F7F9", padding: 0 },
        header: { display: "none" },
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px",
          backgroundColor: "#FFFFFF",
          borderBottom: "1px solid #EAECF0",
        }}
      >
        <div>
          <Text strong style={{ fontSize: 16, color: "#0F172A" }}>
            Account Settings
          </Text>
          <div style={{ fontSize: 12, color: "#667085", marginTop: 2 }}>
            Manage your BizPulse profile and contact details
          </div>
        </div>
        <Button
          type="text"
          shape="circle"
          icon={<CloseOutlined />}
          onClick={closeModal}
        />
      </div>

      <div style={{ padding: 24 }}>
        <Card className="fintech-card" styles={{ body: { padding: 24 } }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 24,
              paddingBottom: 20,
              borderBottom: "1px solid #F2F4F7",
            }}
          >
            <CustomAvatar
              shape="square"
              src={user?.avatarUrl}
              name={getNameInitials(user?.name || "")}
              style={{
                width: 60,
                height: 60,
                borderRadius: 14,
                backgroundColor: "#1D4ED8",
                fontSize: 20,
                fontWeight: 600,
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: 16, fontWeight: 600, color: "#0F172A" }}>
                  {user?.name || "Team Member"}
                </span>
                {user?.role && (
                  <Tag
                    style={{
                      margin: 0,
                      fontSize: 11,
                      fontWeight: 600,
                      borderRadius: 9999,
                      background: roleColor.bg,
                      color: roleColor.color,
                      borderColor: roleColor.border,
                    }}
                  >
                    {user.role}
                  </Tag>
                )}
              </div>
              <div style={{ fontSize: 13, color: "#667085", marginTop: 2 }}>
                {user?.email}
              </div>
            </div>
          </div>

          <Form form={form} layout="vertical" onFinish={handleFinish}>
            <Form.Item
              label="Full name"
              name="name"
              rules={[{ required: true, message: "Please enter your name" }]}
            >
              <Input placeholder="Full name" />
            </Form.Item>

            <Form.Item label="Job title" name="jobTitle">
              <Input placeholder="e.g. Regional Sales Manager" />
            </Form.Item>

            <Form.Item label="Phone (+91)" name="phone">
              <Input placeholder="+91 98765 43210" />
            </Form.Item>

            <Row gutter={12}>
              <Col span={12}>
                <Form.Item label="City" name="city">
                  <Input placeholder="e.g. Mumbai" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Region" name="region">
                  <Select
                    allowClear
                    placeholder="Select region"
                    options={SALES_REGIONS.map((r) => ({ label: r, value: r }))}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="State" name="state">
              <Select
                showSearch
                allowClear
                placeholder="Select Indian state"
                options={INDIAN_STATES.map((s) => ({ label: s, value: s }))}
              />
            </Form.Item>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 8,
              }}
            >
              <Button onClick={closeModal}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                Save changes
              </Button>
            </div>
          </Form>
        </Card>
      </div>
    </Drawer>
  );
};
