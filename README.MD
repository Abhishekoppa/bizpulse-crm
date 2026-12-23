# BizPulse — Real-Time India-Focused MERN CRM

**BizPulse** is a real-time Customer Relationship Management (CRM) platform built for Indian B2B sales teams using **MongoDB, Express, React 19, Node.js, Socket.IO, Ant Design 5, and Refine 5**.

Every currency figure uses **₹ INR (en-IN Indian numbering)**, phone numbers follow **+91**, dates use **DD/MM/YYYY**, companies & customers support optional **Indian GSTIN** validation, and sales territories cover **North, South, East, West, and Central** regions.

---

## Key Features

- **JWT Authentication & Server-Side RBAC**: `Admin`, `Manager`, and `Employee` roles enforced across REST endpoints and Socket.IO handshakes.
- **Real-Time Analytics Dashboard**: Total Revenue (₹), Active Leads, Total Customers, Deals Closed, Pending Tasks, Monthly Sales chart (12-month MongoDB aggregation pipeline), Upcoming Events, and live Activity Feed.
- **Real-Time Kanban Task Board**: Drag-and-drop columns (`Pending`, `In Progress`, `Review`, `Completed`) synced instantaneously across all open browsers via Socket.IO.
- **Complete Indian CRM Modules**:
  - **Companies** (GSTIN, industry, size, B2B/B2C, city/state, INR revenue, owner)
  - **Customers** (linked company, GSTIN, +91 phone, status, job title)
  - **Leads** (stages, regions, INR value, one-click **Convert to Customer & Deal**)
  - **Sales / Deals** (INR pipeline, Win Rate %, regional breakdown, Close as Won)
  - **Employees** (live Online/Offline presence via Socket.IO, assigned tasks, sales totals, activity history)
- **Live Notification Bell**: Real-time alerts persisted in MongoDB with unread counter and mark-read / mark-all-read support.
- **Admin-Only Live Demo Simulator** (`/simulator`): Generate real MongoDB Leads, Customers, Deals, Tasks, and Notifications on demand for demos. Includes safe reset (`confirm: "RESET_DEMO_DATA"`) that deletes **only** `{ isDemoData: true }` records while preserving production records and user accounts.

---

## Project Structure

```text
app-crm-minimal/
├── .env.example              # Frontend & backend env reference
├── vite.config.ts            # Vite dev server (:5173) proxying /api & /socket.io -> :5000
├── src/                      # React 19 + TypeScript + Ant Design 5 frontend
└── server/                   # Express + Mongoose + Socket.IO backend (:5000)
    ├── config/               # env.js, db.js (MongoDB primary + optional in-memory fallback)
    ├── controllers/          # REST handlers for all CRM resources & simulator
    ├── middleware/           # JWT auth, requireRole RBAC, zod validation, error handler
    ├── models/               # Mongoose schemas (User, Company, Customer, Lead, Sale, Task, Event, Activity, Notification)
    ├── routes/               # Express route modules mounted under /api/*
    ├── services/             # analyticsService (MongoDB aggregations), activityService, notificationService, seedService, presenceService
    ├── socket/               # Socket.IO server with JWT handshake auth & presence tracking
    ├── utils/                # Indian dataset helpers, GSTIN/+91/INR/date formatters
    ├── seed.js               # Standalone idempotent demo seed CLI script
    ├── server.js             # Entrypoint
    ├── verify.js             # End-to-end REST + RBAC + Socket.IO verification script
    ├── .env.example          # Backend env template
    └── .env                  # Local dev config (gitignored)
```

---

## Prerequisites

- **Node.js** `>= 20` (tested on Node v24)
- **npm** `>= 10`
- **MongoDB** (one of):
  - Local `mongod` service (`mongodb://127.0.0.1:27017/bizpulse`)
  - Docker MongoDB container
  - MongoDB Atlas connection string
  - *Or* optional `USE_IN_MEMORY_MONGO=true` (uses `mongodb-memory-server` with real Mongoose schemas & aggregations when no MongoDB daemon is installed locally)

---

## Environment Variables

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env`:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express & Socket.IO server port |
| `NODE_ENV` | `development` | Environment mode (`development` / `production`) |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/bizpulse` | Primary MongoDB connection URI |
| `USE_IN_MEMORY_MONGO` | `false` | Optional fallback using `mongodb-memory-server` for local demo/testing when no MongoDB daemon is running |
| `AUTO_SEED_IN_MEMORY` | `true` | Automatically seeds idempotent demo data on server boot when using in-memory mode |
| `JWT_SECRET` | *(required in prod)* | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | `7d` | Token expiration duration |

### Frontend (root `.env.example`)

In local dev, Vite proxies `/api` and `/socket.io` from `http://localhost:5173` to `http://localhost:5000`.

---

## Setup & Installation

### Quick Start with Docker Compose (Recommended for Team Demos)

