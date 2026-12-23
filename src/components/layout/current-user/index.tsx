import React from "react";

import { useNavigate } from "react-router";

import {
  EnvironmentOutlined,
  LogoutOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import { App as AntdApp, Button, Popover, Tag } from "antd";

import { useAuth } from "@/providers/bizpulse";

import { CustomAvatar } from "../../custom-avatar";
import { Text } from "../../text";
import { AccountSettings } from "../account-settings";

const ROLE_BADGE_STYLES: Record<
  string,
  { bg: string; color: string; border: string }
> = {
  Admin: { bg: "#EFF6FF", color: "#1D4ED8", border: "#BFDBFE" },
  Manager: { bg: "#ECFDF5", color: "#059669", border: "#A7F3D0" },
  Employee: { bg: "#F2F4F7", color: "#344054", border: "#EAECF0" },
};

export const CurrentUser: React.FC = () => {
  const [opened, setOpened] = React.useState(false);
  const [popoverOpen, setPopoverOpen] = React.useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();

  const roleStyle = ROLE_BADGE_STYLES[user?.role || "Employee"];

  const handleLogout = async () => {
    setPopoverOpen(false);
    await logout();
    message.info("Signed out of BizPulse");
    navigate("/login", { replace: true });
  };

  const locationText = [user?.city, user?.state].filter(Boolean).join(", ");

  const content = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        minWidth: 252,
      }}
    >
      <div
        style={{
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Text strong style={{ color: "#0F172A", fontSize: 14 }}>
            {user?.name || "Workspace User"}
          </Text>
          {user?.role && (
            <Tag
              style={{
                margin: 0,
                fontSize: 11,
                fontWeight: 600,
                borderRadius: 9999,
                padding: "0 8px",
                lineHeight: "18px",
                background: roleStyle.bg,
                color: roleStyle.color,
                borderColor: roleStyle.border,
              }}
            >
              {user.role}
            </Tag>
          )}
        </div>
        <Text size="xs" style={{ color: "#667085" }}>
          {user?.email || ""}
        </Text>
        {(user?.jobTitle || locationText) && (
          <div
            style={{
              marginTop: 4,
              paddingTop: 6,
              borderTop: "1px dashed #F2F4F7",
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {user?.jobTitle && (
              <span style={{ fontSize: 12, color: "#475467", fontWeight: 500 }}>
                {user.jobTitle}
              </span>
            )}
            {locationText && (
              <span style={{ fontSize: 11.5, color: "#667085" }}>
                <EnvironmentOutlined style={{ marginRight: 4 }} />
                {locationText}
                {user?.region ? ` · ${user.region}` : ""}
              </span>
            )}
          </div>
        )}
      </div>

      <div
        style={{
          borderTop: "1px solid #EAECF0",
          padding: "6px",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Button
          style={{
            textAlign: "left",
            justifyContent: "flex-start",
            borderRadius: 8,
            color: "#344054",
          }}
          icon={<SettingOutlined />}
          type="text"
          block
          onClick={() => {
            setPopoverOpen(false);
            setOpened(true);
          }}
        >
          Account settings
        </Button>
        <Button
          style={{
            textAlign: "left",
            justifyContent: "flex-start",
            borderRadius: 8,
            color: "#DC2626",
          }}
          icon={<LogoutOutlined />}
          type="text"
          block
          onClick={handleLogout}
        >
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <Popover
        open={popoverOpen}
        onOpenChange={setPopoverOpen}
        placement="bottomRight"
        content={content}
        trigger="click"
        styles={{ body: { padding: 0, borderRadius: 12, overflow: "hidden" } }}
        overlayStyle={{ zIndex: 1050 }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: "4px 10px 4px 4px",
            borderRadius: 9999,
            border: "1px solid #EAECF0",
            background: "#FFFFFF",
            cursor: "pointer",
            transition: "border-color 0.15s ease, background-color 0.15s ease",
            lineHeight: 1.2,
          }}
        >
          <CustomAvatar
            name={user?.name}
            src={user?.avatarUrl}
            size={30}
            style={{
              backgroundColor: "#1D4ED8",
              fontSize: 12,
              fontWeight: 600,
            }}
          />
          {user?.name && (
            <div
              className="bizpulse-header-desktop-only"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: "#0F172A",
                  whiteSpace: "nowrap",
                }}
              >
                {user.name}
              </span>
              {user.role && (
                <Tag
                  style={{
                    margin: 0,
                    fontSize: 10.5,
                    fontWeight: 600,
                    borderRadius: 9999,
                    padding: "0 7px",
                    lineHeight: "17px",
                    background: roleStyle.bg,
                    color: roleStyle.color,
                    borderColor: roleStyle.border,
                  }}
                >
                  {user.role}
                </Tag>
              )}
            </div>
          )}
        </div>
      </Popover>
      {user && (
        <AccountSettings
          opened={opened}
          setOpened={setOpened}
          userId={user.id}
        />
      )}
    </>
  );
};
