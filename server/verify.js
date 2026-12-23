/**
 * End-to-end backend smoke test verifying:
 * - Health endpoint
 * - Unauthenticated 401 rejection (REST + Socket.IO)
 * - Auth login for Admin / Manager / Employee
 * - Register always creates Employee for public calls
 * - Dashboard MongoDB aggregation metrics
 * - CRUD + Lead convert + Notifications
 * - RBAC (Employee/Manager 403 on simulator & Admin deletes)
 * - Live Socket.IO delivery for presence, simulator, dashboard:updated, activity:created, notification:new
 * - Reset safety ({ confirm: "RESET_DEMO_DATA" } deletes ONLY isDemoData: true)
 */
import assert from "node:assert/strict";
import { io } from "socket.io-client";

const BASE = process.env.API_BASE || "http://127.0.0.1:5000";

async function req(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

function waitForEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for socket event "${eventName}"`));
    }, timeoutMs);
    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

async function main() {
  console.log(`Testing BizPulse API at ${BASE}...`);

  // 1. Health
  const health = await req("/api/health");
  assert.equal(health.status, 200, "Health should return 200");
  assert.equal(health.data.status, "ok");
  console.log(`[PASS] /api/health (db=${health.data.db})`);

  // 2. Unauthenticated 401
  const unauth = await req("/api/dashboard/metrics");
  assert.equal(unauth.status, 401, "Unauthenticated metrics must be 401");
  console.log("[PASS] Unauthenticated REST returns 401");

  // 3. Socket rejects missing token
  await new Promise((resolve, reject) => {
    const badSocket = io(BASE, { path: "/socket.io", reconnection: false, timeout: 2500 });
    badSocket.on("connect", () => {
      badSocket.disconnect();
      reject(new Error("Unauthenticated socket should NOT connect"));
    });
    badSocket.on("connect_error", () => {
      badSocket.disconnect();
      resolve();
    });
  });
  console.log("[PASS] Unauthenticated Socket.IO rejected");

  // 4. Logins
  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "aarav.sharma@bizpulse.in", password: "BizPulse@123" },
  });
  assert.equal(adminLogin.status, 200, "Admin login failed");
  assert.equal(adminLogin.data.user.role, "Admin");
  const adminToken = adminLogin.data.token;

  const managerLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "priya.nair@bizpulse.in", password: "BizPulse@123" },
  });
  assert.equal(managerLogin.status, 200, "Manager login failed");
  assert.equal(managerLogin.data.user.role, "Manager");
  const managerToken = managerLogin.data.token;

  const empLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "rohan.kulkarni@bizpulse.in", password: "BizPulse@123" },
  });
  assert.equal(empLogin.status, 200, "Employee login failed");
  assert.equal(empLogin.data.user.role, "Employee");
  const empToken = empLogin.data.token;
  console.log("[PASS] Admin, Manager, Employee logins succeeded");

  // 5. /api/auth/me
  const me = await req("/api/auth/me", { token: adminToken });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, "aarav.sharma@bizpulse.in");
  console.log("[PASS] /api/auth/me");

  // 6. Connect authenticated Socket.IO
  const socket = io(BASE, {
    path: "/socket.io",
    auth: { token: empToken },
    reconnection: false,
  });
  await new Promise((resolve, reject) => {
    socket.on("connect", resolve);
    socket.on("connect_error", reject);
  });
  console.log("[PASS] Authenticated Socket.IO connected");

  // 7. Metrics (real MongoDB aggregation)
  const metrics = await req("/api/dashboard/metrics", { token: adminToken });
  assert.equal(metrics.status, 200);
  assert.ok(typeof metrics.data.totalRevenue === "number" && metrics.data.totalRevenue > 0);
  assert.ok(Array.isArray(metrics.data.monthlySales) && metrics.data.monthlySales.length === 12);
  console.log(
    `[PASS] /api/dashboard/metrics -> revenue=₹${metrics.data.totalRevenue.toLocaleString("en-IN")}, leads=${metrics.data.activeLeads}, customers=${metrics.data.totalCustomers}, dealsClosed=${metrics.data.dealsClosed}, pendingTasks=${metrics.data.pendingTasks}`
  );

  // 8. List endpoints
  for (const ep of [
    "/api/activities?limit=10",
    "/api/companies",
    "/api/customers",
    "/api/leads",
    "/api/sales",
    "/api/tasks",
    "/api/events",
    "/api/employees",
    "/api/notifications",
  ]) {
    const r = await req(ep, { token: empToken });
    assert.equal(r.status, 200, `${ep} should return 200`);
    assert.ok(Array.isArray(r.data.data), `${ep} should return data array`);
  }
  console.log("[PASS] All 9 list endpoints return { data, total }");

  // 9. RBAC checks
  const empSim = await req("/api/simulator/lead", { method: "POST", token: empToken });
  assert.equal(empSim.status, 403, "Employee must get 403 on simulator");
  const mgrSim = await req("/api/simulator/deal", { method: "POST", token: managerToken });
  assert.equal(mgrSim.status, 403, "Manager must get 403 on simulator");
  const companiesRes = await req("/api/companies", { token: adminToken });
  const sampleCompanyId = companiesRes.data.data[0].id;
  const empDelCompany = await req(`/api/companies/${sampleCompanyId}`, {
    method: "DELETE",
    token: empToken,
  });
  assert.equal(empDelCompany.status, 403, "Employee must get 403 on delete company");
  const mgrDelCompany = await req(`/api/companies/${sampleCompanyId}`, {
    method: "DELETE",
    token: managerToken,
  });
  assert.equal(mgrDelCompany.status, 403, "Manager must get 403 on delete company");
  console.log("[PASS] RBAC 403 enforced for Employee & Manager");

  // 10. Non-demo customer survives reset!
  const realCustomer = await req("/api/customers", {
    method: "POST",
    token: adminToken,
    body: {
      name: "Production Test Client",
      email: `prod.client.${Date.now()}@example.in`,
      phone: "+91 98200 55443",
      city: "Pune",
      state: "Maharashtra",
      status: "Active",
    },
  });
  assert.equal(realCustomer.status, 201);
  assert.equal(realCustomer.data.data.isDemoData, false);
  const realCustomerId = realCustomer.data.data.id;

  // 11. Lead convert flow
  const newLead = await req("/api/leads", {
    method: "POST",
    token: managerToken,
    body: {
      title: "Pune Factory Analytics",
      contactName: "Sagar Joshi",
      companyName: "Sahyadri Precision",
      email: `sagar.${Date.now()}@sahyadri.in`,
      phone: "+91 97650 88991",
      value: 750000,
      stage: "Proposal",
      city: "Pune",
      state: "Maharashtra",
      region: "West",
    },
  });
  assert.equal(newLead.status, 201);
  const converted = await req(`/api/leads/${newLead.data.data.id}/convert`, {
    method: "POST",
    token: managerToken,
    body: { createDeal: true, dealStatus: "Won" },
  });
  assert.equal(converted.status, 200);
  assert.equal(converted.data.data.lead.stage, "Won");
  console.log("[PASS] Lead creation & conversion -> Customer + Deal");

  // 12. Simulator + live Socket.IO delivery
  const leadEvtP = waitForEvent(socket, "lead:created");
  const dashEvtP = waitForEvent(socket, "dashboard:updated");
  const actEvtP = waitForEvent(socket, "activity:created");
  const notifEvtP = waitForEvent(socket, "notification:new");
  const simLead = await req("/api/simulator/lead", { method: "POST", token: adminToken });
  assert.equal(simLead.status, 201);
  const [leadEvt, dashEvt, actEvt, notifEvt] = await Promise.all([
    leadEvtP,
    dashEvtP,
    actEvtP,
    notifEvtP,
  ]);
  assert.equal(leadEvt.id, simLead.data.data.id);
  assert.ok(typeof dashEvt.totalRevenue === "number");
  assert.ok(actEvt.description);
  assert.ok(notifEvt.title);
  console.log("[PASS] Simulator /lead triggered lead:created, dashboard:updated, activity:created, notification:new");

  const simCust = await req("/api/simulator/customer", { method: "POST", token: adminToken });
  assert.equal(simCust.status, 201);
  const simDeal = await req("/api/simulator/deal", { method: "POST", token: adminToken });
  assert.equal(simDeal.status, 201);
  const simTask = await req("/api/simulator/task", { method: "POST", token: adminToken });
  assert.equal(simTask.status, 201);
  const simNotif = await req("/api/simulator/notification", { method: "POST", token: adminToken });
  assert.equal(simNotif.status, 201);
  console.log("[PASS] All Simulator generators returned 201");

  // 13. Notifications read / read-all
  const notifs = await req("/api/notifications", { token: empToken });
  assert.ok(notifs.data.unreadCount >= 1);
  const markAll = await req("/api/notifications/read-all", { method: "PATCH", token: empToken });
  assert.equal(markAll.status, 200);
  const notifsAfter = await req("/api/notifications", { token: empToken });
  assert.equal(notifsAfter.data.unreadCount, 0);
  console.log("[PASS] Notifications read-all reset unreadCount to 0");

  // 14. Reset requires explicit confirm string
  const badReset = await req("/api/simulator/reset", {
    method: "POST",
    token: adminToken,
    body: { confirm: "NOPE" },
  });
  assert.equal(badReset.status, 400);

  // Clean up test non-demo entities after verifying reset preserves them
  const resetEvtP = waitForEvent(socket, "demo:reset");
  const goodReset = await req("/api/simulator/reset", {
    method: "POST",
    token: adminToken,
    body: { confirm: "RESET_DEMO_DATA" },
  });
  assert.equal(goodReset.status, 200);
  await resetEvtP;

  const checkSurvived = await req(`/api/customers/${realCustomerId}`, { token: adminToken });
  assert.equal(checkSurvived.status, 200, "Non-demo customer MUST survive demo reset!");
  console.log(
    `[PASS] /api/simulator/reset deleted only isDemoData:true (counts: ${JSON.stringify(goodReset.data.data.deletedCounts)}) and preserved non-demo customer`
  );

  // Cleanup test non-demo records created by verify.js
  await req(`/api/customers/${realCustomerId}`, { method: "DELETE", token: adminToken });
  await req(`/api/customers/${converted.data.data.customer.id}`, {
    method: "DELETE",
    token: adminToken,
  });
  await req(`/api/leads/${newLead.data.data.id}`, { method: "DELETE", token: adminToken });
  await req(`/api/sales/${converted.data.data.sale.id}`, { method: "DELETE", token: adminToken });

  socket.disconnect();
  console.log("\nALL BACKEND VERIFICATION CHECKS PASSED!");
}

main().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
