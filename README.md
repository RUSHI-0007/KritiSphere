# KritiSphere — Multi-Site Construction & Cashflow Operating System

> **Author & Lead Engineer:** [Rushi Khalate](https://github.com/RUSHI-0007)

KritiSphere is an enterprise-grade multi-site construction management platform and cash-flow operating system designed for Indian general contractors, site supervisors, and property owners. It replaces fragmented operations across WhatsApp groups, paper muster rolls, and notebooks with a unified, tamper-evident digital workflow.

---

## 🏗️ Architecture & Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4.
- **Backend**: Supabase (PostgreSQL 15+, Row Level Security, Storage, Realtime, Edge Functions on Deno).
- **Dual-Mode Data Layer**: Controlled via `VITE_BACKEND=supabase | local`.
  - **`local` (Offline Mode)**: Zero external network calls. All state operates offline via browser IndexedDB and `localStorage` with multi-tab `BroadcastChannel` synchronization.
  - **`supabase` (Cloud Mode)**: Realtime PostgreSQL with Row Level Security, idempotent RPC stored procedures, offline outbox with client replay tokens, and serverless Edge Functions.
- **Offline Outbox**: IndexedDB persistent queue with `client_event_id` replay idempotency, auto-retry on reconnect, and reactive badge counters.
- **Cashflow Engine**: Pure TypeScript simulation engine (`src/lib/cashflow/`) with 100% test coverage and zero I/O side effects.

---

## 👥 Roles & Access Control Matrix

The platform enforces strict role separation across three primary personas:

| Persona | Role in Code | Scope & Site Access | Permitted Views | Data Hidden / Forbidden |
|---|---|---|---|---|
| **Contractor (Owner)** | `CONTRACTOR` | All company sites & finances across organization | Dashboard, Projects, Stock, Labour, Cost Engine, Cash Plan, Contracts, Client Room, Audit Log | None (Full Access) |
| **Site Supervisor** | `SUBCONTRACTOR` | Strictly assigned sites only (`is_assigned_site`) | Dashboard, Assigned Projects, Stock Requests, Attendance, Voice Assistant | Material buy-rates, dealer accounts, worker daily wages, profit margins, cost overruns, cash plan |
| **Client (Property Owner)** | `CLIENT` | Strictly their own project (`is_client_of`) | Client Portal (`#/client-portal`), Verified Milestones, Approved Photos, Decisions Log, Chat Room, Weekly Reports | Internal site costs, dealer rates, worker wages, subcontractor assignments, other client sites |

### Demo Personas & Credentials

| Role | Name | Phone / Login | Demo PIN | Scope |
|---|---|---|---|---|
| **Contractor** | Omkar (Contractor) | `+91 99234 55667` | `1111` | Owner — Omkar Builders & Infrastructure |
| **Supervisor 1** | Rushi Khalate | `+91 97654 11223` | `2222` | Kothrud Site A1 (Renovation) |
| **Supervisor 2** | Padmakar Supervisor | `+91 98811 44332` | `3333` | Katraj Commercial Site B1 & Kothrud A2 |
| **Client** | Ramesh Chavan | `+91 98220 12345` | `4444` | Flat 402, Shanti Heights, Kothrud |

---

## 🔒 Security Architecture & Database Schema

### 1. Row Level Security (RLS) on Every Table
Every PostgreSQL table has `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` and `ALTER TABLE ... FORCE ROW LEVEL SECURITY` with default deny. Access is mediated by `SECURITY DEFINER`, `STABLE` helper functions locked to `SET search_path = public`:
- `public.current_org()`: Resolves authenticated organization UUID.
- `public.current_role()`: Resolves `OWNER`, `SUPERVISOR`, or `CLIENT`.
- `public.is_assigned_site(site_id)`: Enforces site assignment boundaries for supervisors.
- `public.is_client_of(project_id)`: Restricts property owners to their contracted project.

### 2. Tamper-Evident Append-Only Triggers (SHA-256 Chains)
Sensitive operational tables feature `BEFORE UPDATE OR DELETE` triggers that raise exceptions:
- `audit_log`: SHA-256 hash chains linking each event to the previous record (`prev_hash`).
- `stock_ledger`: Immutable inventory delta journal.
- `contract_versions`: Immutable contract revisions.
- `client_decisions`: Immutable sign-off decisions with IP and timestamp.

> **Threat Model Note**: The trigger-enforced SHA-256 hash chains guarantee tamper evidence against application-level and client-level mutations. However, a database superuser with direct root access to PostgreSQL can alter tables or disable triggers. For true non-repudiation in enterprise deployments, database WAL logs should be replicated to immutable external storage.

---

## 📊 Cash-Flow Planner Engine (`src/lib/cashflow/`)

A zero-dependency, pure TypeScript financial simulation library:
1. **12-Week Daily Simulation**: Computes daily running balances under dual scenarios:
   - *Conservative*: Client receipts delayed by historical median lateness; expenses due on earliest due date.
   - *Optimistic*: Inflows arrive on scheduled contract milestone dates.
2. **Priority Envelopes**:
   - **Priority 1 (Wages)**: Labour wages are protected and never deferred.
   - **Priority 2 (Critical Materials)**: Cement and steel required for immediate structural pours.
   - **Priority 3 (General Suppliers)**: Discretionary suppliers with negotiation leeway.
   - **Priority 4 (Contractor Overhead)**: Buffer and margins.
3. **What-If Sliders**: Real-time evaluation of client delays (0 to 45 days), material inflation (0 to 20%), and advance discounts.
4. **Trilingual Plain-Language Recommendations**: Actionable cashflow advice rendered in English, Hindi, and Marathi.

---

## 📜 Contract & Milestone Builder (`#/contracts`)

- Contract terms: Parties, scope summary, contract value, GST (18%), retention (5%), defect liability period (12 months), and change-order clause.
- Milestone schedule breakdown with stage percentages and amounts.
- Payment recording: Amount, date, payment mode (NEFT/RTGS/UPI/Cheque), reference/UTR number, and receipt upload.
- Version control: Revisions commit a new version to the immutable `contract_versions` chain.
- Plain-English & Devanagari legal notice:
  > *"This digital record is for operational alignment between the contractor and client. It does not replace a stamped agreement on non-judicial stamp paper required under applicable Indian state law."*
  > *(हे डिजिटल रेकॉर्ड कंत्राटदार आणि ग्राहक यांच्यातील कामकाजाच्या समन्वयासाठी आहे...)*

---

## 💬 Client Room & Portal (`#/client-room` & `#/client-portal`)

- **WhatsApp-Style Interactive Stream**:
  - Speech bubbles, date separators, delivery ticks (sent, delivered, seen).
  - Structured message cards: `TEXT`, `PHOTO`, `PAYMENT_REQUEST` (with UPI deep link & QR code), `CHANGE_ORDER` (with cost and time delta), and `CONTRACT_ACK`.
- **Auto-Escalation**:
  - Automatically flags queries containing pricing, margin, or dispute keywords for contractor attention.
- **Client Safe Portal**:
  - Milestone progress & approved site photos (strictly excludes worker daily wages and material buy-rates).
  - Direct UPI payment intent links & receipt upload modal.
  - Finish decisions log (tiles, paint, electrical points).
  - Printable / downloadable Weekly PDF Progress Reports.
  - **Factual AI Assistant Widget**: Answers progress questions factually; guardrailed against pricing or dispute speculation.

---

## 🚀 Supabase Edge Functions

1. **`parse-supervisor-input`**:
   - Multilingual Deno function (English, Hindi, Marathi) parsing voice transcripts into structured material requests, deliveries, and attendance logs.
   - Validated with Zod; prompt-injection protected.
2. **`generate-weekly-report`**:
   - Compiles client-safe weekly reports excluding internal margins and worker wages.
   - Generates printable HTML/PDF with Noto Sans Devanagari bilingual font support and signed download links.
3. **`client-ai-assistant`**:
   - Factual client Q&A assistant with strict system instructions and auto-escalation fallback:
     > *"I have forwarded this question to your contractor Omkar, who will reply shortly."*

---

## 🔔 Multi-Channel Notification Dispatcher

Pluggable notification dispatcher supporting:
- **`Console & In-App Toast`**: Default for local development with live UI feedback.
- **`Resend Email Provider`**: Edge-ready HTML email notifications.
- **`WhatsApp Provider`**: Twilio / Meta Cloud API stub for client alerts.
- **`Web Push Provider`**: Browser notification API integration.

---

## 🛠️ Development & Testing Guide

### 1. Prerequisites
- Node.js 18+
- npm 9+

### 2. Environment Setup
Copy [.env.example](file:///.env.example) to `.env`:
```bash
cp .env.example .env
```
To run purely offline with zero backend dependencies:
```env
VITE_BACKEND=local
```
To connect to Supabase:
```env
VITE_BACKEND=supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Running Locally
```bash
npm install
npm run dev
```

### 4. Running the Test Suite
```bash
npm test
```
Executes 17 Vitest tests across:
- `src/lib/__tests__/roleSecurity.test.ts`: Supervisor and client boundary enforcement.
- `src/lib/__tests__/clientSafeReporting.test.ts`: Client privacy and dispute auto-escalation.
- `src/lib/cashflow/__tests__/cashflow.test.ts`: Dual-scenario simulation, priority envelopes, and runway mathematics.

### 5. Typechecking & Production Build
```bash
npm run typecheck
npm run build
```

### 6. Supabase Database Migrations
Migrations and test suites are located in `/supabase`:
- Migration schema: `supabase/migrations/20261010000000_initial_schema.sql`
- Seed data: `supabase/seed.sql`
- RLS test suite: `supabase/tests/rls_test.sql`

To apply with the Supabase CLI:
```bash
supabase start
supabase db reset
supabase test db
```

---

## 📄 License
Proprietary — Built for KritiSphere Construction Management.
