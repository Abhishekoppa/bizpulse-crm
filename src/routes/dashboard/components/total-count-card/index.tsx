import React from "react";

import { Area, type AreaConfig } from "@ant-design/plots";
import { Card, Skeleton } from "antd";

export type DashboardKpiCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  badgeLabel?: string;
  icon: React.ReactNode;
  primaryColor: string;
  badgeBg: string;
  isLoading: boolean;
  isPulsing?: boolean;
  sparklineData?: { index: string; value: number }[];
  onClick?: () => void;
};

export const DashboardTotalCountCard = ({
  title,
  value,
  subtitle,
  badgeLabel,
  icon,
  primaryColor,
  badgeBg,
  isLoading,
  isPulsing = false,
  sparklineData,
  onClick,
}: DashboardKpiCardProps) => {
  const hasSparkline = Array.isArray(sparklineData) && sparklineData.length > 1;

  const sparklineConfig: AreaConfig = {
    appendPadding: [2, 0, 0, 0],
    padding: 0,
    syncViewPadding: true,
    data: sparklineData ?? [],
    autoFit: true,
    tooltip: false,
    animation: false,
    xField: "index",
    yField: "value",
    xAxis: false,
    yAxis: {
      tickCount: 4,
      label: { style: { fill: "transparent" } },
      grid: { line: { style: { stroke: "transparent" } } },
    },
    smooth: true,
    areaStyle: () => ({
      fill: `l(270) 0:rgba(255,255,255,0) 0.35:${badgeBg} 1:${primaryColor}33`,
    }),
    line: {
      color: primaryColor,
      size: 2,
    },
  };

  return (
    <Card
      className={`fintech-card fintech-card-interactive${isPulsing ? " bizpulse-kpi-updated" : ""}`}
      style={{
        height: 138,
        cursor: onClick ? "pointer" : "default",
      }}
      onClick={onClick}
      styles={{
        body: {
          padding: "18px 20px",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        },
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: badgeBg,
              flexShrink: 0,
            }}
          >
            {icon}
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              color: "#667085",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </span>
        </div>

        {(badgeLabel || isPulsing) && (
          <span
            className="tabular-nums"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11,
              fontWeight: 600,
              color: primaryColor,
              backgroundColor: badgeBg,
              padding: "2px 8px",
              borderRadius: 9999,
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            {isPulsing && (
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: primaryColor,
                  display: "inline-block",
                }}
              />
            )}
            {isPulsing ? "Updated" : badgeLabel}
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
          marginTop: 6,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            className="tabular-nums"
            style={{
              fontSize: 28,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              color: "#0F172A",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {isLoading ? (
              <Skeleton.Button
                active
                style={{
                  width: 110,
                  height: 30,
                  borderRadius: 8,
                }}
              />
            ) : (
              value
            )}
          </div>
          {subtitle && !isLoading && (
            <div
              style={{
                marginTop: 4,
                fontSize: 12,
                color: "#667085",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>

        {hasSparkline && !isLoading && (
          <div style={{ width: "36%", height: 42, minWidth: 68, flexShrink: 0 }}>
            <Area {...sparklineConfig} />
          </div>
        )}
      </div>
    </Card>
  );
};
