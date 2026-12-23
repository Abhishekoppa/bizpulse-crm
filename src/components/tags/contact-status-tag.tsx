import React from "react";

import {
  CheckCircleOutlined,
  MinusCircleOutlined,
  PlayCircleFilled,
  PlayCircleOutlined,
} from "@ant-design/icons";
import { Tag } from "antd";

import type { ContactStatus } from "@/graphql/schema.types";

type Props = {
  status: ContactStatus;
};

type PillStyle = {
  icon: React.ReactNode;
  color: string;
  bg: string;
};

export const ContactStatusTag = ({ status }: Props) => {
  let style: PillStyle = {
    icon: null,
    color: "#475467",
    bg: "#F2F4F7",
  };

  switch (status) {
    case "NEW":
    case "CONTACTED":
    case "INTERESTED":
      style = {
        icon: <PlayCircleOutlined />,
        color: "#1D4ED8",
        bg: "#EFF6FF",
      };
      break;
    case "UNQUALIFIED":
    case "LOST":
    case "CHURNED":
      style = {
        icon: <MinusCircleOutlined />,
        color: "#DC2626",
        bg: "#FEF2F2",
      };
      break;
    case "QUALIFIED":
    case "NEGOTIATION":
      style = {
        icon: <PlayCircleFilled />,
        color: "#D97706",
        bg: "#FFFBEB",
      };
      break;
    case "WON":
      style = {
        icon: <CheckCircleOutlined />,
        color: "#059669",
        bg: "#ECFDF5",
      };
      break;
    default:
      break;
  }

  return (
    <Tag
      bordered={false}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        textTransform: "capitalize",
        color: style.color,
        backgroundColor: style.bg,
        borderRadius: 9999,
        padding: "2px 10px",
        fontSize: 12,
        fontWeight: 600,
        marginInlineEnd: 0,
      }}
    >
      {style.icon}
      <span>{status.toLowerCase()}</span>
    </Tag>
  );
};
