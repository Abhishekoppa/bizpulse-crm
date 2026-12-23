import React from "react";

import {
  BellOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FunnelPlotOutlined,
  ReloadOutlined,
  SwapOutlined,
  UnorderedListOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { Button, Card, Empty, List, Skeleton as AntdSkeleton } from "antd";

import { CustomAvatar } from "@/components";

import {
  type ActivityItem,
  formatDateTimeDDMMYYYY,
  getRecordId,
} from "../../types";

type Props = {
  activities: ActivityItem[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  isLiveConnected: boolean;
  latestArrivedId?: string | null;
  onRetry?: () => void;
};

type SemanticBadge = {
  label: string;
  color: string;
  bg: string;
  icon: React.ReactNode;
};

const getActivitySemantic = (item: ActivityItem): SemanticBadge => {
  const rawType = `${item.type ?? ""} ${item.action ?? ""} ${item.entity ?? item.entityType ?? item.targetEntity ?? ""} ${item.description ?? item.message ?? ""}`.toLowerCase();

  if (rawType.includes("reset")) {
    return {
      label: "Demo Reset",
      color: "#D97706",
      bg: "#FFFBEB",
      icon: <ReloadOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("delete") || rawType.includes("removed")) {
    return {
      label: "Deleted",
      color: "#DC2626",
      bg: "#FEF2F2",
      icon: <DeleteOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (
    rawType.includes("won") ||
    rawType.includes("deal closed") ||
    rawType.includes("closed") ||
    (rawType.includes("sale") && rawType.includes("creat"))
  ) {
    return {
      label: "Deal Closed",
      color: "#059669",
      bg: "#ECFDF5",
      icon: <CheckCircleOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("customer") && (rawType.includes("updat") || rawType.includes("edit"))) {
    return {
      label: "Customer Updated",
      color: "#1D4ED8",
      bg: "#EFF6FF",
      icon: <EditOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("customer")) {
    return {
      label: "Customer Registered",
      color: "#059669",
      bg: "#ECFDF5",
      icon: <UserAddOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("lead") && rawType.includes("convert")) {
    return {
      label: "Lead Converted",
      color: "#059669",
      bg: "#ECFDF5",
      icon: <CheckCircleOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("lead")) {
    return {
      label: "Lead Created",
      color: "#D97706",
      bg: "#FFFBEB",
      icon: <FunnelPlotOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("task") && (rawType.includes("move") || rawType.includes("stage") || rawType.includes("status"))) {
    return {
      label: "Task Moved",
      color: "#1D4ED8",
      bg: "#EFF6FF",
      icon: <SwapOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("task")) {
    return {
      label: "Task Assigned",
      color: "#475467",
      bg: "#F2F4F7",
      icon: <UnorderedListOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("notif")) {
    return {
      label: "Notification",
      color: "#1D4ED8",
      bg: "#EFF6FF",
      icon: <BellOutlined style={{ fontSize: 12 }} />,
    };
  }
  if (rawType.includes("updat")) {
    return {
      label: "Updated",
      color: "#1D4ED8",
      bg: "#EFF6FF",
      icon: <EditOutlined style={{ fontSize: 12 }} />,
    };
  }
  return {
    label: "Activity",
    color: "#344054",
    bg: "#F2F4F7",
    icon: <UnorderedListOutlined style={{ fontSize: 12 }} />,
  };
};

const getActorInfo = (item: ActivityItem): { name: string; avatarUrl?: string } => {
  if (item.user && typeof item.user === "object") {
    return {
      name: item.user.name || item.actorName || "System",
      avatarUrl: item.user.avatarUrl,
    };
  }
  if (typeof item.user === "string" && item.user.trim().length > 0 && !/^[a-f0-9]{24}$/i.test(item.user.trim())) {
    return { name: item.user };
  }
  return { name: item.actorName || "System" };
};

export const DashboardLatestActivities = ({
  activities,
  isLoading,
  isError,
  errorMessage,
  isLiveConnected,
  latestArrivedId,
  onRetry,
}: Props) => {
  return (
    <Card
      className="fintech-card"
      styles={{
        header: { padding: "14px 20px" },
        body: { padding: 0 },
      }}
      title={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                backgroundColor: "#F2F4F7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <UnorderedListOutlined style={{ color: "#344054", fontSize: 15 }} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#0F172A" }}>
                Real-Time Activity Feed
              </div>
              <div style={{ fontSize: 12, fontWeight: 400, color: "#667085" }}>
                Live stream of CRM mutations across teams (latest 15 events)
              </div>
            </div>
          </div>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11.5,
              fontWeight: 600,
              color: isLiveConnected ? "#059669" : "#D97706",
              backgroundColor: isLiveConnected ? "#ECFDF5" : "#FFFBEB",
              padding: "3px 10px",
              borderRadius: 9999,
            }}
          >
            <span
              className={`bizpulse-live-dot ${isLiveConnected ? "bizpulse-live-dot-connected" : "bizpulse-live-dot-offline"}`}
            />
            {isLiveConnected ? "Live Stream" : "Reconnecting"}
          </span>
        </div>
      }
    >
      {isError ? (
        <div
          style={{
            padding: 28,
            color: "#DC2626",
            fontSize: 13,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span>
            Unable to load activity feed: {errorMessage || "Unknown error"}
          </span>
          {onRetry && (
            <Button size="small" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      ) : isLoading ? (
        <List
          itemLayout="horizontal"
          split={false}
          dataSource={Array.from({ length: 6 }).map((_, index) => ({
            id: index,
          }))}
          renderItem={(_item, index) => (
            <List.Item key={index} className="ledger-row">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  width: "100%",
                }}
              >
                <AntdSkeleton.Avatar active size={36} shape="circle" />
                <div style={{ flex: 1 }}>
                  <AntdSkeleton.Button
                    active
                    size="small"
                    style={{ width: "55%", height: 14 }}
                  />
                </div>
                <AntdSkeleton.Button
                  active
                  size="small"
                  style={{ width: 120, height: 13 }}
                />
              </div>
            </List.Item>
          )}
        />
      ) : activities.length === 0 ? (
        <div style={{ padding: "40px 20px" }}>
          <Empty
            description={
              <span style={{ color: "#667085", fontSize: 13 }}>
                No activity recorded yet. Changes across the CRM will appear here live.
              </span>
            }
          />
        </div>
      ) : (
        <List
          itemLayout="horizontal"
          split={false}
          dataSource={activities}
          renderItem={(item, idx) => {
            const id = getRecordId(item) || `${item.createdAt}-${idx}`;
            const actor = getActorInfo(item);
            const semantic = getActivitySemantic(item);
            const description =
              item.description ||
              item.message ||
              item.title ||
              `${item.action ?? "Updated"} ${item.entity ?? item.entityType ?? "record"}`;
            const isFresh = Boolean(latestArrivedId && id === latestArrivedId);

            return (
              <List.Item
                key={id}
                className={`ledger-row${isFresh ? " bizpulse-activity-new" : ""}`}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 16,
                    width: "100%",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <CustomAvatar
                      shape="circle"
                      size={36}
                      src={actor.avatarUrl}
                      name={actor.name}
                      style={{ flexShrink: 0, fontWeight: 600 }}
                    />
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 8,
                        fontSize: 13.5,
                        color: "#475467",
                        minWidth: 0,
                      }}
                    >
                      <span style={{ fontWeight: 600, color: "#0F172A" }}>
                        {actor.name}
                      </span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: 9999,
                          backgroundColor: semantic.bg,
                          color: semantic.color,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {semantic.icon}
                        {semantic.label}
                      </span>
                      <span style={{ color: "#344054" }}>{description}</span>
                    </div>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#667085",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatDateTimeDDMMYYYY(item.createdAt)}
                  </div>
                </div>
              </List.Item>
            );
          }}
        />
      )}
    </Card>
  );
};
