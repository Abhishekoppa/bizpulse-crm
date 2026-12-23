import React, { useMemo, useState } from "react";

import { useLocation, useNavigate } from "react-router";

import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from "@ant-design/icons";
import { Button, Drawer, Layout as AntdLayout, Menu, type MenuProps } from "antd";

import { NAV_ITEMS, ROUTE_META } from "@/config/resources";
import { useAuth } from "@/providers/bizpulse";

import { Header } from "./header";

const SIDER_WIDTH = 248;
const SIDER_COLLAPSED_WIDTH = 72;

export const BrandLogo: React.FC<{ collapsed?: boolean; dark?: boolean }> = ({
  collapsed = false,
  dark = false,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      justifyContent: collapsed ? "center" : "flex-start",
      width: "100%",
    }}
  >
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: 10,
        background: dark
          ? "linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)"
          : "linear-gradient(135deg, #1D4ED8 0%, #0F172A 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#FFFFFF",
        fontWeight: 700,
        fontSize: 15,
        letterSpacing: "-0.04em",
        flexShrink: 0,
        boxShadow: dark
          ? "0 4px 14px rgba(59, 130, 246, 0.35)"
          : "0 2px 8px rgba(29, 78, 216, 0.24)",
        position: "relative",
      }}
    >
      B
      <span
        style={{
          position: "absolute",
          top: -2,
          right: -2,
          width: 8,
          height: 8,
          borderRadius: 9999,
          backgroundColor: "#10B981",
          border: `1.5px solid ${dark ? "#0F172A" : "#FFFFFF"}`,
        }}
      />
    </div>
    {!collapsed && (
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
        <span
          style={{
            fontWeight: 700,
            fontSize: 15.5,
            color: dark ? "#FFFFFF" : "#0F172A",
            letterSpacing: "-0.025em",
          }}
        >
          BizPulse
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 500,
            color: dark ? "rgba(255,255,255,0.68)" : "#667085",
          }}
        >
          India CRM · Real-Time
        </span>
      </div>
    )}
  </div>
);

export const Layout: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAdmin, role } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin),
    [isAdmin],
  );

  const selectedKey = useMemo(() => {
    const match = ROUTE_META.find((r) => r.match(pathname));
    return match?.navKey ?? "dashboard";
  }, [pathname]);

  const menuItems = useMemo<MenuProps["items"]>(() => {
    const out: NonNullable<MenuProps["items"]> = [];
    visibleItems.forEach((item) => {
      if (item.dividerBefore) {
        out.push({
          type: "divider",
          key: `divider-${item.key}`,
          style: { margin: "10px 4px", borderColor: "#EAECF0" },
        });
      }
      out.push({
        key: item.key,
        icon: item.icon,
        label: (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
            }}
          >
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                minWidth: 0,
              }}
            >
              {item.label}
            </span>
            {item.badge && !collapsed && (
              <span
                style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                  padding: "1px 6px",
                  lineHeight: "15px",
                  borderRadius: 9999,
                  background: "#EFF6FF",
                  color: "#1D4ED8",
                  border: "1px solid #BFDBFE",
                  flexShrink: 0,
                }}
              >
                {item.badge}
              </span>
            )}
          </div>
        ),
        onClick: () => {
          navigate(item.path);
          setMobileOpen(false);
        },
      });
    });
    return out;
  }, [visibleItems, collapsed, navigate]);

  const sidebarContent = (isMobile = false) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "#FFFFFF",
      }}
    >
      <div
        style={{
          height: 64,
          display: "flex",
          alignItems: "center",
          padding: collapsed && !isMobile ? "0 12px" : "0 20px",
          borderBottom: "1px solid #EAECF0",
          flexShrink: 0,
        }}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            navigate("/");
            setMobileOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") navigate("/");
          }}
          style={{ cursor: "pointer", width: "100%" }}
        >
          <BrandLogo collapsed={collapsed && !isMobile} />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", paddingTop: 6 }}>
        <Menu
          mode="inline"
          className="bizpulse-nav-menu"
          selectedKeys={[selectedKey]}
          items={menuItems}
          inlineCollapsed={isMobile ? false : collapsed}
        />
      </div>

      <div
        style={{
          borderTop: "1px solid #EAECF0",
          padding: collapsed && !isMobile ? "10px 8px" : "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed && !isMobile ? "center" : "space-between",
          gap: 8,
          flexShrink: 0,
        }}
      >
        {(!collapsed || isMobile) && (
          <div style={{ fontSize: 11, color: "#667085", lineHeight: 1.3 }}>
            <div style={{ fontWeight: 600, color: "#344054" }}>
              {role ? `${role} Workspace` : "BizPulse"}
            </div>
            <div>₹ INR · DD/MM/YYYY</div>
          </div>
        )}
        {!isMobile && (
          <Button
            type="text"
            size="small"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{ color: "#667085", borderRadius: 8 }}
          />
        )}
      </div>
    </div>
  );

  return (
    <AntdLayout style={{ minHeight: "100vh" }}>
      {/* Desktop fixed minimal white sidebar */}
      <AntdLayout.Sider
        className="bizpulse-sider bizpulse-header-desktop-only"
        width={SIDER_WIDTH}
        collapsedWidth={SIDER_COLLAPSED_WIDTH}
        collapsed={collapsed}
        trigger={null}
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          height: "100vh",
          zIndex: 999,
        }}
      >
        {sidebarContent(false)}
      </AntdLayout.Sider>

      {/* Mobile slide-over navigation drawer */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        placement="left"
        width={260}
        styles={{
          body: { padding: 0 },
          header: { display: "none" },
        }}
      >
        {sidebarContent(true)}
      </Drawer>

      <AntdLayout
        style={{
          marginLeft: collapsed ? SIDER_COLLAPSED_WIDTH : SIDER_WIDTH,
          transition: "margin-left 0.2s ease",
          minHeight: "100vh",
        }}
        className="bizpulse-main-shell"
      >
        <Header onOpenMobileMenu={() => setMobileOpen(true)} />
        <AntdLayout.Content
          style={{
            padding: "20px 24px 32px",
            minHeight: "calc(100vh - 64px)",
          }}
        >
          <div className="page-container">{children}</div>
        </AntdLayout.Content>
      </AntdLayout>
    </AntdLayout>
  );
};
