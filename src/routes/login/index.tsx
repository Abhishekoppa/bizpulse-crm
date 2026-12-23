import React, { useState } from "react";

import { Navigate, useLocation, useNavigate } from "react-router";

import {
  CheckCircleFilled,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App as AntdApp,
  Button,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Segmented,
  Select,
  Tag,
} from "antd";

import { BrandLogo } from "@/components/layout";
import { useAuth } from "@/providers/bizpulse";
import { INDIAN_STATES, SALES_REGIONS } from "@/utilities";

type AuthMode = "login" | "register";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    name: "Aarav Sharma",
    email: "aarav.sharma@bizpulse.in",
    note: "Full access + Live Demo Simulator",
    tagBg: "#EFF6FF",
    tagColor: "#1D4ED8",
    tagBorder: "#BFDBFE",
  },
  {
    role: "Manager",
    name: "Priya Nair",
    email: "priya.nair@bizpulse.in",
    note: "Pipeline, sales & team management",
    tagBg: "#ECFDF5",
    tagColor: "#059669",
    tagBorder: "#A7F3D0",
  },
  {
    role: "Employee",
    name: "Rohan Kulkarni",
    email: "rohan.kulkarni@bizpulse.in",
    note: "Tasks board & CRM workspace",
    tagBg: "#F2F4F7",
    tagColor: "#344054",
    tagBorder: "#EAECF0",
  },
] as const;

const DEMO_PASSWORD = "BizPulse@123";

