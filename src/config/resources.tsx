import React from "react";

import type { IResourceItem } from "@refinedev/core";

import {
  DashboardOutlined,
  FunnelPlotOutlined,
  ProjectOutlined,
  RiseOutlined,
  ShopOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";

export interface NavItemConfig {
  key: string;
  path: string;
  label: string;
  headerTitle: string;
  headerSubtitle?: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
  dividerBefore?: boolean;
  badge?: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    key: "dashboard",
    path: "/",
    label: "Dashboard",
    headerTitle: "Dashboard",
    headerSubtitle: "Real-time revenue & pipeline overview",
    icon: <DashboardOutlined />,
  },
  {
    key: "companies",
    path: "/companies",
    label: "Companies",
    headerTitle: "Companies",
    headerSubtitle: "Accounts, GSTIN records & annual revenue",
    icon: <ShopOutlined />,
  },
  {
    key: "customers",
    path: "/customers",
    label: "Customers",
    headerTitle: "Customers",
    headerSubtitle: "Active accounts & Indian enterprise contacts",
    icon: <TeamOutlined />,
  },
  {
    key: "leads",
    path: "/leads",
    label: "Leads",
    headerTitle: "Leads Pipeline",
    headerSubtitle: "Track prospects & convert qualified leads",
    icon: <FunnelPlotOutlined />,
  },
  {
    key: "sales",
    path: "/sales",
    label: "Sales",
    headerTitle: "Sales & Deals",
    headerSubtitle: "Regional deal performance in INR",
    icon: <RiseOutlined />,
  },
  {
    key: "tasks",
    path: "/tasks",
    label: "Tasks",
    headerTitle: "Tasks Board",
    headerSubtitle: "Collaborative real-time Kanban board",
    icon: <ProjectOutlined />,
  },
  {
    key: "employees",
    path: "/employees",
    label: "Employees",
    headerTitle: "Employees",
    headerSubtitle: "Team directory, presence & performance",
    icon: <UsergroupAddOutlined />,
  },
  {
    key: "simulator",
    path: "/simulator",
    label: "Demo Simulator",
    headerTitle: "Live Demo Simulator",
    headerSubtitle: "Admin-only real-time event generator",
    icon: <ThunderboltOutlined />,
    adminOnly: true,
    dividerBefore: true,
    badge: "ADMIN",
  },
];

export const ROUTE_META: {
  match: (pathname: string) => boolean;
  title: string;
  subtitle?: string;
  navKey: string;
}[] = [
  {
    match: (p) => p === "/",
    title: "Dashboard",
    subtitle: "Real-time revenue & pipeline overview",
    navKey: "dashboard",
  },
  {
    match: (p) => p.startsWith("/companies/new"),
    title: "New Company",
    subtitle: "Create an Indian enterprise account",
    navKey: "companies",
  },
  {
    match: (p) => p.startsWith("/companies/edit"),
    title: "Company Details",
    subtitle: "Update account profile & GSTIN details",
    navKey: "companies",
  },
  {
    match: (p) => p.startsWith("/companies"),
    title: "Companies",
    subtitle: "Accounts, GSTIN records & annual revenue",
    navKey: "companies",
  },
  {
    match: (p) => p.startsWith("/customers"),
    title: "Customers",
    subtitle: "Active accounts & Indian enterprise contacts",
    navKey: "customers",
  },
  {
    match: (p) => p.startsWith("/leads"),
    title: "Leads Pipeline",
    subtitle: "Track prospects & convert qualified leads",
    navKey: "leads",
  },
  {
    match: (p) => p.startsWith("/sales"),
    title: "Sales & Deals",
    subtitle: "Regional deal performance in INR",
    navKey: "sales",
  },
  {
    match: (p) => p.startsWith("/tasks"),
    title: "Tasks Board",
    subtitle: "Collaborative real-time Kanban board",
    navKey: "tasks",
  },
  {
    match: (p) => p.startsWith("/employees"),
    title: "Employees",
    subtitle: "Team directory, presence & performance",
    navKey: "employees",
  },
  {
    match: (p) => p.startsWith("/simulator"),
    title: "Live Demo Simulator",
    subtitle: "Admin-only real-time event generator",
    navKey: "simulator",
  },
];

export const resources: IResourceItem[] = NAV_ITEMS.map((item) => ({
  name: item.key,
  list: item.path,
  create:
    item.key === "companies" || item.key === "tasks"
      ? `${item.path}/new`
      : undefined,
  edit:
    item.key === "companies" || item.key === "tasks"
      ? `${item.path}/edit/:id`
      : undefined,
  meta: {
    label: item.label,
    icon: item.icon,
    adminOnly: item.adminOnly,
  },
}));
