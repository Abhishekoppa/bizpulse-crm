import bcrypt from "bcryptjs";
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
import { INDIAN_COMPANIES_POOL } from "../utils/indianData.js";

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || "BizPulse@123";

const DEMO_USERS = [
  {
    name: "Aarav Sharma",
    email: "aarav.sharma@bizpulse.in",
    role: "Admin",
    jobTitle: "Founder & Managing Director",
    department: "Executive",
    phone: "+91 98201 44512",
    city: "Mumbai",
    state: "Maharashtra",
    region: "West",
  },
  {
    name: "Priya Nair",
    email: "priya.nair@bizpulse.in",
    role: "Manager",
    jobTitle: "VP of Regional Sales",
    department: "Sales",
    phone: "+91 98450 31209",
    city: "Bengaluru",
    state: "Karnataka",
    region: "South",
  },
  {
    name: "Rohan Kulkarni",
    email: "rohan.kulkarni@bizpulse.in",
    role: "Employee",
    jobTitle: "Senior Account Executive",
    department: "Enterprise Sales",
    phone: "+91 97654 22810",
    city: "Pune",
    state: "Maharashtra",
    region: "West",
  },
  {
    name: "Sneha Reddy",
    email: "sneha.reddy@bizpulse.in",
    role: "Employee",
    jobTitle: "Customer Success Lead",
    department: "Customer Success",
    phone: "+91 99890 67321",
    city: "Hyderabad",
    state: "Telangana",
    region: "South",
  },
  {
    name: "Vikram Deshmukh",
    email: "vikram.deshmukh@bizpulse.in",
    role: "Employee",
    jobTitle: "Regional Sales Executive",
    department: "North Zone Sales",
    phone: "+91 98112 54980",
    city: "New Delhi",
    state: "Delhi",
    region: "North",
  },
  {
    name: "Ananya Iyer",
    email: "ananya.iyer@bizpulse.in",
    role: "Employee",
    jobTitle: "Inside Sales Specialist",
    department: "Sales",
    phone: "+91 98401 77634",
    city: "Chennai",
    state: "Tamil Nadu",
    region: "South",
  },
];

function monthsAgo(n, day = 15) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - n, day, 12, 0, 0, 0);
  return d;
}

function daysFromNow(n) {
  return new Date(Date.now() + n * 86400000);
}

export async function ensureDemoUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = [];

  for (const data of DEMO_USERS) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      user = await User.create({
        ...data,
        passwordHash,
        isOnline: false,
        lastSeen: new Date(),
        isDemoData: true,
      });
    }
    users.push(user);
  }
  return users;
}

/**
 * Idempotently seeds realistic Indian CRM demo data.
 * Every seeded record (except core users kept intact on reset) has isDemoData: true.
 */
