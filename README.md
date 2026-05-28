# 🛡️ FraudSentinel — AI-Powered Fraud Detection Platform

A full-stack fraud detection system with a dark cyberpunk UI, AI scoring engine, real-time threat map, and complete user management.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+

---

### 1. Database Setup

```bash
# Create the .env file in /backend
cp backend/.env.example backend/.env
# Edit backend/.env with your MySQL credentials

# Run migration (creates all tables)
cd backend
npm install
npm run migrate

# Seed with 500 fake transactions
npm run seed
```

### 2. Backend

```bash
cd backend
npm run dev
# API running at http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# App running at http://localhost:3000
```

---

## 🌐 Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with feature overview |
| `/login` | Sign in to the dashboard |
| `/register` | Create a new analyst account |
| `/dashboard` | Live KPIs, threat map, alert charts |
| `/transactions` | Paginated table with AI score detail sheet |
| `/alerts` | Board + table view of fraud alerts |
| `/users` | High-risk user profiles |
| `/users/:id` | Full user profile with spending timeline |

---

## 🔑 Demo Login

| Email | Password | Role |
|-------|----------|------|
| sarah@fraudsentinel.io | Admin123! | superadmin |
| marcus@fraudsentinel.io | Admin123! | supervisor |
| priya@fraudsentinel.io | Admin123! | analyst |

Or **register a new account** at `/register`.

---

## 🤖 AI Scoring Engine

Six weighted signals computed per transaction:

| Signal | Weight | Description |
|--------|--------|-------------|
| Amount Z-Score | 0.25 | Deviation from user's spending mean |
| Geo Distance (km) | 0.20 | Haversine distance from last location |
| New Device Flag | 0.20 | Unrecognised device hash |
| Velocity (1hr) | 0.15 | Transactions in last 60 minutes |
| Time Anomaly | 0.10 | Unusual hour for this user |
| Country Mismatch | 0.10 | Transaction country ≠ registered country |

**Decisions:** `< 0.4` → APPROVE · `0.4–0.7` → REVIEW · `> 0.7` → BLOCK

---

## 🗄️ API Endpoints

```
POST  /api/auth/register
POST  /api/auth/login
POST  /api/auth/logout

GET   /api/dashboard/stats
GET   /api/dashboard/live-feed
GET   /api/dashboard/geo-data
GET   /api/dashboard/trends
GET   /api/dashboard/alert-severity

GET   /api/transactions
GET   /api/transactions/:id
PATCH /api/transactions/:id/status

GET   /api/alerts
GET   /api/alerts/:id
PATCH /api/alerts/:id/resolve

POST  /api/ai/predict

GET   /api/users
GET   /api/users/:id
PATCH /api/users/:id/flag
```

---

## 🏗️ Tech Stack

**Backend:** Node.js · Express · MySQL2 · JWT · bcryptjs · helmet · morgan

**Frontend:** React 18 · React Router v6 · TanStack Query · Recharts · react-simple-maps · Axios · date-fns · Tailwind CSS · Lucide React

**Fonts:** Orbitron · IBM Plex Sans · JetBrains Mono
