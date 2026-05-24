# Prowider — Mini Lead Distribution System

A full-stack lead distribution platform built with Next.js 14, PostgreSQL, and Prisma 7.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma 7 ORM
- **Real-time**: Server-Sent Events (SSE)

## Setup Instructions

### 1. Clone and install

```bash
git clone <your-repo-url>
cd lead-distribution
npm install
```

> `npm install` automatically runs `prisma generate` via the postinstall script.

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set your PostgreSQL connection string:

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/lead_distribution"
```

### 3. Push schema to database

```bash
npx prisma db push
```

### 4. Seed the database

```bash
npm run db:seed
```

This inserts:
- 3 Services (Service 1, 2, 3)
- 8 Providers with quota 10 each
- Mandatory assignment rules
- Round-robin allocation state

### 5. Start the app

```bash
npm run dev        # Development → http://localhost:3000
npm run build && npm start  # Production
```

---

## Free Deployment (Vercel + Neon)

1. **Database**: Create a free PostgreSQL on [neon.tech](https://neon.tech) → copy the connection string
2. **GitHub**: Push this project to a GitHub repo
3. **Vercel**: Import the repo at [vercel.com](https://vercel.com) → add `DATABASE_URL` environment variable
4. **Seed**: Run `npm run db:seed` locally once with the Neon DATABASE_URL

---

## Routes

| Route              | Description                                  |
|--------------------|----------------------------------------------|
| `/`                | Home page                                    |
| `/request-service` | Customer lead submission form                |
| `/dashboard`       | Provider dashboard with real-time SSE updates|
| `/test-tools`      | Webhook testing, concurrency, idempotency    |
| `/api/leads`       | POST: create lead, GET: list all leads       |
| `/api/providers`   | GET: all providers with assignments          |
| `/api/services`    | GET: list services                           |
| `/api/webhook`     | POST: quota reset (idempotent)               |
| `/api/sse`         | GET: SSE stream for real-time updates        |

---

## Allocation Algorithm

**Phase 1 — Mandatory providers** are assigned first per service rules:
- Service 1 → Provider 1 (always)
- Service 2 → Provider 5 (always)
- Service 3 → Provider 1 + Provider 4 (always)

**Phase 2 — Fair pool (persistent round-robin):** Remaining slots (3 total minus mandatory) are filled from a service-specific pool using `turnIndex` stored in the `AllocationState` table. Providers are sorted `turnIndex ASC`; picked providers get bumped to `max+1`, rotating the queue. Persists across server restarts.

---

## Concurrency Handling

All allocation runs inside a **SERIALIZABLE PostgreSQL transaction** via Prisma. Concurrent requests conflict at the DB level; Prisma retries automatically. The `LeadAssignment(leadId, providerId)` unique constraint is a final safety net.

---

## Webhook Idempotency

Every call to `/api/webhook` requires a unique `eventId`. The system checks the `WebhookEvent` table before processing — duplicate `eventId` returns `alreadyProcessed: true` without changing any data. The insert + quota reset happen atomically in one transaction.
