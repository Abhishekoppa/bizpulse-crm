import {
  Activity,
  Company,
  Customer,
  Event,
  Lead,
  Notification,
  Sale,
  Task,
  User,
} from "../models/index.js";
import { AppError } from "../middleware/errorHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { formatINR } from "../utils/formatters.js";
import {
  buildDomainFromCompany,
  generateSyntheticGSTIN,
  INDIAN_COMPANIES_POOL,
  INDIAN_LOCATIONS,
  JOB_TITLES,
  LEAD_SOURCES,
  LEAD_TITLES,
  makePersonName,
  makeWorkEmail,
  pickRandom,
  randomIndianPhone,
  randomInt,
  TASK_TEMPLATES,
} from "../utils/indianData.js";
import { serializeDoc } from "../utils/serialize.js";
import { logActivity } from "../services/activityService.js";
import { createNotification } from "../services/notificationService.js";
import { broadcastDashboardUpdate } from "../services/analyticsService.js";
import { emitEvent } from "../socket/index.js";

async function pickTeamMember(fallbackUser) {
  const users = await User.find().select("_id name email role region");
  if (!users.length) return fallbackUser;
  return pickRandom(users);
}

export const simulateLead = asyncHandler(async (req, res) => {
  const loc = pickRandom(INDIAN_LOCATIONS);
  const compPool = pickRandom(INDIAN_COMPANIES_POOL);
  const contactName = makePersonName();
  const domain = buildDomainFromCompany(compPool.name);
  const assignee = await pickTeamMember(req.user);
  const value = randomInt(25, 240) * 10000; // ₹2,50,000 to ₹24,00,000

  const created = await Lead.create({
    title: `${pickRandom(LEAD_TITLES)} — ${loc.city}`,
    contactName,
    companyName: compPool.name,
    email: makeWorkEmail(contactName, domain),
    phone: randomIndianPhone(),
    value,
    stage: pickRandom(["New", "Contacted", "Qualified", "Proposal"]),
    source: pickRandom(LEAD_SOURCES),
    city: loc.city,
    state: loc.state,
    region: loc.region,
    assignedTo: assignee._id,
    notes: "Generated via Live Demo Simulator.",
    isDemoData: true,
  });

  const lead = await Lead.findById(created._id).populate(
    "assignedTo",
    "name email role avatarUrl region"
  );
  const payload = serializeDoc(lead);

  emitEvent("lead:created", payload);
  await logActivity({
    actor: req.user,
    action: "lead:created",
    entityType: "Lead",
    entityId: lead._id,
    description: `[Demo] New lead "${lead.title}" from ${lead.companyName} (${formatINR(lead.value)})`,
    isDemoData: true,
  });
  await createNotification({
    recipient: null,
    title: "Simulated Lead Captured",
    message: `${contactName} (${compPool.name}, ${loc.city}) — ${formatINR(value)}.`,
    type: "lead",
    entityType: "Lead",
    entityId: String(lead._id),
    isDemoData: true,
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const simulateCustomer = asyncHandler(async (req, res) => {
  const loc = pickRandom(INDIAN_LOCATIONS);
  const companies = await Company.find().limit(20);
  const linkedCompany = companies.length ? pickRandom(companies) : null;
  const name = makePersonName();
  const companyName = linkedCompany ? linkedCompany.name : pickRandom(INDIAN_COMPANIES_POOL).name;
  const domain = buildDomainFromCompany(companyName);

  const created = await Customer.create({
    name,
    email: makeWorkEmail(name, domain),
    phone: randomIndianPhone(),
    company: linkedCompany ? linkedCompany._id : null,
    companyName,
    gstin: linkedCompany?.gstin || generateSyntheticGSTIN(loc.stateCode),
    city: loc.city,
    state: loc.state,
    country: "India",
    status: "Active",
    jobTitle: pickRandom(JOB_TITLES),
    notes: "Generated via Live Demo Simulator.",
    isDemoData: true,
  });

  const customer = await Customer.findById(created._id).populate(
    "company",
    "name city state industry gstin"
  );
  const payload = serializeDoc(customer);

  emitEvent("customer:created", payload);
  await logActivity({
    actor: req.user,
    action: "customer:created",
    entityType: "Customer",
    entityId: customer._id,
    description: `[Demo] Registered customer "${customer.name}" (${customer.companyName}, ${customer.city})`,
    isDemoData: true,
  });
  await createNotification({
    recipient: null,
    title: "New Customer Registered",
    message: `${customer.name} from ${customer.companyName} (${customer.city}) onboarded.`,
    type: "customer",
    entityType: "Customer",
    entityId: String(customer._id),
    isDemoData: true,
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const simulateDeal = asyncHandler(async (req, res) => {
  const loc = pickRandom(INDIAN_LOCATIONS);
  const companies = await Company.find().limit(20);
  const customers = await Customer.find().limit(20);
  const owner = await pickTeamMember(req.user);
  const company = companies.length ? pickRandom(companies) : null;
  const customer = customers.length ? pickRandom(customers) : null;
  const amount = randomInt(45, 320) * 10000; // ₹4,50,000 to ₹32,00,000
  const companyName = company?.name || pickRandom(INDIAN_COMPANIES_POOL).name;

  const created = await Sale.create({
    title: `${companyName.split(" ")[0]} ${pickRandom(["Annual Renewal", "Enterprise License", "Analytics Rollout", "Cloud Expansion"])}`,
    amount,
    company: company?._id || null,
    companyName,
    customer: customer?._id || null,
    status: "Won",
    closeDate: new Date(),
    region: loc.region,
    owner: owner._id,
    notes: "Closed via Live Demo Simulator.",
    isDemoData: true,
  });

  const sale = await Sale.findById(created._id)
    .populate("company", "name city state")
    .populate("customer", "name email phone")
    .populate("owner", "name email role avatarUrl region");
  const payload = serializeDoc(sale);

  emitEvent("sale:created", payload);
  await logActivity({
    actor: owner,
    action: "sale:won",
    entityType: "Sale",
    entityId: sale._id,
    description: `[Demo] Closed deal "${sale.title}" worth ${formatINR(sale.amount)} (${sale.region} zone)`,
    isDemoData: true,
  });
  await createNotification({
    recipient: null,
    title: "Deal Closed!",
    message: `${owner.name} closed "${sale.title}" worth ${formatINR(sale.amount)}.`,
    type: "success",
    entityType: "Sale",
    entityId: String(sale._id),
    isDemoData: true,
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const simulateTask = asyncHandler(async (req, res) => {
  const template = pickRandom(TASK_TEMPLATES);
  const assignee = await pickTeamMember(req.user);

  const created = await Task.create({
    title: `${template.title} (#${randomInt(100, 999)})`,
    description: template.description,
    status: "Pending",
    priority: template.priority,
    dueDate: new Date(Date.now() + randomInt(1, 10) * 86400000),
    assignee: assignee._id,
    createdBy: req.user._id,
    isDemoData: true,
  });

  const task = await Task.findById(created._id)
    .populate("assignee", "name email role avatarUrl department")
    .populate("createdBy", "name email role");
  const payload = serializeDoc(task);

  emitEvent("task:created", payload);
  await logActivity({
    actor: req.user,
    action: "task:assigned",
    entityType: "Task",
    entityId: task._id,
    description: `[Demo] Created task "${task.title}" assigned to ${assignee.name}`,
    isDemoData: true,
  });
  await createNotification({
    recipient: assignee._id,
    title: "New Task Assigned",
    message: `"${task.title}" (${task.priority} priority) assigned to you.`,
    type: "task",
    entityType: "Task",
    entityId: String(task._id),
    isDemoData: true,
  });
  await broadcastDashboardUpdate();

  res.status(201).json({ data: payload });
});

export const simulateNotification = asyncHandler(async (req, res) => {
  const samples = [
    {
      title: "High-Intent Inbound Inquiry",
      message: "A procurement lead from Bengaluru requested an enterprise INR quotation.",
      type: "lead",
    },
    {
      title: "Monthly Revenue Milestone",
      message: "West & South regions crossed 85% of their Q4 target in INR.",
      type: "success",
    },
    {
      title: "Upcoming Proposal Deadline",
      message: "Reminder: Submit commercial proposal before 5:00 PM IST tomorrow.",
      type: "warning",
    },
    {
      title: "GST Compliance Sync Complete",
      message: "Verified GSTIN records across active B2B customer accounts.",
      type: "info",
    },
  ];
  const sample = pickRandom(samples);

  const notification = await createNotification({
    recipient: null,
    title: req.body?.title || sample.title,
    message: req.body?.message || sample.message,
    type: req.body?.type || sample.type,
    entityType: "System",
    isDemoData: true,
  });

  await logActivity({
    actor: req.user,
    action: "notification:sent",
    entityType: "Notification",
    entityId: notification.id,
    description: `[Demo] Broadcast notification: "${notification.title}"`,
    isDemoData: true,
  });

  res.status(201).json({ data: notification });
});

export const resetDemoData = asyncHandler(async (req, res) => {
  if (req.body?.confirm !== "RESET_DEMO_DATA") {
    throw new AppError(
      400,
      'Confirmation required. Pass { "confirm": "RESET_DEMO_DATA" } to reset demo records.'
    );
  }

  // Strictly delete ONLY records marked { isDemoData: true } across CRM collections.
  // Core User accounts are preserved so active sessions stay logged in.
  const [companies, customers, leads, sales, tasks, events, activities, notifications] =
    await Promise.all([
      Company.deleteMany({ isDemoData: true }),
      Customer.deleteMany({ isDemoData: true }),
      Lead.deleteMany({ isDemoData: true }),
      Sale.deleteMany({ isDemoData: true }),
      Task.deleteMany({ isDemoData: true }),
      Event.deleteMany({ isDemoData: true }),
      Activity.deleteMany({ isDemoData: true }),
      Notification.deleteMany({ isDemoData: true }),
    ]);

  const deletedCounts = {
    companies: companies.deletedCount || 0,
    customers: customers.deletedCount || 0,
    leads: leads.deletedCount || 0,
    sales: sales.deletedCount || 0,
    tasks: tasks.deletedCount || 0,
    events: events.deletedCount || 0,
    activities: activities.deletedCount || 0,
    notifications: notifications.deletedCount || 0,
  };

  const payload = {
    deletedCounts,
    timestamp: new Date().toISOString(),
  };

  emitEvent("demo:reset", payload);
  await broadcastDashboardUpdate();

  res.json({ ok: true, data: payload });
});
