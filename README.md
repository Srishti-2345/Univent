# UniVent 🎓

A complete campus event and club management platform built for universities. UniVent streamlines the entire lifecycle of student activities — from club administration and event discovery to capacity-controlled registrations, QR-based check-ins, attendance tracking, verifiable PDF certificates, volunteer assignments, and event budgeting.

---

## 🛠 Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, Mongoose / MongoDB, JWT, PDFKit
- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Infrastructure:** Docker Compose (local MongoDB 7)

---

## 🚀 Quickstart & Local Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ LTS recommended)
- [Docker Desktop](https://www.docker.com/) (running for local MongoDB)
- Git

---

### Step 1: Start Database with Docker
From the project root:
```bash
docker compose up -d mongodb
```
Verify the container is running:
```bash
docker compose ps
```

---

### Step 2: Configure & Start Backend
```bash
cd server

# 1. Create environment file (copy example if .env does not exist)
cp .env.example .env

# 2. Install dependencies
npm install

# 3. Seed demo accounts, events, and sample records
npm run seed

# 4. Start backend server (runs on http://localhost:3000)
npm run dev
```

---

### Step 3: Start Frontend Client
In a new terminal window:
```bash
cd client

# Install dependencies and start Vite dev server
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---

### Step 4: Run Automated Smoke Tests (Verification)
To verify that all API endpoints (F1–F9) are functioning properly:
```bash
cd server
npm run test:smoke
```

---

## 🔑 Demo Seed Accounts

The `npm run seed` command automatically populates the following test credentials:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@unievent.local` | `AdminPassword123!` | Full platform administration |
| **Club Admin** | `clubadmin@unievent.local` | `OSCadmin123` | Event creation, check-ins, volunteers, budget |
| **Student** | `student@unievent.local` | `Student123` | Event registration, QR badge, certificates |

---

## 📋 Available Backend Scripts (`server/`)

- `npm run dev` — Starts Express server with hot-reload (`node --watch`)
- `npm run seed` — Populates fresh demo database with users, events, and test data
- `npm run test:smoke` — Runs the end-to-end API health and feature test suite