export async function seedDemoData() {
  const users = await ensureDemoUsers();
  const [admin, manager, rohan, sneha, vikram, ananya] = users;
  const salesTeam = [manager, rohan, sneha, vikram, ananya];

  const existingCompanies = await Company.countDocuments();
  if (existingCompanies > 0) {
    return { skipped: true, reason: "Demo data already present", users: users.length };
  }

  // 1. Companies
  const companyPayloads = INDIAN_COMPANIES_POOL.slice(0, 10).map((c, idx) => ({
    name: c.name,
    gstin: c.gstin,
    industry: c.industry,
    companySize: c.companySize,
    businessType: c.businessType,
    city: c.city,
    state: c.state,
    country: "India",
    website: c.website,
    phone: `+91 98${100 + idx * 7} ${21000 + idx * 431}`,
    totalRevenue: [1850000, 1240000, 2950000, 980000, 2210000, 1620000, 840000, 1490000, 720000, 2630000][idx],
    salesOwner: salesTeam[idx % salesTeam.length]._id,
    isDemoData: true,
  }));
  const companies = await Company.insertMany(companyPayloads);

  // 2. Customers
  const customerSeed = [
    { name: "Rajesh Mehta", email: "rajesh.mehta@infosynctech.in", phone: "+91 98451 11223", companyIdx: 0, jobTitle: "IT Director", status: "Active" },
    { name: "Kavya Subramanian", email: "kavya.s@deccancloud.in", phone: "+91 98660 22334", companyIdx: 1, jobTitle: "VP Engineering", status: "Active" },
    { name: "Siddharth Malhotra", email: "s.malhotra@sahyadrifinserve.in", phone: "+91 98204 33445", companyIdx: 2, jobTitle: "Chief Operating Officer", status: "Active" },
    { name: "Meera Krishnan", email: "meera.k@kaverilogistics.in", phone: "+91 98409 44556", companyIdx: 3, jobTitle: "Head of Procurement", status: "Active" },
    { name: "Arjun Kapoor", email: "arjun.kapoor@indraprasthafoods.in", phone: "+91 98110 55667", companyIdx: 4, jobTitle: "Managing Director", status: "Active" },
    { name: "Divya Patel", email: "divya.patel@narmadaenergy.in", phone: "+91 98250 66778", companyIdx: 5, jobTitle: "Finance Controller", status: "Active" },
    { name: "Nikhil Joshi", email: "nikhil.joshi@vindhyapharma.in", phone: "+91 98260 77889", companyIdx: 6, jobTitle: "Operations Manager", status: "Onboarding" },
    { name: "Pooja Deshpande", email: "pooja.d@konkanmobility.in", phone: "+91 98220 88990", companyIdx: 7, jobTitle: "Product Head", status: "Active" },
    { name: "Souvik Chatterjee", email: "souvik@hooghlyanalytics.in", phone: "+91 98300 99001", companyIdx: 8, jobTitle: "Head of Data", status: "Prospect" },
    { name: "Neha Bhatia", email: "neha.bhatia@aravallibuildtech.in", phone: "+91 98180 10203", companyIdx: 9, jobTitle: "VP of Sales", status: "Active" },
    { name: "Harsh Vardhan", email: "harsh.v@malabarspices.in", phone: "+91 98470 20304", companyIdx: 1, jobTitle: "Export Manager", status: "Onboarding" },
    { name: "Shruti Jain", email: "shruti.jain@rajputanatextiles.in", phone: "+91 98290 30405", companyIdx: 4, jobTitle: "Business Development Lead", status: "Prospect" },
  ];
  const customers = await Customer.insertMany(
    customerSeed.map((c) => {
      const comp = companies[c.companyIdx];
      return {
        name: c.name,
        email: c.email,
        phone: c.phone,
        company: comp._id,
        companyName: comp.name,
        gstin: comp.gstin,
        city: comp.city,
        state: comp.state,
        country: "India",
        status: c.status,
        jobTitle: c.jobTitle,
        isDemoData: true,
      };
    })
  );

  // 3. Leads
  const leadSeed = [
    { title: "Enterprise CRM Rollout - West", contactName: "Pranav Gokhale", companyName: "Sahyadri FinServe India Ltd", email: "pranav@sahyadrifinserve.in", phone: "+91 98205 12345", value: 1850000, stage: "Proposal", source: "LinkedIn India", city: "Mumbai", state: "Maharashtra", region: "West", assignedTo: rohan._id },
    { title: "GST Billing Automation Suite", contactName: "Tanvi Shah", companyName: "Narmada Renewable Energy Ltd", email: "tanvi@narmadaenergy.in", phone: "+91 98251 23456", value: 780000, stage: "Qualified", source: "Referral", city: "Ahmedabad", state: "Gujarat", region: "West", assignedTo: rohan._id },
    { title: "Cloud Analytics Expansion", contactName: "Karthik Rao", companyName: "Deccan Cloud Systems LLP", email: "karthik@deccancloud.in", phone: "+91 98490 34567", value: 1240000, stage: "Contacted", source: "Website Inquiry", city: "Hyderabad", state: "Telangana", region: "South", assignedTo: sneha._id },
    { title: "Fleet Visibility Portal", contactName: "Ritu Verma", companyName: "Kaveri Logistics Pvt Ltd", email: "ritu@kaverilogistics.in", phone: "+91 98402 45678", value: 950000, stage: "New", source: "Trade Expo", city: "Chennai", state: "Tamil Nadu", region: "South", assignedTo: ananya._id },
    { title: "Distributor Order Management", contactName: "Varun Gupta", companyName: "Indraprastha Foods Pvt Ltd", email: "varun@indraprasthafoods.in", phone: "+91 98115 56789", value: 1520000, stage: "Proposal", source: "Partner Channel", city: "New Delhi", state: "Delhi", region: "North", assignedTo: vikram._id },
    { title: "AI Forecasting Add-on", contactName: "Ishita Banerjee", companyName: "Hooghly Analytics Pvt Ltd", email: "ishita@hooghlyanalytics.in", phone: "+91 98301 67890", value: 640000, stage: "Qualified", source: "LinkedIn India", city: "Kolkata", state: "West Bengal", region: "East", assignedTo: manager._id },
    { title: "Compliance & Audit Tracker", contactName: "Aditya Tiwari", companyName: "Vindhya Pharma Labs Pvt Ltd", email: "aditya@vindhyapharma.in", phone: "+91 98261 78901", value: 520000, stage: "New", source: "IndiaMART", city: "Indore", state: "Madhya Pradesh", region: "Central", assignedTo: vikram._id },
    { title: "EV Dealer CRM Network", contactName: "Sandeep Kulkarni", companyName: "Konkan Mobility Solutions", email: "sandeep@konkanmobility.in", phone: "+91 98221 89012", value: 1380000, stage: "Contacted", source: "Cold Outreach", city: "Pune", state: "Maharashtra", region: "West", assignedTo: rohan._id },
    { title: "Pan-India Support Desk", contactName: "Deepak Menon", companyName: "Malabar Spice Exports LLP", email: "deepak@malabarspices.in", phone: "+91 98471 90123", value: 490000, stage: "Won", source: "Referral", city: "Kochi", state: "Kerala", region: "South", assignedTo: sneha._id },
    { title: "Legacy ERP Migration", contactName: "Gaurav Arora", companyName: "Aravalli BuildTech Pvt Ltd", email: "gaurav@aravallibuildtech.in", phone: "+91 98181 01234", value: 890000, stage: "Lost", source: "Website Inquiry", city: "Gurugram", state: "Haryana", region: "North", assignedTo: vikram._id },
  ];
  await Lead.insertMany(leadSeed.map((l) => ({ ...l, isDemoData: true })));

  // 4. Sales across last 12 months (real MongoDB aggregation curve)
  const monthlyAmounts = [
    { m: 11, amount: 850000, companyIdx: 0, region: "South", owner: manager._id, title: "Annual CRM License - InfoSync" },
    { m: 10, amount: 1120000, companyIdx: 2, region: "West", owner: rohan._id, title: "FinServe Compliance Platform" },
    { m: 9, amount: 960000, companyIdx: 4, region: "North", owner: vikram._id, title: "Retail Analytics Subscription" },
    { m: 8, amount: 1340000, companyIdx: 1, region: "South", owner: sneha._id, title: "Cloud Ops Enterprise Plan" },
    { m: 7, amount: 1050000, companyIdx: 5, region: "West", owner: rohan._id, title: "Solar Telemetry Integration" },
    { m: 6, amount: 1680000, companyIdx: 9, region: "North", owner: vikram._id, title: "BuildTech CRM Phase 1" },
    { m: 5, amount: 1420000, companyIdx: 3, region: "South", owner: ananya._id, title: "Kaveri Route Optimizer" },
    { m: 4, amount: 1890000, companyIdx: 2, region: "West", owner: manager._id, title: "Sahyadri Multi-Branch Suite" },
    { m: 3, amount: 1560000, companyIdx: 6, region: "Central", owner: vikram._id, title: "Vindhya Field Sales App" },
    { m: 2, amount: 2140000, companyIdx: 0, region: "South", owner: sneha._id, title: "InfoSync Renewal & Add-on" },
    { m: 1, amount: 1980000, companyIdx: 7, region: "West", owner: rohan._id, title: "Konkan EV Dealer Platform" },
    { m: 1, amount: 720000, companyIdx: 8, region: "East", owner: ananya._id, title: "Hooghly BI Connector" },
    { m: 0, amount: 1650000, companyIdx: 4, region: "North", owner: manager._id, title: "Indraprastha Q4 Expansion" },
    { m: 0, amount: 890000, companyIdx: 1, region: "South", owner: sneha._id, title: "Deccan Automation Pack" },
  ];
  const openSales = [
    { title: "Aravalli Tower CRM Deployment", amount: 1750000, companyIdx: 9, region: "North", owner: vikram._id, status: "Open", closeDate: daysFromNow(18) },
    { title: "Narmada Grid Billing Rollout", amount: 1280000, companyIdx: 5, region: "West", owner: rohan._id, status: "Open", closeDate: daysFromNow(25) },
    { title: "Kaveri Cold-Chain Analytics", amount: 940000, companyIdx: 3, region: "South", owner: ananya._id, status: "Open", closeDate: daysFromNow(12) },
    { title: "Hooghly Enterprise AI Tier", amount: 680000, companyIdx: 8, region: "East", owner: manager._id, status: "Lost", closeDate: monthsAgo(2, 20) },
  ];
  await Sale.insertMany([
    ...monthlyAmounts.map((s, i) => ({
      title: s.title,
      amount: s.amount,
      company: companies[s.companyIdx]._id,
      companyName: companies[s.companyIdx].name,
      customer: customers[s.companyIdx]._id,
      status: "Won",
      closeDate: monthsAgo(s.m, 8 + (i % 15)),
      region: s.region,
      owner: s.owner,
      isDemoData: true,
    })),
    ...openSales.map((s) => ({
      title: s.title,
      amount: s.amount,
      company: companies[s.companyIdx]._id,
      companyName: companies[s.companyIdx].name,
      customer: customers[s.companyIdx]._id,
      status: s.status,
      closeDate: s.closeDate,
      region: s.region,
      owner: s.owner,
      isDemoData: true,
    })),
  ]);

  // 5. Tasks across all 4 Kanban columns
  const taskSeed = [
    { title: "Send revised INR quote to Sahyadri FinServe", description: "Include 18% GST breakup and annual support SLA.", status: "Pending", priority: "Urgent", dueDate: daysFromNow(-1), assignee: rohan._id, createdBy: manager._id },
    { title: "Verify GSTIN certificate for Vindhya Pharma", description: "Confirm state code 23 and billing address before invoicing.", status: "Pending", priority: "High", dueDate: daysFromNow(2), assignee: vikram._id, createdBy: admin._id },
    { title: "Prepare West zone monthly sales deck", description: "Summarize Mumbai, Pune, and Ahmedabad pipeline KPIs.", status: "Pending", priority: "Medium", dueDate: daysFromNow(5), assignee: rohan._id, createdBy: manager._id },
    { title: "Conduct technical demo for Deccan Cloud", description: "Walk through Socket.IO real-time dashboards and RBAC.", status: "In Progress", priority: "High", dueDate: daysFromNow(1), assignee: sneha._id, createdBy: manager._id },
    { title: "Onboard Kaveri Logistics Chennai team", description: "Create user logins and assign South zone territories.", status: "In Progress", priority: "Medium", dueDate: daysFromNow(4), assignee: ananya._id, createdBy: manager._id },
    { title: "Audit overdue follow-ups from IndiaMART", description: "Call back 8 uncontacted inquiries from the past week.", status: "In Progress", priority: "Low", dueDate: daysFromNow(6), assignee: vikram._id, createdBy: admin._id },
    { title: "Review Indraprastha Foods renewal contract", description: "Legal review for multi-year discount clause and NDA.", status: "Review", priority: "High", dueDate: daysFromNow(3), assignee: manager._id, createdBy: admin._id },
    { title: "QA check on customer CSV import mapping", description: "Validate +91 phone formatting and DD/MM/YYYY dates.", status: "Review", priority: "Medium", dueDate: daysFromNow(4), assignee: sneha._id, createdBy: manager._id },
    { title: "Close Q4 renewal with InfoSync Technologies", description: "Signed order form uploaded; invoice raised in INR.", status: "Completed", priority: "High", dueDate: daysFromNow(-5), assignee: sneha._id, createdBy: manager._id },
    { title: "Update Mumbai regional pricing sheet", description: "Refreshed enterprise tier pricing for FY 2026-27.", status: "Completed", priority: "Low", dueDate: daysFromNow(-8), assignee: rohan._id, createdBy: admin._id },
  ];
  await Task.insertMany(taskSeed.map((t) => ({ ...t, isDemoData: true })));

  // 6. Upcoming Events
  const eventSeed = [
    { title: "Q4 Pan-India Revenue Review", description: "All regional leads present INR pipeline forecasts.", color: "#1D4ED8", startDate: daysFromNow(1), endDate: daysFromNow(1), createdBy: admin._id },
    { title: "Sahyadri FinServe Proposal Walkthrough", description: "Executive presentation with CFO & IT team in Mumbai.", color: "#059669", startDate: daysFromNow(3), endDate: daysFromNow(3), createdBy: manager._id },
    { title: "Bengaluru SaaS Leaders Roundtable", description: "Networking & product showcase event.", color: "#D97706", startDate: daysFromNow(6), endDate: daysFromNow(6), createdBy: sneha._id },
    { title: "FY26-27 GST & Compliance Workshop", description: "Internal training session for sales operations.", color: "#7C3AED", startDate: daysFromNow(10), endDate: daysFromNow(10), createdBy: admin._id },
    { title: "North Zone Partner Summit (Gurugram)", description: "Annual channel partner briefing and awards.", color: "#DC2626", startDate: daysFromNow(14), endDate: daysFromNow(15), createdBy: vikram._id },
  ];
  await Event.insertMany(eventSeed.map((e) => ({ ...e, isDemoData: true })));

  // 7. Activity Feed
  const activitySeed = [
    { actor: manager._id, actorName: manager.name, action: "sale:won", entityType: "Sale", description: "Closed deal \"Indraprastha Q4 Expansion\" worth ₹16,50,000", createdAt: new Date(Date.now() - 25 * 60000) },
    { actor: sneha._id, actorName: sneha.name, action: "sale:won", entityType: "Sale", description: "Closed deal \"Deccan Automation Pack\" worth ₹8,90,000", createdAt: new Date(Date.now() - 95 * 60000) },
    { actor: rohan._id, actorName: rohan.name, action: "lead:created", entityType: "Lead", description: "Created lead \"Enterprise CRM Rollout - West\" (₹18,50,000)", createdAt: new Date(Date.now() - 180 * 60000) },
    { actor: admin._id, actorName: admin.name, action: "task:assigned", entityType: "Task", description: "Assigned \"Verify GSTIN certificate for Vindhya Pharma\" to Vikram Deshmukh", createdAt: new Date(Date.now() - 240 * 60000) },
    { actor: ananya._id, actorName: ananya.name, action: "customer:created", entityType: "Customer", description: "Registered customer \"Meera Krishnan\" from Kaveri Logistics Pvt Ltd", createdAt: new Date(Date.now() - 360 * 60000) },
    { actor: vikram._id, actorName: vikram.name, action: "task:moved", entityType: "Task", description: "Moved \"Audit overdue follow-ups from IndiaMART\" to In Progress", createdAt: new Date(Date.now() - 480 * 60000) },
    { actor: rohan._id, actorName: rohan.name, action: "customer:updated", entityType: "Customer", description: "Updated GSTIN & contact details for \"Pooja Deshpande\"", createdAt: new Date(Date.now() - 720 * 60000) },
    { actor: manager._id, actorName: manager.name, action: "company:created", entityType: "Company", description: "Added company \"Hooghly Analytics Pvt Ltd\" (Kolkata, West Bengal)", createdAt: new Date(Date.now() - 1440 * 60000) },
  ];
  await Activity.insertMany(activitySeed.map((a) => ({ ...a, isDemoData: true })));

  // 8. Notifications
  const notificationSeed = [
    { recipient: null, title: "Deal Closed in North Zone", message: "Priya Nair closed Indraprastha Q4 Expansion worth ₹16,50,000.", type: "sale", entityType: "Sale", isRead: false },
    { recipient: null, title: "New High-Value Lead", message: "Rohan Kulkarni added Enterprise CRM Rollout - West (₹18,50,000).", type: "lead", entityType: "Lead", isRead: false },
    { recipient: null, title: "Urgent Task Overdue", message: "Send revised INR quote to Sahyadri FinServe needs attention.", type: "warning", entityType: "Task", isRead: false },
    { recipient: null, title: "Welcome to BizPulse CRM", message: "Real-time Socket.IO sync is active. Changes propagate instantaneously across connected sessions.", type: "system", entityType: "System", isRead: true },
  ];
  await Notification.insertMany(notificationSeed.map((n) => ({ ...n, isDemoData: true })));

  return {
    skipped: false,
    users: users.length,
    companies: companies.length,
    customers: customers.length,
    leads: leadSeed.length,
    sales: monthlyAmounts.length + openSales.length,
    tasks: taskSeed.length,
    events: eventSeed.length,
    activities: activitySeed.length,
    notifications: notificationSeed.length,
  };
}
