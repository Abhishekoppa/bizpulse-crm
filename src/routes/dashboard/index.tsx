import "./dashboard.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";

import {
  CheckSquareOutlined,
  FunnelPlotOutlined,
  ReloadOutlined,
  TeamOutlined,
  TrophyOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { Alert, Button, Col, Row } from "antd";
import dayjs from "dayjs";

import {
  apiGet,
  useSocket,
  useSocketEvent,
} from "@/providers/bizpulse";
import { formatINR } from "@/utilities";

import {
  CalendarUpcomingEvents,
  DashboardDealsChart,
  DashboardLatestActivities,
  DashboardTotalCountCard,
} from "./components";
import {
  type ActivityItem,
  type DashboardMetrics,
  formatNumberIN,
  getRecordId,
  isDashboardMetricsPayload,
  unwrapArrayResponse,
  unwrapObjectResponse,
} from "./types";

const METRICS_REFRESH_EVENTS = [
  "sale:created",
  "sale:updated",
  "sale:deleted",
  "lead:created",
  "lead:updated",
  "lead:deleted",
  "customer:created",
  "customer:updated",
  "customer:deleted",
  "task:created",
  "task:updated",
  "task:deleted",
] as const;

type KpiKey =
  | "totalRevenue"
  | "monthlySales"
  | "activeLeads"
  | "totalCustomers"
  | "dealsClosed"
  | "pendingTasks";

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { connected } = useSocket();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [pulsingKpis, setPulsingKpis] = useState<Partial<Record<KpiKey, boolean>>>({});

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [latestArrivedId, setLatestArrivedId] = useState<string | null>(null);

  const prevMetricsRef = useRef<DashboardMetrics | null>(null);
  const refreshTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const activityFlashTimerRef = useRef<number | null>(null);

  const triggerKpiPulses = useCallback((next: DashboardMetrics) => {
    const prev = prevMetricsRef.current;
    prevMetricsRef.current = next;
    if (!prev) return;

    const changed: Partial<Record<KpiKey, boolean>> = {};
    if (prev.totalRevenue !== next.totalRevenue) changed.totalRevenue = true;
    if (prev.activeLeads !== next.activeLeads) changed.activeLeads = true;
    if (prev.totalCustomers !== next.totalCustomers) changed.totalCustomers = true;
    if (prev.dealsClosed !== next.dealsClosed) changed.dealsClosed = true;
    if (prev.pendingTasks !== next.pendingTasks) changed.pendingTasks = true;

    const prevLastMonthRev =
      prev.monthlySales[prev.monthlySales.length - 1]?.revenue ?? 0;
    const nextLastMonthRev =
      next.monthlySales[next.monthlySales.length - 1]?.revenue ?? 0;
    if (prevLastMonthRev !== nextLastMonthRev) changed.monthlySales = true;

    if (Object.keys(changed).length === 0) return;

    setPulsingKpis(changed);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setPulsingKpis({});
    }, 1800);
  }, []);

  const fetchMetrics = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setMetricsLoading(true);
        setMetricsError(null);
        const res = await apiGet<unknown>("/api/dashboard/metrics");
        const parsed = unwrapObjectResponse<DashboardMetrics>(res);
        if (parsed && typeof parsed.totalRevenue === "number") {
          const normalized: DashboardMetrics = {
            totalRevenue: Number(parsed.totalRevenue) || 0,
            activeLeads: Number(parsed.activeLeads) || 0,
            totalCustomers: Number(parsed.totalCustomers) || 0,
            dealsClosed: Number(parsed.dealsClosed) || 0,
            pendingTasks: Number(parsed.pendingTasks) || 0,
            monthlySales: Array.isArray(parsed.monthlySales)
              ? parsed.monthlySales
              : [],
          };
          triggerKpiPulses(normalized);
          setMetrics(normalized);
        } else {
          throw new Error("Invalid metrics payload received from server");
        }
      } catch (err) {
        setMetricsError(
          err instanceof Error ? err.message : "Failed to load dashboard metrics",
        );
      } finally {
        setMetricsLoading(false);
      }
    },
    [triggerKpiPulses],
  );

  const fetchActivities = useCallback(async (silent = false) => {
    try {
      if (!silent) setActivitiesLoading(true);
      setActivitiesError(null);
      const res = await apiGet<unknown>("/api/activities?limit=15");
      setActivities(unwrapArrayResponse<ActivityItem>(res).slice(0, 15));
    } catch (err) {
      setActivitiesError(
        err instanceof Error ? err.message : "Failed to load activity feed",
      );
    } finally {
      setActivitiesLoading(false);
    }
  }, []);

  const scheduleMetricsRefresh = useCallback(() => {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => {
      fetchMetrics(true);
    }, 220);
  }, [fetchMetrics]);

  useEffect(() => {
    fetchMetrics();
    fetchActivities();

    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      if (activityFlashTimerRef.current)
        window.clearTimeout(activityFlashTimerRef.current);
    };
  }, [fetchMetrics, fetchActivities]);

  useSocketEvent("dashboard:updated", (payload: unknown) => {
    const candidate = unwrapObjectResponse<unknown>(payload);
    if (isDashboardMetricsPayload(candidate)) {
      triggerKpiPulses(candidate);
      setMetrics(candidate);
      setMetricsError(null);
      setMetricsLoading(false);
    } else {
      scheduleMetricsRefresh();
    }
  });

  useSocketEvent("demo:reset", () => {
    fetchMetrics(true);
    fetchActivities(true);
  });

  useSocketEvent("activity:created", (payload: unknown) => {
    const incoming = unwrapObjectResponse<ActivityItem>(payload);
    if (!incoming) return;
    const incomingId = getRecordId(incoming);

    setActivities((prev) => {
      if (incomingId && prev.some((item) => getRecordId(item) === incomingId)) {
        return prev;
      }
      return [incoming, ...prev].slice(0, 15);
    });

    if (incomingId) {
      setLatestArrivedId(incomingId);
      if (activityFlashTimerRef.current)
        window.clearTimeout(activityFlashTimerRef.current);
      activityFlashTimerRef.current = window.setTimeout(() => {
        setLatestArrivedId(null);
      }, 1900);
    }
  });

  // Subscribe to all domain mutation events for live KPI & chart sync
  useSocketEvent([...METRICS_REFRESH_EVENTS], scheduleMetricsRefresh);

  const currentMonthStats = useMemo(() => {
    const points = metrics?.monthlySales ?? [];
    if (points.length === 0) {
      return {
        label: dayjs().format("MMM YYYY"),
        revenue: 0,
        dealsCount: 0,
      };
    }
    const nowMonth = dayjs().month() + 1;
    const nowYear = dayjs().year();
    const matched = points.find(
      (p) => p.month === nowMonth && p.year === nowYear,
    );
    const chosen = matched ?? points[points.length - 1];
    return {
      label: chosen.label,
      revenue: Number(chosen.revenue) || 0,
      dealsCount: Number(chosen.dealsCount) || 0,
    };
  }, [metrics?.monthlySales]);

  const monthlySparkline = useMemo(() => {
    return (metrics?.monthlySales ?? []).map((point, idx) => ({
      index: String(idx + 1),
      value: Number(point.revenue) || 0,
    }));
  }, [metrics?.monthlySales]);

  const handleManualRefresh = () => {
    fetchMetrics(true);
    fetchActivities(true);
  };

  return (
    <div className="page-container">
      <div
        style={{
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: "#0F172A",
            }}
          >
            BizPulse Command Center
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#667085" }}>
            Real-time INR revenue analytics, sales pipeline, and live team
            activity across India.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 9999,
              fontSize: 12,
              fontWeight: 600,
              color: connected ? "#059669" : "#D97706",
              backgroundColor: connected ? "#ECFDF5" : "#FFFBEB",
              border: `1px solid ${connected ? "#A7F3D0" : "#FDE68A"}`,
            }}
          >
            <span
              className={`bizpulse-live-dot ${connected ? "bizpulse-live-dot-connected" : "bizpulse-live-dot-offline"}`}
            />
            {connected ? "Real-Time Sync On" : "Reconnecting..."}
          </span>
          <Button
            icon={<ReloadOutlined />}
            onClick={handleManualRefresh}
            style={{ borderRadius: 10, fontWeight: 500 }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {metricsError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 20, borderRadius: 12 }}
          message="Unable to fetch live dashboard metrics"
          description={metricsError}
          action={
            <Button size="small" danger onClick={() => fetchMetrics()}>
              Retry
            </Button>
          }
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={8}>
          <DashboardTotalCountCard
            title="Total Revenue"
            value={formatINR(metrics?.totalRevenue ?? 0)}
            subtitle="Cumulative won sales (INR)"
            badgeLabel="Live"
            icon={<WalletOutlined style={{ color: "#059669", fontSize: 16 }} />}
            primaryColor="#059669"
            badgeBg="#ECFDF5"
            isLoading={metricsLoading}
            isPulsing={Boolean(pulsingKpis.totalRevenue)}
            onClick={() => navigate("/sales")}
          />
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <DashboardTotalCountCard
            title="Monthly Sales"
            value={formatINR(currentMonthStats.revenue)}
            subtitle={`${currentMonthStats.label} · ${formatNumberIN(currentMonthStats.dealsCount)} deals`}
            badgeLabel={currentMonthStats.label}
            icon={
              <span
                style={{
                  color: "#1D4ED8",
                  fontSize: 17,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                ₹
              </span>
            }
            primaryColor="#1D4ED8"
            badgeBg="#EFF6FF"
            isLoading={metricsLoading}
            isPulsing={Boolean(pulsingKpis.monthlySales)}
            sparklineData={monthlySparkline}
            onClick={() => navigate("/sales")}
          />
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <DashboardTotalCountCard
            title="Active Leads"
            value={formatNumberIN(metrics?.activeLeads ?? 0)}
            subtitle="Open opportunities in pipeline"
            badgeLabel="Pipeline"
            icon={<FunnelPlotOutlined style={{ color: "#D97706", fontSize: 16 }} />}
            primaryColor="#D97706"
            badgeBg="#FFFBEB"
            isLoading={metricsLoading}
            isPulsing={Boolean(pulsingKpis.activeLeads)}
            onClick={() => navigate("/leads")}
          />
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <DashboardTotalCountCard
            title="Total Customers"
            value={formatNumberIN(metrics?.totalCustomers ?? 0)}
            subtitle="Registered Indian accounts"
            badgeLabel="Accounts"
            icon={<TeamOutlined style={{ color: "#1D4ED8", fontSize: 16 }} />}
            primaryColor="#1D4ED8"
            badgeBg="#EFF6FF"
            isLoading={metricsLoading}
            isPulsing={Boolean(pulsingKpis.totalCustomers)}
            onClick={() => navigate("/customers")}
          />
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <DashboardTotalCountCard
            title="Deals Closed"
            value={formatNumberIN(metrics?.dealsClosed ?? 0)}
            subtitle="Successfully converted sales"
            badgeLabel="Won"
            icon={<TrophyOutlined style={{ color: "#059669", fontSize: 16 }} />}
            primaryColor="#059669"
            badgeBg="#ECFDF5"
            isLoading={metricsLoading}
            isPulsing={Boolean(pulsingKpis.dealsClosed)}
            onClick={() => navigate("/sales")}
          />
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <DashboardTotalCountCard
            title="Pending Tasks"
            value={formatNumberIN(metrics?.pendingTasks ?? 0)}
            subtitle="Tasks awaiting completion"
            badgeLabel={(metrics?.pendingTasks ?? 0) > 0 ? "Action" : "Clear"}
            icon={
              <CheckSquareOutlined
                style={{
                  color: (metrics?.pendingTasks ?? 0) > 0 ? "#DC2626" : "#475467",
                  fontSize: 16,
                }}
              />
            }
            primaryColor={(metrics?.pendingTasks ?? 0) > 0 ? "#DC2626" : "#475467"}
            badgeBg={(metrics?.pendingTasks ?? 0) > 0 ? "#FEF2F2" : "#F2F4F7"}
            isLoading={metricsLoading}
            isPulsing={Boolean(pulsingKpis.pendingTasks)}
            onClick={() => navigate("/tasks")}
          />
        </Col>
      </Row>

      <Row gutter={[20, 20]} style={{ marginTop: 20 }}>
        <Col xs={24} lg={15} xl={16}>
          <DashboardDealsChart
            monthlySales={metrics?.monthlySales ?? []}
            isLoading={metricsLoading}
            isError={Boolean(metricsError)}
          />
        </Col>
        <Col xs={24} lg={9} xl={8}>
          <CalendarUpcomingEvents />
        </Col>
      </Row>

      <Row gutter={[20, 20]} style={{ marginTop: 20 }}>
        <Col xs={24}>
          <DashboardLatestActivities
            activities={activities}
            isLoading={activitiesLoading}
            isError={Boolean(activitiesError)}
            errorMessage={activitiesError ?? undefined}
            isLiveConnected={connected}
            latestArrivedId={latestArrivedId}
            onRetry={() => fetchActivities()}
          />
        </Col>
      </Row>
    </div>
  );
};
