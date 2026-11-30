# UniVent 🎓

A campus event and club management platform built for universities. UniVent simplifies student activities — from club administration and event discovery to event registrations, QR-based check-ins, attendance tracking, certificates, volunteer assignments, and event budgeting.

## 🛠 Tech Stack

- **Backend:** Node.js (ES Modules), Express 5, Mongoose, MongoDB, JWT, PDFKit
- **Frontend:** React, Vite
- **Infrastructure:** Docker, Docker Compose, MongoDB 7, Silo Object Storage
- **Storage:** Persistent Docker volumes for database data and uploaded assets

## 🚀 Setup & Installation

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (installed and running)
- Git

### Step 1: Configure Environment Variables

Create `server/.env` using the provided `server/.env.example` file, if available.

Configure the required environment variables according to the example and the backend configuration.

### Step 2: Start Backend Services

From the project root, run:

```bash
docker compose up -d --build
```

This starts all three backend services:

| Service | Purpose | Port |
|---|---|---|
| MongoDB 7 | Database | 27017 |
| Silo | Object storage | 9000 |
| Backend | REST API | 3000 |

Check their status:

```bash
docker compose ps
```

Wait until all three services report `healthy`.

### Step 3: Seed Demo Data

Run this command from the project root when setting up demo data:

```bash
docker compose exec backend npm run seed
```

### Step 4: Start the Frontend

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

Open the application at:

[http://localhost:5173](http://localhost:5173)

### Step 5: Run Smoke Tests

Keep the Docker services running. Open another terminal:

```bash
cd server
npm install
npm run test:smoke
```

This runs the automated API smoke-test suite for the supported features (F1–F9).

## 🔑 Demo Accounts

The seed script provides the following default demo accounts (configurable via `server/.env`):

| Role | Email | Password |
|---|---|---|
| **Super Admin** | `superadmin@univent.local` | `Hugalala123` |
| **Club Admin** | `admin.osc@univent.local` | `OSCadmin123` |
| **Student** | `demostudent@univent.local` | `Student123` |

These credentials are for local development and demonstration only.

## 🗄 Infrastructure & Asset Storage

UniVent uses Docker Compose to manage MongoDB, Silo Object Storage, and the backend.

- **MongoDB:** Stores application data.
- **Silo:** Stores uploaded event posters and other supported assets.
- **Backend:** Handles API requests and communication with MongoDB and Silo.

### Persistent Volumes

| Volume | Purpose |
|---|---|
| `unievent-mongo-data` | MongoDB data |
| `univent-minio-data` | Uploaded assets |

These named volumes preserve data across normal container restarts and container recreation.

### Service Health Checks

Docker Compose includes health checks for MongoDB, Silo, and the backend. The backend starts after MongoDB and Silo become healthy. Services also use the `unless-stopped` restart policy.

### Storage Console

The Silo management console is available at:

[http://localhost:9001](http://localhost:9001)

## 🔧 Useful Docker Commands

Run these commands from the project root.

| Command | Purpose |
|---|---|
| `docker compose up -d --build` | Build and start all services |
| `docker compose ps` | Check service status |
| `docker compose logs -f` | View service logs |
| `docker compose logs -f backend` | View backend logs |
| `docker compose restart` | Restart services |
| `docker compose down` | Stop containers without deleting named volumes |
| `docker volume ls` | List Docker volumes |

**Important:** Avoid `docker compose down -v` unless you intentionally want to delete the named volumes and their stored data.

## 📋 Backend Scripts

| Script | Description |
|---|---|
| `npm run dev` | Starts the backend in development mode |
| `npm start` | Starts the backend server |
| `npm run seed` | Seeds demo data |
| `npm test` | Runs unit and security test suite |
| `npm run test:smoke` | Runs live API smoke tests |

## Feedback, discovery, audit and release governance

- Students may submit one 1–5 rating and optional comment after a successful event check-in. Event organizers see feedback without attendee account details.
- Event discovery supports server-side text search, category, club, and date-range filters. Date ranges include the entire selected end date.
- Event admins may export only their own event's active attendee list. The CSV omits email addresses and roll numbers; exports are audit-logged.
- Super admins can view the audit log at `/audit-log`. It records club status changes, user role changes, event cancellations, and attendee CSV exports. Do not put credentials, tokens, or unnecessary personal data in audit metadata.

### F21 release sign-off

Deployment configuration and container readiness, production authentication/check-in validation, notification configuration, and the release checklist must be reviewed by their respective owners. Before public release, all four members sign off on HTTPS, production configuration, restricted admin bootstrap, database access controls, health endpoint, structured logs, and a tested backup-and-restore procedure.

