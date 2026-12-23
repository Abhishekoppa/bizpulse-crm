import React, { useState } from "react";
import { useNavigate } from "react-router";

import {
  BellOutlined,
  CheckSquareOutlined,
  DeleteOutlined,
  ExperimentOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
  UserAddOutlined,
  UserSwitchOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Input,
  List,
  Modal,
  Result,
  Row,
  Space,
  Tag,
} from "antd";

import { apiPost, useAuth, useSocketEvent } from "@/providers/bizpulse";
import { formatDateDDMMYYYY, formatINR } from "@/utilities";

interface SimulatorLogItem {
  id: string;
  action: string;
  summary: string;
  detail?: string;
  timestamp: string;
  color: string;
}

const SIMULATOR_RESET_PHRASE = "RESET_DEMO_DATA";

export const SimulatorPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { message } = App.useApp();

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [logs, setLogs] = useState<SimulatorLogItem[]>([]);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetInput, setResetInput] = useState("");
  const [resetting, setResetting] = useState(false);

  const appendLog = (item: Omit<SimulatorLogItem, "id" | "timestamp">) => {
    const now = new Date();
    const timeStr = `${formatDateDDMMYYYY(now.toISOString())} ${now
      .toTimeString()
      .slice(0, 8)}`;
    setLogs((prev) =>
      [
        {
          ...item,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: timeStr,
        },
        ...prev,
      ].slice(0, 25),
    );
  };

  useSocketEvent("demo:reset", () => {
    appendLog({
      action: "Demo Reset Broadcast",
      summary: "All demo-flagged records reset across connected sessions",
      color: "#DC2626",
    });
  });

  if (user?.role !== "Admin") {
    return (
      <div className="page-container">
        <Card className="fintech-card" style={{ maxWidth: 640, margin: "40px auto" }}>
          <Result
            status="403"
            title="Access Restricted (403)"
            subTitle="The Live Demo Simulator is restricted to Admin accounts only. Ask your BizPulse administrator for elevated privileges."
            extra={
              <Button
                type="primary"
                onClick={() => navigate("/")}
                style={{ borderRadius: 10 }}
              >
                Back to Dashboard
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const triggerAction = async (
    key: string,
    endpoint: string,
    label: string,
    color: string,
    summarize: (res: Record<string, unknown>) => { summary: string; detail?: string },
  ) => {
    setBusyKey(key);
    try {
      const res = await apiPost<Record<string, unknown>>(endpoint, {});
      const { summary, detail } = summarize(res || {});
      appendLog({ action: label, summary, detail, color });
      message.success(`${label}: ${summary}`);
    } catch (err) {
      message.error(err instanceof Error ? err.message : `Failed: ${label}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleResetDemoData = async () => {
    if (resetInput.trim() !== SIMULATOR_RESET_PHRASE) {
      message.warning(`Please type ${SIMULATOR_RESET_PHRASE} to confirm`);
      return;
    }
    setResetting(true);
    try {
      await apiPost("/api/simulator/reset", { confirm: SIMULATOR_RESET_PHRASE });
      appendLog({
        action: "Reset Demo Data",
        summary: "Cleared all isDemoData records and re-seeded clean Indian demo dataset",
        color: "#DC2626",
      });
      message.success("Demo data reset successfully across all connected clients");
      setResetModalOpen(false);
      setResetInput("");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Failed to reset demo data");
    } finally {
      setResetting(false);
    }
  };

  const actions = [
    {
      key: "lead",
      title: "Generate New Lead",
      desc: "Creates a realistic Indian prospect in MongoDB and broadcasts lead:created & dashboard updates.",
      endpoint: "/api/simulator/lead",
      icon: <UserSwitchOutlined style={{ fontSize: 20, color: "#1D4ED8" }} />,
      accent: "#1D4ED8",
      bg: "#EFF6FF",
      summarize: (res: Record<string, unknown>) => {
        const d = (res.data as Record<string, unknown>) || {};
        return {
          summary: String(d.title || d.contactName || "New lead created"),
          detail: d.value
            ? `${d.city || "India"} • ${formatINR(Number(d.value))}`
            : String(d.city || "India"),
        };
      },
    },
    {
      key: "customer",
      title: "Register New Customer",
      desc: "Inserts an Indian customer with +91 phone & optional GSTIN, emitting customer:created live.",
      endpoint: "/api/simulator/customer",
      icon: <UserAddOutlined style={{ fontSize: 20, color: "#059669" }} />,
      accent: "#059669",
      bg: "#ECFDF5",
      summarize: (res: Record<string, unknown>) => {
        const d = (res.data as Record<string, unknown>) || {};
        return {
          summary: String(d.name || "New customer registered"),
          detail: [d.email, d.city].filter(Boolean).join(" • "),
        };
      },
    },
    {
      key: "deal",
      title: "Close a Sales Deal",
      desc: "Records a closed-won enterprise deal in INR, recomputes monthly aggregations & notifies team.",
      endpoint: "/api/simulator/deal",
      icon: <TrophyOutlined style={{ fontSize: 20, color: "#D97706" }} />,
      accent: "#D97706",
      bg: "#FFFBEB",
      summarize: (res: Record<string, unknown>) => {
        const d = (res.data as Record<string, unknown>) || {};
        return {
          summary: String(d.title || "Sales deal closed"),
          detail: `${formatINR(Number(d.amount) || 0)} • ${d.region || "India"}`,
        };
      },
    },
    {
      key: "task",
      title: "Create New Task",
      desc: "Adds a prioritized task to the Kanban board and syncs all open browser tabs via Socket.IO.",
      endpoint: "/api/simulator/task",
      icon: <CheckSquareOutlined style={{ fontSize: 20, color: "#7C3AED" }} />,
      accent: "#7C3AED",
      bg: "#F5F3FF",
      summarize: (res: Record<string, unknown>) => {
        const d = (res.data as Record<string, unknown>) || {};
        return {
          summary: String(d.title || "New task created"),
          detail: `${d.status || "Pending"} • Priority: ${d.priority || "Medium"}`,
        };
      },
    },
    {
      key: "notification",
      title: "Trigger Notification",
      desc: "Persists a real-time alert notification in MongoDB and pushes it to the header Notification Bell.",
      endpoint: "/api/simulator/notification",
      icon: <BellOutlined style={{ fontSize: 20, color: "#0891B2" }} />,
      accent: "#0891B2",
      bg: "#ECFEFF",
      summarize: (res: Record<string, unknown>) => {
        const d = (res.data as Record<string, unknown>) || {};
        return {
          summary: String(d.title || d.message || "Notification pushed"),
          detail: String(d.type || "system"),
        };
      },
    },
  ];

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
          <Space size={10} align="center">
            <h1
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 600,
                color: "#0F172A",
                letterSpacing: "-0.02em",
              }}
            >
              Live Demo Simulator
            </h1>
            <Tag
              color="blue"
              icon={<ExperimentOutlined />}
              style={{ borderRadius: 9999, margin: 0, fontWeight: 600 }}
            >
              Admin Only
            </Tag>
          </Space>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#667085" }}>
            Fire real MongoDB writes &amp; Socket.IO broadcasts to demonstrate live CRM sync across open windows
          </p>
        </div>
        <div
          style={{
            padding: "6px 12px",
            borderRadius: 10,
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            fontSize: 12.5,
            color: "#065F46",
            fontWeight: 600,
          }}
        >
          <Badge status="processing" color="#059669" /> Real-time Engine Ready
        </div>
      </div>

      <Alert
        type="info"
        showIcon
        icon={<ThunderboltOutlined />}
        message="Academic Demo Mode Tip"
        description="Open BizPulse in a second browser window (Dashboard or Tasks Kanban) side-by-side. Every button below inserts a genuine MongoDB document tagged with isDemoData: true and immediately broadcasts Socket.IO updates."
        style={{ marginBottom: 20, borderRadius: 12 }}
      />

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={15}>
          <Row gutter={[16, 16]}>
            {actions.map((action) => (
              <Col xs={24} sm={12} key={action.key}>
                <Card
                  className="fintech-card fintech-card-interactive"
                  style={{ height: "100%" }}
                  styles={{
                    body: {
                      display: "flex",
                      flexDirection: "column",
                      height: "100%",
                      justifyContent: "space-between",
                    },
                  }}
                >
                  <div>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: action.bg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: 14,
                      }}
                    >
                      {action.icon}
                    </div>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        color: "#0F172A",
                        marginBottom: 6,
                      }}
                    >
                      {action.title}
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: "#667085",
                        lineHeight: 1.5,
                        marginBottom: 18,
                      }}
                    >
                      {action.desc}
                    </div>
                  </div>

                  <Button
                    type="primary"
                    loading={busyKey === action.key}
                    disabled={busyKey !== null && busyKey !== action.key}
                    onClick={() =>
                      triggerAction(
                        action.key,
                        action.endpoint,
                        action.title,
                        action.accent,
                        action.summarize,
                      )
                    }
                    style={{
                      borderRadius: 10,
                      fontWeight: 500,
                      background: action.accent,
                      borderColor: action.accent,
                      width: "100%",
                    }}
                  >
                    Trigger {action.title}
                  </Button>
                </Card>
              </Col>
            ))}

            {/* Protected Reset Card */}
            <Col xs={24} sm={12}>
              <Card
                className="fintech-card"
                style={{
                  height: "100%",
                  borderColor: "#FECACA",
                  background: "#FFFBFB",
                }}
                styles={{
                  body: {
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                    justifyContent: "space-between",
                  },
                }}
              >
                <div>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: "#FEF2F2",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 14,
                    }}
                  >
                    <WarningOutlined style={{ fontSize: 20, color: "#DC2626" }} />
                  </div>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: "#991B1B",
                      marginBottom: 6,
                    }}
                  >
                    Reset Demo Data
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: "#7F1D1D",
                      lineHeight: 1.5,
                      marginBottom: 18,
                    }}
                  >
                    Deletes ONLY records marked <code>isDemoData: true</code> and restores the clean Indian baseline dataset. Requires typing confirmation.
                  </div>
                </div>

                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => {
                    setResetInput("");
                    setResetModalOpen(true);
                  }}
                  style={{ borderRadius: 10, fontWeight: 500, width: "100%" }}
                >
                  Reset Demo Data
                </Button>
              </Card>
            </Col>
          </Row>
        </Col>

        {/* Live Simulator Event Feed */}
        <Col xs={24} xl={9}>
          <Card
            className="fintech-card"
            title={
              <Space>
                <ThunderboltOutlined style={{ color: "#1D4ED8" }} />
                <span style={{ fontSize: 15, fontWeight: 600, color: "#0F172A" }}>
                  Live Simulator Event Feed
                </span>
              </Space>
            }
            extra={
              <Tag style={{ borderRadius: 9999, margin: 0, fontWeight: 600 }}>
                {logs.length} events
              </Tag>
            }
            styles={{ body: { padding: 0, maxHeight: 540, overflowY: "auto" } }}
          >
            {logs.length === 0 ? (
              <div style={{ padding: "48px 24px" }}>
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="Trigger any simulator action to see live MongoDB records & timestamps appear here"
                />
              </div>
            ) : (
              <List
                dataSource={logs}
                renderItem={(item) => (
                  <List.Item className="event-row">
                    <div style={{ width: "100%" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Tag
                          style={{
                            borderRadius: 6,
                            border: "none",
                            color: item.color,
                            background: `${item.color}15`,
                            fontWeight: 600,
                            fontSize: 11,
                            margin: 0,
                          }}
                        >
                          {item.action}
                        </Tag>
                        <span
                          className="tabular-nums"
                          style={{ fontSize: 11, color: "#98A2B3" }}
                        >
                          {item.timestamp}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#0F172A",
                          marginTop: 6,
                        }}
                      >
                        {item.summary}
                      </div>
                      {item.detail && (
                        <div style={{ fontSize: 12, color: "#667085", marginTop: 2 }}>
                          {item.detail}
                        </div>
                      )}
                    </div>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* Explicit Confirmation Modal for Reset */}
      <Modal
        open={resetModalOpen}
        onCancel={() => setResetModalOpen(false)}
        onOk={handleResetDemoData}
        confirmLoading={resetting}
        okText="Confirm Reset Demo Data"
        okButtonProps={{
          danger: true,
          disabled: resetInput.trim() !== SIMULATOR_RESET_PHRASE,
        }}
        title={
          <Space>
            <WarningOutlined style={{ color: "#DC2626" }} />
            <span style={{ fontWeight: 600, color: "#0F172A" }}>
              Confirm Demo Data Reset
            </span>
          </Space>
        }
      >
        <p style={{ fontSize: 13, color: "#475467", lineHeight: 1.55 }}>
          This will permanently remove all documents tagged{" "}
          <code>isDemoData: true</code> and re-seed fresh Indian demo records. Non-demo
          records you created manually will remain untouched.
        </p>
        <p style={{ fontSize: 13, color: "#0F172A", fontWeight: 500, marginBottom: 8 }}>
          Type <code>{SIMULATOR_RESET_PHRASE}</code> below to enable reset:
        </p>
        <Input
          value={resetInput}
          onChange={(e) => setResetInput(e.target.value)}
          placeholder={SIMULATOR_RESET_PHRASE}
          style={{ fontFamily: "monospace", borderRadius: 10 }}
        />
      </Modal>
    </div>
  );
};
