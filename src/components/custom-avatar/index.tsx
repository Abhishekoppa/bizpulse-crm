import React from "react";

import type { AvatarProps } from "antd";
import { Avatar as AntdAvatar } from "antd";

import { getNameInitials, getRandomColorFromString } from "@/utilities";

type Props = AvatarProps & {
  name?: string;
};

const CustomAvatarComponent = ({ name = "", style, src, ...rest }: Props) => {
  const validSrc =
    typeof src === "string" ? (src.trim() ? src : undefined) : src || undefined;

  return (
    <AntdAvatar
      alt={name}
      size="small"
      src={validSrc}
      style={{
        backgroundColor: validSrc
          ? "transparent"
          : getRandomColorFromString(name),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        flexShrink: 0,
        ...style,
      }}
      {...rest}
    >
      {getNameInitials(name)}
    </AntdAvatar>
  );
};

export const CustomAvatar = React.memo(
  CustomAvatarComponent,
  (prevProps, nextProps) => {
    return (
      prevProps.name === nextProps.name &&
      prevProps.src === nextProps.src &&
      prevProps.size === nextProps.size
    );
  },
);