Requires only [Docker Desktop](https://www.docker.com/products/docker-desktop/). Spins up **MongoDB 7**, **Express + Socket.IO API**, and the **Nginx-served React app** with automatic idempotent Indian demo seeding:

```bash
git clone <your-repo-url>
cd app-crm-minimal
docker compose up --build
```

- **App:** `http://localhost:5173`
- **API & Health:** `http://localhost:5000/api/health`
- Stop containers: `docker compose down` (add `-v` to wipe the MongoDB volume and re-seed fresh).

### Local Development (Without Docker)

#### 1. Install Frontend Dependencies

```powershell
npm install
```

### 2. Install Backend Dependencies

```powershell
cd server
npm install
```

### 3. Configure MongoDB

**Option A — Real MongoDB (Recommended Primary Path)**

Start MongoDB via Docker or local service:

```powershell
docker run -d --name bizpulse-mongo -p 27017:27017 mongo:7
```

Set in `server/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/bizpulse
USE_IN_MEMORY_MONGO=false
```

Then run the idempotent seed script:

```powershell
cd server
npm run seed
```

**Option B — Optional In-Memory MongoDB (No daemon required)**

If MongoDB or Docker is not running on your machine, set in `server/.env`:

```env
USE_IN_MEMORY_MONGO=true
AUTO_SEED_IN_MEMORY=true
```

> Genuine Mongoose models, validation, queries, and MongoDB aggregation pipelines still run against `mongodb-memory-server`. Data resets whenever the server restarts.

---

## Running the App

Open **two terminals** at the repository root:

**Terminal 1 — Backend API & Socket.IO (`http://localhost:5000`)**

```powershell
cd server
npm run dev
```

**Terminal 2 — Frontend Vite App (`http://localhost:5173`)**

```powershell
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Credentials

All seeded demo accounts use password: **`BizPulse@123`**

| Role | Name | Email | Location |
| --- | --- | --- | --- |
| **Admin** | Aarav Sharma | `aarav.sharma@bizpulse.in` | Mumbai, Maharashtra (West) |
| **Manager** | Priya Nair | `priya.nair@bizpulse.in` | Bengaluru, Karnataka (South) |
| **Employee** | Rohan Kulkarni | `rohan.kulkarni@bizpulse.in` | Pune, Maharashtra (West) |
| **Employee** | Sneha Reddy | `sneha.reddy@bizpulse.in` | Hyderabad, Telangana (South) |
| **Employee** | Vikram Deshmukh | `vikram.deshmukh@bizpulse.in` | New Delhi, Delhi (North) |
| **Employee** | Ananya Iyer | `ananya.iyer@bizpulse.in` | Chennai, Tamil Nadu (South) |

---

## API Overview

All `/api/*` endpoints (except `/api/health`, `/api/auth/login`, `/api/auth/register`) require `Authorization: Bearer <JWT>`.

- **Auth**: `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Dashboard & Feed**: `GET /api/dashboard/metrics`, `GET /api/activities?limit=20`
- **CRM CRUD**: `/api/companies`, `/api/customers`, `/api/leads` (`+ POST /api/leads/:id/convert`), `/api/sales`, `/api/tasks`, `/api/events`, `/api/employees`
- **Notifications**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- **Admin-Only Simulator**: `POST /api/simulator/lead`, `/customer`, `/deal`, `/task`, `/notification`, `/reset` (`{ "confirm": "RESET_DEMO_DATA" }`)

### Real-Time Socket.IO Events

Authenticated via `handshake.auth.token` (path: `/socket.io`):

- `dashboard:updated`
- `activity:created`
- `notification:new`
- `company:created` / `company:updated` / `company:deleted`
- `customer:created` / `customer:updated` / `customer:deleted`
- `lead:created` / `lead:updated` / `lead:deleted`
- `sale:created` / `sale:updated` / `sale:deleted`
- `task:created` / `task:updated` / `task:deleted`
- `event:created` / `event:deleted`
- `employee:created` / `employee:updated` / `employee:deleted` / `employee:presence`
- `demo:reset`

---

## Two-Browser Real-Time Testing Instructions

1. Start both servers (`server`: `npm run dev`, root: `npm run dev`).
2. **Browser Window 1 (Normal)**: Open `http://localhost:5173` and sign in as **Admin** (`aarav.sharma@bizpulse.in` / `BizPulse@123`).
3. **Browser Window 2 (Incognito / Different Browser)**: Open `http://localhost:5173` and sign in as **Employee** (`rohan.kulkarni@bizpulse.in` / `BizPulse@123`).
4. Keep Window 2 on the **Dashboard** (`/`) or **Tasks Kanban** (`/tasks`) or **Employees** (`/employees`).
5. Notice on `/employees` that both **Aarav Sharma** and **Rohan Kulkarni** immediately show green **Online** presence dots.
6. In Window 1 (Admin), open **Live Demo Simulator** (`/simulator`):
   - Click **Close a Sales Deal** → Window 2's Total Revenue (₹), Deals Closed, Monthly Sales chart, Activity Feed, and Notification Bell update instantly with **no page refresh**.
   - Click **Generate New Lead** → Window 2's Active Leads KPI & feed update instantaneously.
   - Click **Create New Task** → Open `/tasks` in both windows and drag a task between columns; the card moves live in the other browser!
7. Close Window 2 → Window 1's `/employees` page transitions Rohan Kulkarni to **Offline** automatically.
8. To clean up simulated data, use **Reset Demo Data** in `/simulator` and type `RESET_DEMO_DATA`. Only records with `isDemoData: true` are removed.

---

## Backend Verification Script

With the backend running on `http://localhost:5000`:

```powershell
cd server
npm run verify
```

Runs automated checks for `/api/health`, unauthenticated `401` rejections (REST + Socket.IO), role logins, MongoDB aggregation metrics, RBAC `403` enforcement, lead conversion, live Socket.IO event delivery across all simulator triggers, notification read-all, and safe demo reset preservation.
