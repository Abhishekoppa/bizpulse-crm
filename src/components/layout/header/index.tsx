import React from "react";

import { useLocation } from "react-router";

import { MenuOutlined } from "@ant-design/icons";
import { Button, Layout, Space, Tooltip } from "antd";

import { ROUTE_META } from "@/config/resources";
import { useSocket } from "@/providers/bizpulse";
import { formatRelativeTime } from "@/utilities";

import { CurrentUser } from "../current-user";
import { NotificationBell } from "../notification-bell";

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const { pathname } = useLocation();
  const { status, lastEventAt } = useSocket();

  const meta = ROUTE_META.find((r) => r.match(pathname));
  const activeTitle = meta?.title ?? "Workspace";
  const activeSubtitle = meta?.subtitle;

  const statusConfig =
    status === "connected"
      ? {
          label: "Live",
          dotClass: "live-dot-online",
          bg: "#ECFDF5",
          border: "#A7F3D0",
          color: "#047857",
          tooltip: lastEventAt
            ? `Real-time sync connected · Last event ${formatRelativeTime(lastEventAt)}`
            : "Real-time Socket.IO connection active",
        }
      : status === "connecting" || status === "reconnecting"
        ? {
            label: status === "connecting" ? "Connecting" : "Reconnecting",
            dotClass: "live-dot-reconnecting",
            bg: "#FFFBEB",
            border: "#FDE68A",
            color: "#B45309",
            tooltip: "Attempting to connect to live updates server…",
          }
        : {
            label: "Offline",
            dotClass: "live-dot-offline",
            bg: "#F8FAFC",
            border: "#E2E8F0",
            color: "#64748B",
            tooltip: "Disconnected from real-time Socket.IO server",
          };

  const headerStyles: React.CSSProperties = {
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    backdropFilter: "blur(10px)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0 24px",
    height: "64px",
    position: "sticky",
    top: 0,
    zIndex: 998,
    borderBottom: "1px solid #EAECF0",
    lineHeight: "normal",
  };

  return (
    <Layout.Header style={headerStyles}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        {onOpenMobileMenu && (
          <Button
            className="bizpulse-mobile-menu-btn"
            type="text"
            icon={<MenuOutlined style={{ fontSize: 18, color: "#0F172A" }} />}
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            style={{ width: 38, height: 38, borderRadius: 10 }}
          />
        )}
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 15,
              fontWeight: 600,
              color: "#0F172A",
              letterSpacing: "-0.015em",
              lineHeight: 1.25,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {activeTitle}
          </div>
          {activeSubtitle && (
            <div
              className="bizpulse-header-desktop-only"
              style={{
                fontSize: 12,
                color: "#667085",
                lineHeight: 1.2,
                marginTop: 2,
              }}
            >
              {activeSubtitle}
            </div>
          )}
        </div>
      </div>

      <Space align="center" size={10}>
        <Tooltip title={statusConfig.tooltip}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              height: 30,
              padding: "0 11px",
              borderRadius: 9999,
              backgroundColor: statusConfig.bg,
              border: `1px solid ${statusConfig.border}`,
              color: statusConfig.color,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "-0.01em",
              userSelect: "none",
              cursor: "default",
            }}
          >
            <span className={statusConfig.dotClass} />
            <span className="bizpulse-header-desktop-only">
              {statusConfig.label}
            </span>
          </div>
        </Tooltip>

        <NotificationBell />
        <CurrentUser />
      </Space>
    </Layout.Header>
  );
};
