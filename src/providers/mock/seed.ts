import dayjs from "dayjs";

export interface MockUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  timezone: string;
  avatarUrl: string | null;
}

export interface MockCompany {
  id: string;
  name: string;
  avatarUrl: string | null;
  totalRevenue: number;
  industry: string;
  companySize: string;
  businessType: string;
  country: string;
  website: string;
  salesOwnerId: string;
  salesOwner?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  dealsAggregate: { sum: { value: number } }[];
  createdAt: string;
  updatedAt: string;
}

export interface MockContact {
  id: string;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  status: string;
  avatarUrl: string | null;
  company: { id: string; name: string };
  companyId: string;
  createdAt: string;
}

export interface MockDealStage {
  id: string;
  title: string;
  dealsAggregate: {
    groupBy: {
      closeDateMonth: number;
      closeDateYear: number;
    };
    sum: {
      value: number;
    };
  }[];
  createdAt: string;
}

export interface MockDeal {
  id: string;
  title: string;
  value: number;
  stageId: string;
  stage?: { id: string; title: string };
  companyId: string;
  company?: { id: string; name: string; avatarUrl: string | null };
  createdAt: string;
}

export interface MockAudit {
  id: string;
  action: "CREATE" | "UPDATE" | "DELETE";
  targetEntity: string;
  targetId: number;
  changes: { field: string; from: string | null; to: string | null }[];
  user: { id: string; name: string; avatarUrl: string | null };
  createdAt: string;
}

export interface MockEvent {
  id: string;
  title: string;
  color: string;
  startDate: string;
  endDate: string;
}

export interface MockTaskStage {
  id: string;
  title: string;
  createdAt: string;
}

