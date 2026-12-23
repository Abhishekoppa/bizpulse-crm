import React, { useCallback, useEffect, useState } from "react";

import { useNavigate } from "react-router";

import {
  BellOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  FunnelPlotOutlined,
  InfoCircleOutlined,
  ProjectOutlined,
  RiseOutlined,
  ShopOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import {
  App as AntdApp,
  Badge,
  Button,
  Empty,
  Popover,
  Spin,
  Tooltip,
} from "antd";

import {
  apiGet,
  apiPatch,
  type NotificationItem,
  type NotificationsResponse,
  useAuth,
  useSocketEvent,
} from "@/providers/bizpulse";
import { formatRelativeTime } from "@/utilities";

function getNotificationVisual(type?: string) {
  switch ((type || "").toLowerCase()) {
    case "lead":
      return {
        icon: <FunnelPlotOutlined />,
        color: "#1D4ED8",
        bg: "#EFF6FF",
        route: "/leads",
      };
    case "customer":
      return {
        icon: <TeamOutlined />,
        color: "#059669",
        bg: "#ECFDF5",
        route: "/customers",
      };
    case "sale":
    case "deal":
      return {
        icon: <RiseOutlined />,
        color: "#059669",
        bg: "#ECFDF5",
        route: "/sales",
      };
    case "task":
      return {
        icon: <ProjectOutlined />,
        color: "#D97706",
        bg: "#FFFBEB",
        route: "/tasks",
      };
    case "company":
      return {
        icon: <ShopOutlined />,
        color: "#4338CA",
        bg: "#EEF2FF",
        route: "/companies",
      };
    case "success":
      return {
        icon: <CheckCircleOutlined />,
        color: "#059669",
        bg: "#ECFDF5",
        route: undefined,
      };
    case "system":
      return {
        icon: <ThunderboltOutlined />,
        color: "#7C3AED",
        bg: "#F5F3FF",
        route: undefined,
      };
    default:
      return {
        icon: <InfoCircleOutlined />,
        color: "#475467",
        bg: "#F2F4F7",
        route: undefined,
      };
  }
}

function getNotifId(item: NotificationItem): string {
  return String(item._id || item.id || "");
}

function isNotifRead(item: NotificationItem): boolean {
  return Boolean(item.isRead ?? item.read);
}

export const NotificationBell: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { notification: antdNotification, message } = AntdApp.useApp();

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await apiGet<NotificationsResponse>("/api/notifications", {
        limit: 25,
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setItems(list);
      setUnreadCount(
        typeof res?.unreadCount === "number"
          ? res.unreadCount
          : list.filter((n) => !isNotifRead(n)).length,
      );
    } catch {
      // Keep existing state quietly if transient error occurs
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Live incoming notifications via Socket.IO
  useSocketEvent<NotificationItem>("notification:new", (payload) => {
    if (!payload) return;
    const incomingId = getNotifId(payload);

    setItems((prev) => {
      if (incomingId && prev.some((n) => getNotifId(n) === incomingId)) {
        return prev;
      }
      return [payload, ...prev].slice(0, 40);
    });

    if (!isNotifRead(payload)) {
      setUnreadCount((prev) => prev + 1);
    }

    antdNotification.open({
      message: payload.title || "Live Update",
      description: payload.message,
      placement: "topRight",
      duration: 4,
      style: {
        borderRadius: 12,
        border: "1px solid #EAECF0",
        boxShadow: "0 12px 28px rgba(15, 23, 42, 0.12)",
      },
      icon: (
        <span style={{ color: getNotificationVisual(payload.type).color }}>
          {getNotificationVisual(payload.type).icon}
        </span>
      ),
    });
  });

  useSocketEvent("demo:reset", () => {
    fetchNotifications();
  });

  const handleMarkRead = async (item: NotificationItem) => {
    const id = getNotifId(item);
    const visual = getNotificationVisual(item.type || item.entityType);

    if (id && !isNotifRead(item)) {
      setItems((prev) =>
        prev.map((n) =>
          getNotifId(n) === id ? { ...n, isRead: true, read: true } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await apiPatch(`/api/notifications/${id}/read`);
      } catch {
        // Re-sync on failure
        fetchNotifications();
      }
    }

    if (visual.route) {
      setOpen(false);
      navigate(visual.route);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 && items.every(isNotifRead)) return;
    setMarkingAll(true);
    try {
      await apiPatch("/api/notifications/read-all");
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true, read: true })));
      setUnreadCount(0);
      message.success("All notifications marked as read");
    } catch {
      message.error("Could not mark notifications as read");
    } finally {
      setMarkingAll(false);
    }
  };

  const content = (
    <div style={{ width: 360, maxWidth: "calc(100vw - 32px)" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          borderBottom: "1px solid #EAECF0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 14, color: "#0F172A" }}>
            Notifications
          </span>
          {unreadCount > 0 && (
            <span
              className="tabular-nums"
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: "1px 7px",
                borderRadius: 9999,
                background: "#EFF6FF",
                color: "#1D4ED8",
              }}
            >
              {unreadCount} new
            </span>
          )}
        </div>
        <Button
          type="link"
          size="small"
          icon={<CheckOutlined />}
          loading={markingAll}
          disabled={unreadCount === 0}
          onClick={handleMarkAllRead}
          style={{ paddingInline: 4, fontSize: 12, fontWeight: 500 }}
        >
          Mark all read
        </Button>
      </div>

      <div style={{ maxHeight: 380, overflowY: "auto" }}>
        {loading && items.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center" }}>
            <Spin size="small" />
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: "32px 16px" }}>
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <span style={{ color: "#667085", fontSize: 13 }}>
                  You&apos;re all caught up
                </span>
              }
            />
          </div>
        ) : (
          items.map((item, idx) => {
            const id = getNotifId(item) || String(idx);
            const unread = !isNotifRead(item);
            const visual = getNotificationVisual(item.type || item.entityType);
            return (
              <div
                key={id}
                role="button"
                tabIndex={0}
                className={`notification-row ${unread ? "notification-row-unread" : ""}`}
                onClick={() => handleMarkRead(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleMarkRead(item);
                  }
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 9,
                    background: visual.bg,
                    color: visual.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  {visual.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: unread ? 600 : 500,
                        color: "#0F172A",
                        lineHeight: 1.35,
                      }}
                    >
                      {item.title || "CRM Activity"}
                    </span>
                    {unread && (
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 9999,
                          background: "#1D4ED8",
                          flexShrink: 0,
                          marginTop: 5,
                        }}
                      />
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: "#475467",
                      lineHeight: 1.4,
                      marginTop: 2,
                      wordBreak: "break-word",
                    }}
                  >
                    {item.message}
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: 11,
                      color: "#98A2B3",
                      marginTop: 4,
                    }}
                  >
                    {formatRelativeTime(item.createdAt)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) fetchNotifications();
      }}
      placement="bottomRight"
      trigger="click"
      content={content}
      styles={{ body: { padding: 0, borderRadius: 14, overflow: "hidden" } }}
      overlayStyle={{ zIndex: 1050 }}
    >
      <Tooltip title={open ? "" : "Notifications"}>
        <Badge count={unreadCount} size="small" offset={[-3, 4]}>
          <Button
            type="text"
            aria-label="Open notifications"
            icon={<BellOutlined style={{ fontSize: 17, color: "#475467" }} />}
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              border: "1px solid #EAECF0",
              background: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          />
        </Badge>
      </Tooltip>
    </Popover>
  );
};