export const LoginPage: React.FC = () => {
  const { isAuthenticated, isLoading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();

  const [mode, setMode] = useState<AuthMode>("login");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [loginForm] = Form.useForm<{ email: string; password: string }>();
  const [registerForm] = Form.useForm();

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname || "/";

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleLogin = async (values: { email: string; password: string }) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const user = await login(values.email, values.password);
      message.success(`Welcome back, ${user.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Invalid email or password. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (values: {
    name: string;
    email: string;
    password: string;
    jobTitle?: string;
    phone?: string;
    city?: string;
    state?: string;
    region?: string;
  }) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const user = await register(values);
      message.success(`Account created! Welcome to BizPulse, ${user.name}.`);
      navigate("/", { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not create account. Please review your details.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const autofillDemo = (email: string) => {
    setMode("login");
    setErrorMsg(null);
    loginForm.setFieldsValue({
      email,
      password: DEMO_PASSWORD,
    });
  };

  return (
    <div className="bizpulse-auth-shell">
      {/* Left Brand Showcase Panel */}
      <div
        className="bizpulse-auth-brand-panel"
        style={{
          background:
            "radial-gradient(circle at 20% 15%, rgba(59, 130, 246, 0.25), transparent 45%), linear-gradient(155deg, #0F172A 0%, #111C38 55%, #172554 100%)",
          color: "#FFFFFF",
          padding: "48px 52px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            pointerEvents: "none",
          }}
        />

        <div style={{ position: "relative", zIndex: 1 }}>
          <BrandLogo dark />
        </div>

        <div style={{ position: "relative", zIndex: 1, maxWidth: 460 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "5px 12px",
              borderRadius: 9999,
              background: "rgba(16, 185, 129, 0.14)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              color: "#6EE7B7",
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 22,
            }}
          >
            <span className="live-dot-online" />
            Real-Time Revenue Workspace for India
          </div>

          <h1
            style={{
              fontSize: 38,
              lineHeight: 1.15,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
              margin: "0 0 18px",
            }}
          >
            Every deal, lead, and task synced in real time.
          </h1>

          <p
            style={{
              fontSize: 15.5,
              lineHeight: 1.65,
              color: "rgba(226, 232, 240, 0.8)",
              margin: "0 0 32px",
            }}
          >
            Built natively for Indian B2B sales teams with ₹ INR lakhs/crores
            analytics, GSTIN validation, regional pipeline tracking, and live
            Socket.IO collaboration.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              {
                icon: <ThunderboltOutlined style={{ color: "#60A5FA" }} />,
                title: "Instant Socket.IO updates",
                desc: "Dashboard KPIs, Kanban cards, notifications & team presence sync live across tabs.",
              },
              {
                icon: <CheckCircleFilled style={{ color: "#34D399" }} />,
                title: "India-first formatting & GSTIN",
                desc: "₹ en-IN numbering, +91 phones, DD/MM/YYYY dates, and 28+ states & regions.",
              },
              {
                icon: <SafetyCertificateOutlined style={{ color: "#FBBF24" }} />,
                title: "Role-based access control",
                desc: "JWT-secured APIs with Admin, Manager, and Employee permissions enforced server-side.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                style={{
                  display: "flex",
                  gap: 14,
                  padding: "14px 16px",
                  borderRadius: 12,
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.09)",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    background: "rgba(255, 255, 255, 0.08)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 16,
                    flexShrink: 0,
                  }}
                >
                  {feature.icon}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: "#FFFFFF",
                      marginBottom: 2,
                    }}
                  >
                    {feature.title}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: "rgba(203, 213, 225, 0.78)",
                      lineHeight: 1.45,
                    }}
                  >
                    {feature.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 1,
            fontSize: 12,
            color: "rgba(148, 163, 184, 0.85)",
          }}
        >
          BizPulse CRM · MongoDB · Express · React · Node.js · Socket.IO
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "32px 24px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 440,
            background: "#FFFFFF",
            border: "1px solid #EAECF0",
            borderRadius: 18,
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.05)",
            padding: "32px 30px",
          }}
        >
          <div style={{ marginBottom: 20 }}>
            <h2
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#0F172A",
                letterSpacing: "-0.025em",
                margin: "0 0 6px",
              }}
            >
              {mode === "login"
                ? "Sign in to BizPulse"
                : "Create your account"}
            </h2>
            <p style={{ fontSize: 13.5, color: "#667085", margin: 0 }}>
              {mode === "login"
                ? "Enter your workspace credentials or choose a demo role below."
                : "New accounts are provisioned with the Employee role."}
            </p>
          </div>

          <Segmented<AuthMode>
            block
            value={mode}
            onChange={(val) => {
              setMode(val);
              setErrorMsg(null);
            }}
            options={[
              { label: "Sign In", value: "login" },
              { label: "Register", value: "register" },
            ]}
            style={{ marginBottom: 20, padding: 3, borderRadius: 10 }}
          />

          {errorMsg && (
            <Alert
              type="error"
              showIcon
              message={errorMsg}
              closable
              onClose={() => setErrorMsg(null)}
              style={{ marginBottom: 16, borderRadius: 10 }}
            />
          )}

          {mode === "login" ? (
            <>
              <Form
                form={loginForm}
                layout="vertical"
                onFinish={handleLogin}
                requiredMark={false}
              >
                <Form.Item
                  label="Work Email"
                  name="email"
                  rules={[
                    { required: true, message: "Enter your email address" },
                    { type: "email", message: "Enter a valid email address" },
                  ]}
                >
                  <Input
                    prefix={<MailOutlined style={{ color: "#98A2B3" }} />}
                    placeholder="name@bizpulse.in"
                    autoComplete="email"
                    size="large"
                  />
                </Form.Item>

                <Form.Item
                  label="Password"
                  name="password"
                  rules={[
                    { required: true, message: "Enter your password" },
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined style={{ color: "#98A2B3" }} />}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    size="large"
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  loading={submitting}
                  style={{ height: 42, fontWeight: 600, marginTop: 4 }}
                >
                  Sign in
                </Button>
              </Form>

              <Divider
                plain
                style={{
                  margin: "22px 0 14px",
                  fontSize: 11.5,
                  color: "#667085",
                }}
              >
                One-click demo credentials (pw: {DEMO_PASSWORD})
              </Divider>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    className="demo-cred-btn"
                    onClick={() => autofillDemo(acct.email)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#0F172A",
                          lineHeight: 1.25,
                        }}
                      >
                        {acct.name}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "#667085",
                          marginTop: 2,
                        }}
                      >
                        {acct.email} · {acct.note}
                      </div>
                    </div>
                    <Tag
                      style={{
                        margin: 0,
                        fontSize: 11,
                        fontWeight: 600,
                        borderRadius: 9999,
                        background: acct.tagBg,
                        color: acct.tagColor,
                        borderColor: acct.tagBorder,
                        flexShrink: 0,
                      }}
                    >
                      {acct.role}
                    </Tag>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <Form
              form={registerForm}
              layout="vertical"
              onFinish={handleRegister}
              requiredMark={false}
            >
              <Form.Item
                label="Full Name"
                name="name"
                rules={[
                  { required: true, message: "Please enter your full name" },
                ]}
              >
                <Input
                  prefix={<UserOutlined style={{ color: "#98A2B3" }} />}
                  placeholder="e.g. Kavya Menon"
                />
              </Form.Item>

              <Form.Item
                label="Work Email"
                name="email"
                rules={[
                  { required: true, message: "Please enter your email" },
                  { type: "email", message: "Enter a valid email address" },
                ]}
              >
                <Input
                  prefix={<MailOutlined style={{ color: "#98A2B3" }} />}
                  placeholder="kavya.menon@company.in"
                  autoComplete="email"
                />
              </Form.Item>

              <Form.Item
                label="Password"
                name="password"
                rules={[
                  { required: true, message: "Please create a password" },
                  {
                    min: 6,
                    message: "Password must be at least 6 characters",
                  },
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: "#98A2B3" }} />}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                />
              </Form.Item>

              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item label="Job Title" name="jobTitle">
                    <Input placeholder="Sales Executive" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Phone (+91)" name="phone">
                    <Input
                      prefix={<PhoneOutlined style={{ color: "#98A2B3" }} />}
                      placeholder="+91 98765 43210"
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item label="City" name="city">
                    <Input placeholder="Bengaluru" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Region" name="region">
                    <Select
                      allowClear
                      placeholder="Region"
                      options={SALES_REGIONS.map((r) => ({
                        label: r,
                        value: r,
                      }))}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item label="State" name="state">
                <Select
                  showSearch
                  allowClear
                  placeholder="Select Indian state"
                  options={INDIAN_STATES.map((s) => ({
                    label: s,
                    value: s,
                  }))}
                />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={submitting}
                style={{ height: 42, fontWeight: 600 }}
              >
                Create account
              </Button>
            </Form>
          )}
        </div>
      </div>
    </div>
  );
};