export interface MockTask {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  completed: boolean;
  stageId: string | null;
  stage?: { id: string; title: string } | null;
  users: { id: string; name: string; avatarUrl: string | null }[];
  checklist: { title: string; checked: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export interface MockDB {
  users: MockUser[];
  companies: MockCompany[];
  contacts: MockContact[];
  dealStages: MockDealStage[];
  deals: MockDeal[];
  audits: MockAudit[];
  events: MockEvent[];
  taskStages: MockTaskStage[];
  tasks: MockTask[];
}

export const createSeedData = (): MockDB => {
  const now = dayjs();

  const users: MockUser[] = [
    {
      id: "1",
      name: "Alex Morgan",
      email: "alex.morgan@ledgercrm.io",
      phone: "+1 (415) 555-0194",
      jobTitle: "VP of Revenue Operations",
      timezone: "America/Los_Angeles",
      avatarUrl: null,
    },
    {
      id: "2",
      name: "Maya Lin",
      email: "maya.lin@ledgercrm.io",
      phone: "+1 (415) 555-0142",
      jobTitle: "Enterprise Account Executive",
      timezone: "America/Los_Angeles",
      avatarUrl: null,
    },
    {
      id: "3",
      name: "Daniel Brooks",
      email: "daniel.brooks@ledgercrm.io",
      phone: "+1 (212) 555-0178",
      jobTitle: "Strategic Partnerships Lead",
      timezone: "America/New_York",
      avatarUrl: null,
    },
    {
      id: "4",
      name: "Priya Nair",
      email: "priya.nair@ledgercrm.io",
      phone: "+1 (650) 555-0163",
      jobTitle: "Solutions Architect",
      timezone: "America/Los_Angeles",
      avatarUrl: null,
    },
    {
      id: "5",
      name: "Lucas Meyer",
      email: "lucas.meyer@ledgercrm.io",
      phone: "+1 (312) 555-0129",
      jobTitle: "Customer Success Manager",
      timezone: "America/Chicago",
      avatarUrl: null,
    },
  ];

  const userSummary = (id: string) => {
    const u = users.find((x) => x.id === id) ?? users[0];
    return { id: u.id, name: u.name, avatarUrl: u.avatarUrl };
  };

  const companySeed = [
    {
      id: "1",
      name: "Northstar Financial",
      totalRevenue: 485000,
      industry: "FINANCIAL_SERVICES",
      companySize: "ENTERPRISE",
      businessType: "B2B",
      country: "United States",
      website: "https://northstarfin.io",
      salesOwnerId: "1",
      openDeals: 142500,
      daysAgo: 1,
    },
    {
      id: "2",
      name: "Meridian Cloud Systems",
      totalRevenue: 312000,
      industry: "TECHNOLOGY",
      companySize: "LARGE",
      businessType: "B2B",
      country: "United States",
      website: "https://meridiancloud.dev",
      salesOwnerId: "2",
      openDeals: 96000,
      daysAgo: 2,
    },
    {
      id: "3",
      name: "Helios Payments",
      totalRevenue: 620000,
      industry: "FINANCIAL_SERVICES",
      companySize: "ENTERPRISE",
      businessType: "B2B",
      country: "United Kingdom",
      website: "https://heliospay.co.uk",
      salesOwnerId: "3",
      openDeals: 184000,
      daysAgo: 3,
    },
    {
      id: "4",
      name: "Vertex Logistics",
      totalRevenue: 198000,
      industry: "LOGISTICS",
      companySize: "MEDIUM",
      businessType: "B2B",
      country: "Germany",
      website: "https://vertexlogistics.de",
      salesOwnerId: "4",
      openDeals: 54000,
      daysAgo: 4,
    },
    {
      id: "5",
      name: "Clearwater Health",
      totalRevenue: 428000,
      industry: "HEALTHCARE",
      companySize: "LARGE",
      businessType: "B2B",
      country: "Canada",
      website: "https://clearwaterhealth.ca",
      salesOwnerId: "2",
      openDeals: 118500,
      daysAgo: 6,
    },
    {
      id: "6",
      name: "Cobalt Energy Labs",
      totalRevenue: 274000,
      industry: "ENERGY",
      companySize: "MEDIUM",
      businessType: "B2B",
      country: "United States",
      website: "https://cobaltenergy.io",
      salesOwnerId: "5",
      openDeals: 73200,
      daysAgo: 8,
    },
    {
      id: "7",
      name: "Vanguard Retail Group",
      totalRevenue: 530000,
      industry: "RETAIL",
      companySize: "ENTERPRISE",
      businessType: "B2C",
      country: "United States",
      website: "https://vanguardretail.com",
      salesOwnerId: "1",
      openDeals: 129000,
      daysAgo: 10,
    },
    {
      id: "8",
      name: "Harborline Insurance",
      totalRevenue: 390000,
      industry: "INSURANCE",
      companySize: "LARGE",
      businessType: "B2B",
      country: "United Kingdom",
      website: "https://harborline.co",
      salesOwnerId: "3",
      openDeals: 87400,
      daysAgo: 12,
    },
    {
      id: "9",
      name: "Atlas Robotics",
      totalRevenue: 245000,
      industry: "INDUSTRIAL_MANUFACTURING",
      companySize: "MEDIUM",
      businessType: "B2B",
      country: "Japan",
      website: "https://atlasrobotics.jp",
      salesOwnerId: "4",
      openDeals: 61800,
      daysAgo: 14,
    },
    {
      id: "10",
      name: "Solstice Media",
      totalRevenue: 162000,
      industry: "MEDIA",
      companySize: "SMALL",
      businessType: "B2C",
      country: "France",
      website: "https://solsticemedia.fr",
      salesOwnerId: "5",
      openDeals: 38500,
      daysAgo: 16,
    },
    {
      id: "11",
      name: "Beacon Analytics",
      totalRevenue: 342000,
      industry: "TECHNOLOGY",
      companySize: "LARGE",
      businessType: "B2B",
      country: "United States",
      website: "https://beaconanalytics.ai",
      salesOwnerId: "2",
      openDeals: 104000,
      daysAgo: 19,
    },
    {
      id: "12",
      name: "Kestrel Bio",
      totalRevenue: 289000,
      industry: "LIFE_SCIENCES",
      companySize: "MEDIUM",
      businessType: "B2B",
      country: "Switzerland",
      website: "https://kestrelbio.ch",
      salesOwnerId: "4",
      openDeals: 68900,
      daysAgo: 21,
    },
    {
      id: "13",
      name: "Pinnacle Freight",
      totalRevenue: 415000,
      industry: "TRANSPORTATION",
      companySize: "LARGE",
      businessType: "B2B",
      country: "Netherlands",
      website: "https://pinnaclefreight.nl",
      salesOwnerId: "3",
      openDeals: 92000,
      daysAgo: 24,
    },
    {
      id: "14",
      name: "CivicGrid Systems",
      totalRevenue: 510000,
      industry: "GOVERNMENT",
      companySize: "ENTERPRISE",
      businessType: "B2G",
      country: "United States",
      website: "https://civicgrid.gov",
      salesOwnerId: "1",
      openDeals: 155000,
      daysAgo: 28,
    },
  ];

  const companies: MockCompany[] = companySeed.map((c) => ({
    id: c.id,
    name: c.name,
    avatarUrl: null,
    totalRevenue: c.totalRevenue,
    industry: c.industry,
    companySize: c.companySize,
    businessType: c.businessType,
    country: c.country,
    website: c.website,
    salesOwnerId: c.salesOwnerId,
    salesOwner: userSummary(c.salesOwnerId),
    dealsAggregate: [{ sum: { value: c.openDeals } }],
    createdAt: now.subtract(c.daysAgo, "day").toISOString(),
    updatedAt: now.subtract(Math.max(0, c.daysAgo - 1), "day").toISOString(),
  }));

  const contactStatuses = [
    "QUALIFIED",
    "NEGOTIATION",
    "WON",
    "CONTACTED",
    "INTERESTED",
    "NEW",
    "LOST",
    "UNQUALIFIED",
    "CHURNED",
  ];

  const contactNames = [
    ["Sophia Patel", "CFO"],
    ["Ethan Carter", "VP of Engineering"],
    ["Olivia Chen", "Head of Finance"],
    ["Noah Williams", "Procurement Director"],
    ["Emma Rodriguez", "COO"],
    ["Liam O'Connor", "RevOps Lead"],
    ["Ava Kim", "Director of Product"],
    ["James Thornton", "Managing Partner"],
    ["Isabella Rossi", "Head of Operations"],
    ["Benjamin Foster", "VP of Sales"],
    ["Mia Johansson", "Treasury Manager"],
    ["Henry Park", "IT Director"],
    ["Charlotte Davis", "Controller"],
    ["Alexander Novak", "CTO"],
    ["Amelia Gupta", "Finance Manager"],
    ["Sebastian Weber", "Commercial Lead"],
    ["Harper Nguyen", "Strategy Director"],
    ["Jack Sullivan", "Account Director"],
    ["Evelyn Morales", "VP of Partnerships"],
    ["Owen Bennett", "Data Engineering Lead"],
    ["Grace Tanaka", "Operations Lead"],
    ["Leo Martinez", "Growth Director"],
    ["Chloe Dupont", "Legal Counsel"],
    ["Ryan Kulkarni", "Platform Architect"],
  ];

  const contacts: MockContact[] = contactNames.map(([name, jobTitle], i) => {
    const company = companies[i % companies.length];
    const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
    const domain = company.website.replace("https://", "");
    return {
      id: String(i + 1),
      name,
      email: `${slug}@${domain}`,
      phone: `+1 (415) 555-${String(1100 + i * 7).slice(0, 4)}`,
      jobTitle,
      status: contactStatuses[i % contactStatuses.length],
      avatarUrl: null,
      companyId: company.id,
      company: { id: company.id, name: company.name },
      createdAt: now.subtract(i + 1, "day").toISOString(),
    };
  });

  // 6 months of realistic financial Won vs Lost trend ending current month
  const wonMonthlyValues = [118000, 146000, 134000, 189000, 214000, 248000];
  const lostMonthlyValues = [42000, 38000, 56000, 31000, 48000, 29000];

  const buildMonthlyAggregates = (values: number[]) =>
    values.map((value, idx) => {
      const monthDate = now.subtract(values.length - 1 - idx, "month");
      return {
        groupBy: {
          closeDateMonth: monthDate.month() + 1,
          closeDateYear: monthDate.year(),
        },
        sum: { value },
      };
    });

  const dealStages: MockDealStage[] = [
    {
      id: "1",
      title: "WON",
      dealsAggregate: buildMonthlyAggregates(wonMonthlyValues),
      createdAt: now.subtract(6, "month").toISOString(),
    },
    {
      id: "2",
      title: "LOST",
      dealsAggregate: buildMonthlyAggregates(lostMonthlyValues),
      createdAt: now.subtract(6, "month").toISOString(),
    },
    {
      id: "3",
      title: "NEGOTIATION",
      dealsAggregate: [],
      createdAt: now.subtract(6, "month").toISOString(),
    },
    {
      id: "4",
      title: "LEAD",
      dealsAggregate: [],
      createdAt: now.subtract(6, "month").toISOString(),
    },
  ];

  const deals: MockDeal[] = [
    {
      id: "101",
      title: "Enterprise Treasury Suite",
      value: 84000,
      stageId: "1",
      stage: { id: "1", title: "WON" },
      companyId: "1",
      company: { id: "1", name: companies[0].name, avatarUrl: null },
      createdAt: now.subtract(2, "hour").toISOString(),
    },
    {
      id: "102",
      title: "Multi-Region Billing Expansion",
      value: 62000,
      stageId: "3",
      stage: { id: "3", title: "NEGOTIATION" },
      companyId: "3",
      company: { id: "3", name: companies[2].name, avatarUrl: null },
      createdAt: now.subtract(5, "hour").toISOString(),
    },
    {
      id: "103",
      title: "Annual Platform Renewal",
      value: 48500,
      stageId: "1",
      stage: { id: "1", title: "WON" },
      companyId: "2",
      company: { id: "2", name: companies[1].name, avatarUrl: null },
      createdAt: now.subtract(1, "day").toISOString(),
    },
    {
      id: "104",
      title: "Compliance Reporting Add-on",
      value: 29000,
      stageId: "4",
      stage: { id: "4", title: "LEAD" },
      companyId: "5",
      company: { id: "5", name: companies[4].name, avatarUrl: null },
      createdAt: now.subtract(2, "day").toISOString(),
    },
    {
      id: "105",
      title: "Global ERP Data Connector",
      value: 54000,
      stageId: "2",
      stage: { id: "2", title: "LOST" },
      companyId: "4",
      company: { id: "4", name: companies[3].name, avatarUrl: null },
      createdAt: now.subtract(3, "day").toISOString(),
    },
    {
      id: "106",
      title: "Fleet Analytics Rollout",
      value: 92000,
      stageId: "3",
      stage: { id: "3", title: "NEGOTIATION" },
      companyId: "13",
      company: { id: "13", name: companies[12].name, avatarUrl: null },
      createdAt: now.subtract(4, "day").toISOString(),
    },
    {
      id: "107",
      title: "Automated Reconciliation Pilot",
      value: 73200,
      stageId: "4",
      stage: { id: "4", title: "LEAD" },
      companyId: "6",
      company: { id: "6", name: companies[5].name, avatarUrl: null },
      createdAt: now.subtract(5, "day").toISOString(),
    },
    {
      id: "108",
      title: "POS Settlement Migration",
      value: 129000,
      stageId: "1",
      stage: { id: "1", title: "WON" },
      companyId: "7",
      company: { id: "7", name: companies[6].name, avatarUrl: null },
      createdAt: now.subtract(6, "day").toISOString(),
    },
  ];

  const audits: MockAudit[] = [
    {
      id: "1",
      action: "UPDATE",
      targetEntity: "Deal",
      targetId: 101,
      changes: [{ field: "stage", from: "NEGOTIATION", to: "WON" }],
      user: userSummary("1"),
      createdAt: now.subtract(42, "minute").toISOString(),
    },
    {
      id: "2",
      action: "UPDATE",
      targetEntity: "Deal",
      targetId: 102,
      changes: [{ field: "stage", from: "LEAD", to: "NEGOTIATION" }],
      user: userSummary("3"),
      createdAt: now.subtract(3, "hour").toISOString(),
    },
    {
      id: "3",
      action: "CREATE",
      targetEntity: "Deal",
      targetId: 104,
      changes: [],
      user: userSummary("2"),
      createdAt: now.subtract(9, "hour").toISOString(),
    },
    {
      id: "4",
      action: "UPDATE",
      targetEntity: "Deal",
      targetId: 103,
      changes: [{ field: "stage", from: "NEGOTIATION", to: "WON" }],
      user: userSummary("4"),
      createdAt: now.subtract(1, "day").toISOString(),
    },
    {
      id: "5",
      action: "CREATE",
      targetEntity: "Deal",
      targetId: 106,
      changes: [],
      user: userSummary("5"),
      createdAt: now.subtract(2, "day").toISOString(),
    },
  ];

  const events: MockEvent[] = [
    {
      id: "1",
      title: "Q4 Pipeline Review — Northstar",
      color: "#1D4ED8",
      startDate: now.add(1, "day").hour(10).minute(0).second(0).toISOString(),
      endDate: now.add(1, "day").hour(11).minute(0).second(0).toISOString(),
    },
    {
      id: "2",
      title: "Contract Redlines — Helios Payments",
      color: "#059669",
      startDate: now.add(2, "day").hour(14).minute(30).second(0).toISOString(),
      endDate: now.add(2, "day").hour(15).minute(30).second(0).toISOString(),
    },
    {
      id: "3",
      title: "Security Audit Walkthrough",
      color: "#D97706",
      startDate: now.add(4, "day").hour(9).minute(0).second(0).toISOString(),
      endDate: now.add(4, "day").hour(10).minute(0).second(0).toISOString(),
    },
    {
      id: "4",
      title: "Executive Sponsor Sync — CivicGrid",
      color: "#7C3AED",
      startDate: now.add(6, "day").hour(16).minute(0).second(0).toISOString(),
      endDate: now.add(6, "day").hour(16).minute(45).second(0).toISOString(),
    },
    {
      id: "5",
      title: "Renewal Check-in — Meridian Cloud",
      color: "#059669",
      startDate: now.add(9, "day").hour(11).minute(0).second(0).toISOString(),
      endDate: now.add(9, "day").hour(11).minute(45).second(0).toISOString(),
    },
  ];

  const taskStages: MockTaskStage[] = [
    { id: "1", title: "TODO", createdAt: now.subtract(30, "day").toISOString() },
    {
      id: "2",
      title: "IN PROGRESS",
      createdAt: now.subtract(29, "day").toISOString(),
    },
    {
      id: "3",
      title: "IN REVIEW",
      createdAt: now.subtract(28, "day").toISOString(),
    },
    { id: "4", title: "DONE", createdAt: now.subtract(27, "day").toISOString() },
  ];

  const tasks: MockTask[] = [
    {
      id: "1",
      title: "Prepare board deck revenue bridge",
      description: "Summarize net dollar retention, ARR growth, and pipeline coverage.",
      dueDate: now.add(2, "day").toISOString(),
      completed: false,
      stageId: null,
      stage: null,
      users: [userSummary("1"), userSummary("2")],
      checklist: [{ title: "Export Q4 cohort data", checked: true }],
      createdAt: now.subtract(3, "day").toISOString(),
      updatedAt: now.subtract(1, "hour").toISOString(),
    },
    {
      id: "2",
      title: "Draft pricing tier proposal for Helios",
      description: "Model volume-based discounts for 5M+ monthly transactions.",
      dueDate: now.subtract(1, "day").toISOString(),
      completed: false,
      stageId: "1",
      stage: { id: "1", title: "TODO" },
      users: [userSummary("3")],
      checklist: [],
      createdAt: now.subtract(5, "day").toISOString(),
      updatedAt: now.subtract(4, "hour").toISOString(),
    },
    {
      id: "3",
      title: "Finalize SOC 2 questionnaire responses",
      description: "Coordinate security controls annex with legal and infra.",
      dueDate: now.add(5, "day").toISOString(),
      completed: false,
      stageId: "1",
      stage: { id: "1", title: "TODO" },
      users: [userSummary("4"), userSummary("5")],
      checklist: [],
      createdAt: now.subtract(4, "day").toISOString(),
      updatedAt: now.subtract(6, "hour").toISOString(),
    },
    {
      id: "4",
      title: "Audit stale enterprise opportunities",
      description: "Flag deals with no activity over 21 days for follow-up.",
      dueDate: now.add(1, "day").toISOString(),
      completed: false,
      stageId: "1",
      stage: { id: "1", title: "TODO" },
      users: [userSummary("1")],
      checklist: [],
      createdAt: now.subtract(2, "day").toISOString(),
      updatedAt: now.subtract(2, "hour").toISOString(),
    },
    {
      id: "5",
      title: "Build automated renewal reminder flow",
      description: "Trigger Slack and email alerts 60 days prior to contract end.",
      dueDate: now.add(3, "day").toISOString(),
      completed: false,
      stageId: "2",
      stage: { id: "2", title: "IN PROGRESS" },
      users: [userSummary("2"), userSummary("4"), userSummary("5"), userSummary("1")],
      checklist: [],
      createdAt: now.subtract(6, "day").toISOString(),
      updatedAt: now.subtract(3, "hour").toISOString(),
    },
    {
      id: "6",
      title: "Validate multi-currency FX rounding",
      description: "Verify GBP and EUR ledger rollups match treasury statements.",
      dueDate: now.add(2, "day").toISOString(),
      completed: false,
      stageId: "2",
      stage: { id: "2", title: "IN PROGRESS" },
      users: [userSummary("4")],
      checklist: [],
      createdAt: now.subtract(4, "day").toISOString(),
      updatedAt: now.subtract(5, "hour").toISOString(),
    },
    {
      id: "7",
      title: "Review Northstar MSA redlines",
      description: "Confirm liability cap and SLA uptime credits with counsel.",
      dueDate: now.add(1, "day").toISOString(),
      completed: false,
      stageId: "3",
      stage: { id: "3", title: "IN REVIEW" },
      users: [userSummary("1"), userSummary("3")],
      checklist: [],
      createdAt: now.subtract(7, "day").toISOString(),
      updatedAt: now.subtract(1, "hour").toISOString(),
    },
    {
      id: "8",
      title: "QA webhook retry dashboard metrics",
      description: "Check p95 delivery latency and failure reason breakdown.",
      dueDate: now.add(6, "day").toISOString(),
      completed: false,
      stageId: "3",
      stage: { id: "3", title: "IN REVIEW" },
      users: [userSummary("5")],
      checklist: [],
      createdAt: now.subtract(5, "day").toISOString(),
      updatedAt: now.subtract(8, "hour").toISOString(),
    },
    {
      id: "9",
      title: "Onboard Meridian Cloud finance team",
      description: "Complete SSO setup and schedule billing admin training.",
      dueDate: now.subtract(2, "day").toISOString(),
      completed: true,
      stageId: "4",
      stage: { id: "4", title: "DONE" },
      users: [userSummary("2"), userSummary("5")],
      checklist: [],
      createdAt: now.subtract(12, "day").toISOString(),
      updatedAt: now.subtract(1, "day").toISOString(),
    },
    {
      id: "10",
      title: "Publish monthly investor KPI snapshot",
      description: "Share gross margin, burn multiple, and ARR bridge.",
      dueDate: now.subtract(4, "day").toISOString(),
      completed: true,
      stageId: "4",
      stage: { id: "4", title: "DONE" },
      users: [userSummary("1")],
      checklist: [],
      createdAt: now.subtract(15, "day").toISOString(),
      updatedAt: now.subtract(2, "day").toISOString(),
    },
  ];

  return {
    users,
    companies,
    contacts,
    dealStages,
    deals,
    audits,
    events,
    taskStages,
    tasks,
  };
};
