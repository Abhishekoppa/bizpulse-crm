import React from "react";

import { RiseOutlined } from "@ant-design/icons";
import { Area, type AreaConfig } from "@ant-design/plots";
import { Card, Empty, Skeleton } from "antd";

import { formatINR } from "@/utilities";

import { formatINRCompact, formatNumberIN, type MonthlySalesPoint } from "../../types";

type Props = {
  monthlySales: MonthlySalesPoint[];
  isLoading: boolean;
  isError?: boolean;
};

export const DashboardDealsChart = ({
  monthlySales,
  isLoading,
  isError = false,
}: Props) => {
  const chartData = React.useMemo(() => {
    return monthlySales.map((point) => ({
      label: point.label,
      revenue: Number(point.revenue) || 0,
      dealsCount: Number(point.dealsCount) || 0,
    }));
  }, [monthlySales]);

  const totals = React.useMemo(() => {
    return chartData.reduce(
      (acc, point) => {
        acc.revenue += point.revenue;
        acc.deals += point.dealsCount;
        return acc;
      },
      { revenue: 0, deals: 0 },
    );
  }, [chartData]);

  const config: AreaConfig = {
    data: chartData,
    xField: "label",
    yField: "revenue",
    animation: true,
    startOnZero: true,
    smooth: true,
    padding: [20, 20, 32, 62],
    xAxis: {
      line: {
        style: {
          stroke: "#EAECF0",
        },
      },
      tickLine: null,
      label: {
        style: {
          fill: "#667085",
          fontSize: 12,
          fontFamily: "Inter, sans-serif",
        },
      },
    },
    yAxis: {
      tickCount: 5,
      grid: {
        line: {
          style: {
            stroke: "#EAECF0",
            lineDash: [4, 4],
            lineWidth: 1,
          },
        },
      },
      label: {
        formatter: (v) => formatINRCompact(Number(v)),
        style: {
          fill: "#667085",
          fontSize: 12,
          fontFamily: "Inter, sans-serif",
        },
      },
    },
    point: {
      size: 3.5,
      shape: "circle",
      style: {
        fill: "#FFFFFF",
        stroke: "#059669",
        lineWidth: 2,
      },
    },
    tooltip: {
      showCrosshairs: true,
      crosshairs: {
        line: {
          style: {
            stroke: "#CBD5E1",
            lineDash: [3, 3],
          },
        },
      },
      domStyles: {
        "g2-tooltip": {
          borderRadius: "10px",
          border: "1px solid #EAECF0",
          boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
          padding: "10px 14px",
          fontFamily: "Inter, sans-serif",
          fontVariantNumeric: "tabular-nums",
          color: "#0F172A",
        },
        "g2-tooltip-title": {
          color: "#667085",
          fontSize: "12px",
          fontWeight: "600",
          marginBottom: "6px",
        },
        "g2-tooltip-list-item": {
          fontSize: "13px",
          fontWeight: "600",
        },
      },
      customItems: (originalItems) => {
        if (!originalItems.length) return [];
        const datum = originalItems[0].data as {
          revenue: number;
          dealsCount: number;
        };
        return [
          {
            ...originalItems[0],
            name: "Revenue",
            value: formatINR(datum.revenue),
            color: "#059669",
          },
          {
            ...originalItems[0],
            name: "Deals Closed",
            value: formatNumberIN(datum.dealsCount),
            color: "#1D4ED8",
          },
        ];
      },
    },
    line: {
      color: "#059669",
      size: 2.5,
    },
    areaStyle: () => ({
      fill: "l(270) 0:rgba(255,255,255,0) 0.5:rgba(5,150,105,0.08) 1:rgba(5,150,105,0.28)",
    }),
    color: "#059669",
  };

  return (
    <Card
      className="fintech-card"
      style={{ height: "100%", minHeight: 430 }}
      styles={{
        header: { padding: "14px 20px" },
        body: { padding: "20px 20px 16px 20px" },
      }}
      title={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                backgroundColor: "#ECFDF5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <RiseOutlined style={{ color: "#059669", fontSize: 15 }} />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#0F172A" }}>
                Monthly Sales &amp; Revenue
              </div>
              <div style={{ fontSize: 12, fontWeight: 400, color: "#667085" }}>
                Closed deal revenue in INR (₹) from live MongoDB aggregations
              </div>
            </div>
          </div>

          {!isLoading && !isError && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span
                className="tabular-nums"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#059669",
                  backgroundColor: "#ECFDF5",
                  padding: "3px 10px",
                  borderRadius: 9999,
                }}
              >
                {formatINR(totals.revenue)}
              </span>
              <span
                className="tabular-nums"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#1D4ED8",
                  backgroundColor: "#EFF6FF",
                  padding: "3px 10px",
                  borderRadius: 9999,
                }}
              >
                {formatNumberIN(totals.deals)} deals
              </span>
            </div>
          )}
        </div>
      }
    >
      {isLoading ? (
        <div style={{ padding: "24px 8px" }}>
          <Skeleton active paragraph={{ rows: 7 }} title={false} />
        </div>
      ) : isError ? (
        <div
          style={{
            height: 320,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#DC2626",
            fontSize: 13,
          }}
        >
          Unable to load monthly sales data.
        </div>
      ) : chartData.length === 0 ? (
        <div
          style={{
            height: 320,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Empty
            description={
              <span style={{ color: "#667085", fontSize: 13 }}>
                No monthly sales recorded yet
              </span>
            }
          />
        </div>
      ) : (
        <Area {...config} height={320} />
      )}
    </Card>
  );
};
