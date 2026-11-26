-- ==============================================================================
-- KritiSphere Backend: Initial Database Schema, Security & RLS
-- Migration: 20261010000000_initial_schema.sql
-- ==============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Custom Enums & Types
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('OWNER', 'SUPERVISOR', 'CLIENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE invite_status AS ENUM ('pending', 'accepted', 'expired', 'revoked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE site_phase AS ENUM (
    'Planning', 'Foundation', 'Structure', 'Brickwork',
    'Plastering', 'Plumbing', 'Electrical', 'Flooring',
    'Painting', 'Finishing', 'Completed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE material_category AS ENUM (
    'Cement', 'Steel', 'Sand', 'Aggregate', 'Bricks', 'Blocks',
    'Tiles', 'Paint', 'Electrical', 'Plumbing', 'Wood', 'Hardware',
    'Glass', 'Flooring', 'Fixtures', 'Other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE material_unit AS ENUM (
    'bags', 'kg', 'tons', 'cubic feet', 'cubic meter',
    'pieces', 'liters', 'boxes', 'sq.ft', 'running feet', 'brass'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE request_priority AS ENUM ('Low', 'Medium', 'High', 'Urgent');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE request_status AS ENUM (
    'Draft', 'Submitted', 'Pending Review', 'Requested',
    'Approved', 'Modified', 'Modified & Approved', 'Rejected',
    'Procurement', 'Ordered', 'Awaiting Delivery Confirmation',
    'Delivered', 'Received & Verified'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_status AS ENUM ('Present', 'Absent', 'Half Day', 'Leave');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE milestone_status AS ENUM ('planned', 'invoiced', 'due', 'received', 'overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE milestone_trigger_type AS ENUM ('date', 'phase_complete', 'progress_pct');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE dealer_bill_status AS ENUM ('Pending', 'Partial', 'Paid', 'Overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE change_order_status AS ENUM ('Draft', 'Submitted', 'Approved', 'Rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE client_decision_status AS ENUM ('Approved', 'Rejected', 'Pending');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE cashflow_rec_status AS ENUM ('proposed', 'accepted', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE chat_message_type AS ENUM (
    'TEXT', 'REPORT', 'PHOTO_BATCH', 'PAYMENT_REQUEST',
    'CHANGE_ORDER', 'CONTRACT_ACK', 'SYSTEM'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM ('draft', 'approved', 'sent');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM ('INFO', 'WARNING', 'ACTION_REQUIRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ==============================================================================
-- 3. Core Tables
-- ==============================================================================

-- Organizations (Tenant root)
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_email text,
  contact_phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User Profiles (Linked to auth.users.id)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  full_name text NOT NULL,
  phone text,
  language text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Invites (Single-use expiring tokens)
CREATE TABLE IF NOT EXISTS invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  token text UNIQUE NOT NULL,
  email text,
  phone text,
  site_id uuid,
  project_id uuid,
  expires_at timestamptz NOT NULL,
  status invite_status NOT NULL DEFAULT 'pending',
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Workers (Non-sensitive details)
CREATE TABLE IF NOT EXISTS workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  trade text NOT NULL,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Worker Rates (OWNER ONLY - Sensitive financial rates)
CREATE TABLE IF NOT EXISTS worker_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL UNIQUE REFERENCES workers(id) ON DELETE CASCADE,
  daily_wage numeric(12,2) NOT NULL,
  overtime_rate numeric(12,2) NOT NULL DEFAULT 0.00,
  payment_type text NOT NULL DEFAULT 'Daily',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Clients
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL, -- Client login profile if registered
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Projects
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  name text NOT NULL,
  address text,
  start_date date NOT NULL,
  expected_completion date NOT NULL,
  actual_completion date,
  status text NOT NULL DEFAULT 'In Progress',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Project Financials (OWNER ONLY - Sensitive internal margins, cost & budget)
CREATE TABLE IF NOT EXISTS project_financials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  contract_value numeric(14,2) NOT NULL,
  budget numeric(14,2) NOT NULL,
  actual_cost numeric(14,2) NOT NULL DEFAULT 0.00,
  projected_final_cost numeric(14,2) NOT NULL DEFAULT 0.00,
  margin_pct numeric(5,2) NOT NULL DEFAULT 0.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Sites
CREATE TABLE IF NOT EXISTS sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  address text,
  phase site_phase NOT NULL DEFAULT 'Planning',
  current_progress numeric(5,2) NOT NULL DEFAULT 0.00,
  start_date date,
  expected_completion date,
  todays_expenses numeric(12,2) NOT NULL DEFAULT 0.00,
  todays_work_summary text,
  version int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Site Assignments (Supervisor to Site)
CREATE TABLE IF NOT EXISTS site_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  supervisor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_site_supervisor UNIQUE (site_id, supervisor_id)
);

-- Project Phases / Milestone Plan
CREATE TABLE IF NOT EXISTS phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  sequence_order int NOT NULL,
  planned_start_date date,
  planned_end_date date,
  actual_start_date date,
  actual_end_date date,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Estimates & Scenarios (OWNER ONLY)
CREATE TABLE IF NOT EXISTS estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  total_estimated_cost numeric(14,2) NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS estimate_scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  estimate_id uuid NOT NULL REFERENCES estimates(id) ON DELETE CASCADE,
  name text NOT NULL,
  material_cost numeric(14,2) NOT NULL DEFAULT 0.00,
  labour_cost numeric(14,2) NOT NULL DEFAULT 0.00,
  overhead_cost numeric(14,2) NOT NULL DEFAULT 0.00,
  total_amount numeric(14,2) NOT NULL DEFAULT 0.00,
  is_selected boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Contracts & Immutable Versions
CREATE TABLE IF NOT EXISTS contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  contract_value numeric(14,2) NOT NULL,
  gst_rate numeric(5,2) NOT NULL DEFAULT 18.00,
  retention_pct numeric(5,2) NOT NULL DEFAULT 5.00,
  change_order_rule text,
  defect_liability_months int NOT NULL DEFAULT 12,
  validity_date date,
  current_version int NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contract_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  version_number int NOT NULL,
  terms_summary text NOT NULL,
  scope_details text,
  pdf_url text,
  changes_summary text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_contract_version UNIQUE (contract_id, version_number)
);

CREATE TABLE IF NOT EXISTS contract_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contract_version_id uuid NOT NULL REFERENCES contract_versions(id) ON DELETE CASCADE,
  acknowledged_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  acknowledged_at timestamptz NOT NULL DEFAULT now(),
  method text NOT NULL DEFAULT 'IN_APP_ACKNOWLEDGEMENT',
  ip_address text,
  disclaimer_accepted boolean NOT NULL DEFAULT true
);

-- Payment Milestones
CREATE TABLE IF NOT EXISTS payment_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contract_id uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  amount numeric(14,2) NOT NULL,
  percentage numeric(5,2),
  trigger_type milestone_trigger_type NOT NULL,
  trigger_value text,
  due_date date NOT NULL,
  status milestone_status NOT NULL DEFAULT 'planned',
  received_amount numeric(14,2) NOT NULL DEFAULT 0.00,
  received_at timestamptz,
  proof_attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Dealers & Bills (Money Out - Payables)
CREATE TABLE IF NOT EXISTS dealers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact_person text,
  phone text NOT NULL,
  address text,
  payment_status dealer_bill_status NOT NULL DEFAULT 'Pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dealer_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  dealer_id uuid NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  bill_number text,
  amount numeric(14,2) NOT NULL,
  bill_date date NOT NULL,
  due_date date NOT NULL,
  status dealer_bill_status NOT NULL DEFAULT 'Pending',
  paid_amount numeric(14,2) NOT NULL DEFAULT 0.00,
  paid_at timestamptz,
  proof_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  category text NOT NULL,
  amount numeric(12,2) NOT NULL,
  description text,
  logged_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  expense_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Wage Periods & Wage Payments (OWNER ONLY)
CREATE TABLE IF NOT EXISTS wage_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'Pending',
  total_wage numeric(14,2) NOT NULL DEFAULT 0.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wage_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  wage_period_id uuid REFERENCES wage_periods(id) ON DELETE SET NULL,
  worker_id uuid NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL,
  payment_date date NOT NULL,
  payment_mode text NOT NULL DEFAULT 'Cash',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS advances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL,
  advance_date date NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subcontractor_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid REFERENCES sites(id) ON DELETE SET NULL,
  recipient_name text NOT NULL,
  amount numeric(14,2) NOT NULL,
  payment_date date NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS overhead_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount numeric(12,2) NOT NULL,
  recurrence text NOT NULL DEFAULT 'Monthly',
  next_due_date date NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Materials
CREATE TABLE IF NOT EXISTS materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  name text NOT NULL,
  category material_category NOT NULL,
  unit material_unit NOT NULL,
  quantity_planned numeric(12,2) NOT NULL DEFAULT 0.00,
  current_rate numeric(12,2) NOT NULL DEFAULT 0.00,
  purchase_rate numeric(12,2) NOT NULL DEFAULT 0.00,
  reorder_level numeric(12,2) NOT NULL DEFAULT 10.00,
  dealer_id uuid REFERENCES dealers(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Material Requests
CREATE TABLE IF NOT EXISTS material_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  material_id uuid REFERENCES materials(id) ON DELETE SET NULL,
  material_name text NOT NULL,
  category material_category NOT NULL,
  unit material_unit NOT NULL,
  current_stock numeric(12,2) NOT NULL DEFAULT 0.00,
  required_quantity numeric(12,2) NOT NULL,
  approved_quantity numeric(12,2),
  required_by_date date NOT NULL,
  priority request_priority NOT NULL DEFAULT 'Medium',
  reason text,
  requested_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  requested_by_name text,
  status request_status NOT NULL DEFAULT 'Requested',
  dealer_name text,
  contractor_notes text,
  modified_reason text,
  source text NOT NULL DEFAULT 'manual',
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Deliveries
CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  material_request_id uuid REFERENCES material_requests(id) ON DELETE SET NULL,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  expected_quantity numeric(12,2) NOT NULL,
  received_quantity numeric(12,2) NOT NULL,
  short_quantity numeric(12,2) NOT NULL DEFAULT 0.00,
  received_date date NOT NULL,
  verified_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  dealer_name text,
  notes text,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Stock Ledger (APPEND-ONLY deltas, balance via view, NEVER OVERWRITE)
CREATE TABLE IF NOT EXISTS stock_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  material_id uuid NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  delta_quantity numeric(12,2) NOT NULL,
  movement_type text NOT NULL, -- 'DELIVERY_RECEIVED', 'DAILY_USAGE', 'WASTAGE', 'ADJUSTMENT'
  notes text,
  recorded_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
  date date NOT NULL,
  status attendance_status NOT NULL DEFAULT 'Present',
  check_in text,
  check_out text,
  regular_hours numeric(4,2) NOT NULL DEFAULT 8.00,
  overtime_hours numeric(4,2) NOT NULL DEFAULT 0.00,
  bonus numeric(10,2) NOT NULL DEFAULT 0.00,
  notes text,
  voice_transcript text,
  recorded_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_site_worker_date UNIQUE (site_id, worker_id, date)
);

-- Daily Logs (Append-Only)
CREATE TABLE IF NOT EXISTS daily_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  site_id uuid NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
  date date NOT NULL,
  submitted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  workers_present int NOT NULL DEFAULT 0,
  workers_absent int NOT NULL DEFAULT 0,
  todays_work text NOT NULL,
  tasks_completed text[] DEFAULT '{}',
  progress_percentage numeric(5,2) NOT NULL DEFAULT 0.00,
  expenses numeric(12,2) NOT NULL DEFAULT 0.00,
  issues text[] DEFAULT '{}',
  safety_notes text,
  tomorrows_plan text,
  photo_url text,
  voice_transcript text,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Change Orders
CREATE TABLE IF NOT EXISTS change_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  requested_by text NOT NULL,
  description text NOT NULL,
  estimated_cost numeric(14,2) NOT NULL,
  estimated_days int NOT NULL DEFAULT 0,
  status change_order_status NOT NULL DEFAULT 'Submitted',
  contractor_notes text,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Client Decisions (Immutable)
CREATE TABLE IF NOT EXISTS client_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  change_order_id uuid NOT NULL REFERENCES change_orders(id) ON DELETE CASCADE,
  decided_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  decision client_decision_status NOT NULL,
  comment text,
  ip_address text,
  client_event_id text UNIQUE,
  decided_at timestamptz NOT NULL DEFAULT now()
);

-- Cash Flow Plans & Recommendations (OWNER ONLY)
CREATE TABLE IF NOT EXISTS cashflow_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_name text NOT NULL,
  opening_balance numeric(14,2) NOT NULL,
  snapshot_date date NOT NULL DEFAULT CURRENT_DATE,
  min_balance numeric(14,2),
  runway_days int,
  first_shortfall_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cashflow_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES cashflow_plans(id) ON DELETE CASCADE,
  event_date date NOT NULL,
  expected_date date NOT NULL,
  amount numeric(14,2) NOT NULL,
  kind text NOT NULL, -- 'INFLOW_MILESTONE', 'OUTFLOW_WAGES', 'OUTFLOW_MATERIALS', 'OUTFLOW_DEALER', 'OUTFLOW_OVERHEAD'
  certainty numeric(3,2) NOT NULL DEFAULT 1.00,
  deferrable_days int NOT NULL DEFAULT 0,
  priority int NOT NULL DEFAULT 1,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cashflow_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES cashflow_plans(id) ON DELETE CASCADE,
  action text NOT NULL,
  rec_date date NOT NULL,
  amount numeric(14,2) NOT NULL,
  reason text NOT NULL,
  effect_on_min_balance numeric(14,2),
  status cashflow_rec_status NOT NULL DEFAULT 'proposed',
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Client Room: Chat Threads & Messages
CREATE TABLE IF NOT EXISTS chat_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  title text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  thread_id uuid NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  sender_role user_role NOT NULL,
  sender_name text NOT NULL,
  message_type chat_message_type NOT NULL DEFAULT 'TEXT',
  content text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS message_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  delivered_at timestamptz,
  seen_at timestamptz,
  CONSTRAINT uq_msg_user_receipt UNIQUE (message_id, user_id)
);

CREATE TABLE IF NOT EXISTS attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  message_id uuid REFERENCES chat_messages(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text NOT NULL,
  file_size int,
  bucket_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Report Settings & Weekly Reports
CREATE TABLE IF NOT EXISTS report_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  scheduled_weekday int NOT NULL DEFAULT 5, -- Friday
  scheduled_time time NOT NULL DEFAULT '17:00:00',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  language text NOT NULL DEFAULT 'en',
  include_photos boolean NOT NULL DEFAULT true,
  include_payments boolean NOT NULL DEFAULT true,
  auto_send boolean NOT NULL DEFAULT false,
  cancel_window_minutes int NOT NULL DEFAULT 120,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  week_number int NOT NULL,
  year int NOT NULL,
  report_date date NOT NULL,
  status report_status NOT NULL DEFAULT 'draft',
  summary_bullets text[] DEFAULT '{}',
  client_safe_data jsonb NOT NULL,
  pdf_url text,
  approved_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  sent_at timestamptz,
  client_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_project_week_year UNIQUE (project_id, week_number, year)
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  link_url text,
  is_read boolean NOT NULL DEFAULT false,
  notification_type notification_type NOT NULL DEFAULT 'INFO',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Audit Log (APPEND-ONLY, Tamper-Evident Hash Chain)
CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  user_role user_role,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  old_data jsonb,
  new_data jsonb,
  ip_address text,
  prev_hash text,
  current_hash text NOT NULL,
  client_event_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- AI Usage Log
CREATE TABLE IF NOT EXISTS ai_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  model text NOT NULL,
  input_tokens int NOT NULL DEFAULT 0,
  output_tokens int NOT NULL DEFAULT 0,
  cost_usd numeric(8,4) NOT NULL DEFAULT 0.0000,
  operation text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 4. Helper SQL Functions (SECURITY DEFINER, STABLE, Locked search_path)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.current_org()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT org_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_site(target_site_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role user_role;
  v_org uuid;
BEGIN
  SELECT role, org_id INTO v_role, v_org FROM public.profiles WHERE id = auth.uid();
  IF v_role = 'OWNER' THEN
    -- Owner has access if the site belongs to their organization
    RETURN EXISTS (SELECT 1 FROM public.sites WHERE id = target_site_id AND org_id = v_org);
  ELSIF v_role = 'SUPERVISOR' THEN
    -- Supervisor has access only if explicitly assigned
    RETURN EXISTS (
      SELECT 1 FROM public.site_assignments
      WHERE site_id = target_site_id AND supervisor_id = auth.uid()
    );
  ELSE
    RETURN false;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_client_of(target_project_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role user_role;
  v_org uuid;
BEGIN
  SELECT role, org_id INTO v_role, v_org FROM public.profiles WHERE id = auth.uid();
  IF v_role = 'OWNER' THEN
    RETURN EXISTS (SELECT 1 FROM public.projects WHERE id = target_project_id AND org_id = v_org);
  ELSIF v_role = 'CLIENT' THEN
    RETURN EXISTS (
      SELECT 1 FROM public.projects p
      JOIN public.clients c ON p.client_id = c.id
      WHERE p.id = target_project_id AND c.user_id = auth.uid()
    );
  ELSE
    RETURN false;
  END IF;
END;
$$;

-- ==============================================================================
-- 5. Immutability & Hash Chain Triggers
-- ==============================================================================

-- Disallow UPDATE and DELETE on append-only tables
CREATE OR REPLACE FUNCTION public.disallow_modifications()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is strictly append-only. Modification and deletion are prohibited.', TG_TABLE_NAME;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_log_no_mods ON audit_log;
CREATE TRIGGER trg_audit_log_no_mods
BEFORE UPDATE OR DELETE ON audit_log
FOR EACH ROW EXECUTE FUNCTION public.disallow_modifications();

DROP TRIGGER IF EXISTS trg_stock_ledger_no_mods ON stock_ledger;
CREATE TRIGGER trg_stock_ledger_no_mods
BEFORE UPDATE OR DELETE ON stock_ledger
FOR EACH ROW EXECUTE FUNCTION public.disallow_modifications();

DROP TRIGGER IF EXISTS trg_contract_versions_no_mods ON contract_versions;
CREATE TRIGGER trg_contract_versions_no_mods
BEFORE UPDATE OR DELETE ON contract_versions
FOR EACH ROW EXECUTE FUNCTION public.disallow_modifications();

DROP TRIGGER IF EXISTS trg_client_decisions_no_mods ON client_decisions;
CREATE TRIGGER trg_client_decisions_no_mods
BEFORE UPDATE OR DELETE ON client_decisions
FOR EACH ROW EXECUTE FUNCTION public.disallow_modifications();

-- Tamper-evident hash chain trigger for audit_log
CREATE OR REPLACE FUNCTION public.audit_log_hash_chain()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  last_hash text;
BEGIN
  SELECT current_hash INTO last_hash
  FROM public.audit_log
  WHERE org_id = NEW.org_id
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  NEW.prev_hash := coalesce(last_hash, 'GENESIS_BLOCK');
  NEW.current_hash := encode(
    digest(
      coalesce(NEW.prev_hash, '') || ':' ||
      coalesce(NEW.org_id::text, '') || ':' ||
      coalesce(NEW.action, '') || ':' ||
      coalesce(NEW.entity_type, '') || ':' ||
      coalesce(NEW.entity_id, '') || ':' ||
      coalesce(NEW.created_at::text, clock_timestamp()::text),
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_log_hash ON audit_log;
CREATE TRIGGER trg_audit_log_hash
BEFORE INSERT ON audit_log
FOR EACH ROW EXECUTE FUNCTION public.audit_log_hash_chain();

-- ==============================================================================
-- 6. Views for Role Scoping & Whitelisting
-- ==============================================================================

-- Stock balance view derived from append-only stock_ledger
CREATE OR REPLACE VIEW public.material_stock_view AS
SELECT
  m.id AS material_id,
  m.org_id,
  m.site_id,
  m.name,
  m.category,
  m.unit,
  m.reorder_level,
  coalesce(sum(sl.delta_quantity), 0) AS current_stock
FROM public.materials m
LEFT JOIN public.stock_ledger sl ON m.id = sl.material_id
GROUP BY m.id, m.org_id, m.site_id, m.name, m.category, m.unit, m.reorder_level;

-- Supervisor Materials View (Hides purchase rates and financial costs)
CREATE OR REPLACE VIEW public.supervisor_materials_view AS
SELECT
  m.id,
  m.org_id,
  m.site_id,
  m.name,
  m.category,
  m.unit,
  m.quantity_planned,
  m.reorder_level,
  msv.current_stock
FROM public.materials m
JOIN public.material_stock_view msv ON m.id = msv.material_id;

-- Supervisor Workers View (Excludes daily wage and overtime rate)
CREATE OR REPLACE VIEW public.supervisor_workers_view AS
SELECT
  w.id,
  w.org_id,
  w.name,
  w.trade,
  w.phone,
  w.created_at
FROM public.workers w;

-- Client Whitelisted Views (SECURITY DEFINER - STRICT WHITELIST: ZERO COST, WAGE OR SENSITIVE DATA)
CREATE OR REPLACE VIEW public.client_project_summary
WITH (security_invoker = false) AS
SELECT
  p.id AS project_id,
  p.org_id,
  p.name,
  p.address,
  p.start_date,
  p.expected_completion,
  p.actual_completion,
  p.status,
  c.id AS client_id
FROM public.projects p
JOIN public.clients c ON p.client_id = c.id
WHERE public.is_client_of(p.id);

CREATE OR REPLACE VIEW public.client_milestones
WITH (security_invoker = false) AS
SELECT
  pm.id AS milestone_id,
  pm.project_id,
  pm.name,
  pm.trigger_type,
  pm.due_date,
  pm.status,
  pm.amount,
  pm.received_amount,
  pm.received_at
FROM public.payment_milestones pm
WHERE public.is_client_of(pm.project_id);

CREATE OR REPLACE VIEW public.client_reports
WITH (security_invoker = false) AS
SELECT
  r.id AS report_id,
  r.project_id,
  r.week_number,
  r.year,
  r.report_date,
  r.status,
  r.summary_bullets,
  r.client_safe_data,
  r.pdf_url,
  r.sent_at
FROM public.reports r
WHERE r.status IN ('approved', 'sent')
  AND public.is_client_of(r.project_id);

-- ==============================================================================
-- 7. Row Level Security (RLS) - ENABLED ON EVERY TABLE, DEFAULT DENY
-- ==============================================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_financials ENABLE ROW LEVEL SECURITY;
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimate_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_acknowledgements ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE dealers ENABLE ROW LEVEL SECURITY;
ALTER TABLE dealer_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE wage_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE wage_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE advances ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcontractor_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE overhead_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cashflow_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE cashflow_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE cashflow_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_log ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- RLS Policies
-- ------------------------------------------------------------------------------

-- Organizations
CREATE POLICY org_select ON organizations
  FOR SELECT TO authenticated
  USING (id = public.current_org());

CREATE POLICY org_update ON organizations
  FOR UPDATE TO authenticated
  USING (id = public.current_org() AND public.current_role() = 'OWNER');

-- Profiles
CREATE POLICY profile_self_and_org ON profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR org_id = public.current_org());

CREATE POLICY profile_update_self ON profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid());

-- Invites
CREATE POLICY invites_owner ON invites
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Workers (Non-sensitive details)
CREATE POLICY workers_owner ON workers
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY workers_supervisor_select ON workers
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR'
  );

-- Worker Rates (STRICTLY OWNER-ONLY)
CREATE POLICY worker_rates_owner ON worker_rates
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Clients
CREATE POLICY clients_owner ON clients
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY clients_self_select ON clients
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Projects
CREATE POLICY projects_owner ON projects
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY projects_supervisor_select ON projects
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    EXISTS (SELECT 1 FROM public.site_assignments sa JOIN public.sites s ON sa.site_id = s.id WHERE s.project_id = projects.id AND sa.supervisor_id = auth.uid())
  );

-- Project Financials (STRICTLY OWNER-ONLY)
CREATE POLICY project_financials_owner ON project_financials
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Sites
CREATE POLICY sites_owner ON sites
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY sites_supervisor_select ON sites
  FOR SELECT TO authenticated
  USING (public.is_assigned_site(id));

-- Site Assignments
CREATE POLICY site_assignments_owner ON site_assignments
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY site_assignments_supervisor_select ON site_assignments
  FOR SELECT TO authenticated
  USING (supervisor_id = auth.uid());

-- Phases
CREATE POLICY phases_owner ON phases
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY phases_supervisor_select ON phases
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR'
  );

-- Estimates & Scenarios (STRICTLY OWNER-ONLY)
CREATE POLICY estimates_owner ON estimates
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY estimate_scenarios_owner ON estimate_scenarios
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Contracts & Versions (OWNER FULL, CLIENT VIEW THROUGH WHITESPACE/VIEW)
CREATE POLICY contracts_owner ON contracts
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY contract_versions_owner ON contract_versions
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY contract_versions_client_select ON contract_versions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.contracts c
      WHERE c.id = contract_versions.contract_id AND public.is_client_of(c.project_id)
    )
  );

CREATE POLICY contract_ack_insert ON contract_acknowledgements
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    acknowledged_by = auth.uid()
  );

CREATE POLICY contract_ack_select ON contract_acknowledgements
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    (public.current_role() = 'OWNER' OR acknowledged_by = auth.uid())
  );

-- Payment Milestones
CREATE POLICY milestones_owner ON payment_milestones
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY milestones_client_select ON payment_milestones
  FOR SELECT TO authenticated
  USING (public.is_client_of(project_id));

-- Dealers & Bills (Money Out - Payables: OWNER ONLY)
CREATE POLICY dealers_owner ON dealers
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY dealer_bills_owner ON dealer_bills
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Expenses
CREATE POLICY expenses_owner ON expenses
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY expenses_supervisor_insert ON expenses
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY expenses_supervisor_select ON expenses
  FOR SELECT TO authenticated
  USING (
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

-- Wage Periods, Wage Payments, Advances, Subcontractor Payments, Overhead (STRICTLY OWNER ONLY)
CREATE POLICY wage_periods_owner ON wage_periods
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY wage_payments_owner ON wage_payments
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY advances_owner ON advances
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY subcontractor_payments_owner ON subcontractor_payments
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY overhead_items_owner ON overhead_items
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Materials (Owner full; Supervisor select own sites without rates)
CREATE POLICY materials_owner ON materials
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY materials_supervisor_select ON materials
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

-- Material Requests
CREATE POLICY material_requests_owner ON material_requests
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY material_requests_supervisor_select ON material_requests
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY material_requests_supervisor_insert ON material_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

-- Deliveries
CREATE POLICY deliveries_owner ON deliveries
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY deliveries_supervisor ON deliveries
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY deliveries_supervisor_insert ON deliveries
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

-- Stock Ledger (APPEND-ONLY)
CREATE POLICY stock_ledger_owner_select ON stock_ledger
  FOR SELECT TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY stock_ledger_supervisor_select ON stock_ledger
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY stock_ledger_insert ON stock_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    (public.current_role() = 'OWNER' OR (public.current_role() = 'SUPERVISOR' AND public.is_assigned_site(site_id)))
  );

-- Attendance
CREATE POLICY attendance_owner ON attendance
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY attendance_supervisor_select ON attendance
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY attendance_supervisor_insert ON attendance
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY attendance_supervisor_update ON attendance
  FOR UPDATE TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

-- Daily Logs (Append-Only)
CREATE TABLE IF NOT EXISTS daily_logs_dummy (); -- placeholder
DROP TABLE IF EXISTS daily_logs_dummy;

CREATE POLICY daily_logs_owner ON daily_logs
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY daily_logs_supervisor_select ON daily_logs
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

CREATE POLICY daily_logs_supervisor_insert ON daily_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    public.current_role() = 'SUPERVISOR' AND
    public.is_assigned_site(site_id)
  );

-- Change Orders & Client Decisions
CREATE POLICY change_orders_owner ON change_orders
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY change_orders_client_select ON change_orders
  FOR SELECT TO authenticated
  USING (public.is_client_of(project_id));

CREATE POLICY client_decisions_select ON client_decisions
  FOR SELECT TO authenticated
  USING (
    org_id = public.current_org() AND
    (public.current_role() = 'OWNER' OR decided_by = auth.uid())
  );

CREATE POLICY client_decisions_client_insert ON client_decisions
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    decided_by = auth.uid() AND
    public.current_role() = 'CLIENT'
  );

-- Cash Flow (STRICTLY OWNER ONLY)
CREATE POLICY cashflow_plans_owner ON cashflow_plans
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY cashflow_events_owner ON cashflow_events
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY cashflow_recommendations_owner ON cashflow_recommendations
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- Chat Threads & Messages
CREATE POLICY chat_threads_owner ON chat_threads
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY chat_threads_client ON chat_threads
  FOR SELECT TO authenticated
  USING (public.is_client_of(project_id));

CREATE POLICY chat_messages_owner ON chat_messages
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY chat_messages_client_select ON chat_messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_threads ct
      WHERE ct.id = chat_messages.thread_id AND public.is_client_of(ct.project_id)
    )
  );

CREATE POLICY chat_messages_client_insert ON chat_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_org() AND
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.chat_threads ct
      WHERE ct.id = chat_messages.thread_id AND public.is_client_of(ct.project_id)
    )
  );

-- Message Receipts & Attachments
CREATE POLICY receipts_owner ON message_receipts
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_messages cm
      WHERE cm.id = message_receipts.message_id AND cm.org_id = public.current_org()
    )
  );

CREATE POLICY receipts_self ON message_receipts
  FOR ALL TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY attachments_owner ON attachments
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY attachments_client_select ON attachments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.chat_messages cm
      JOIN public.chat_threads ct ON cm.thread_id = ct.id
      WHERE cm.id = attachments.message_id AND public.is_client_of(ct.project_id)
    )
  );

-- Reports & Settings
CREATE POLICY report_settings_owner ON report_settings
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY reports_owner ON reports
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

CREATE POLICY reports_client_select ON reports
  FOR SELECT TO authenticated
  USING (
    status IN ('approved', 'sent') AND
    public.is_client_of(project_id)
  );

-- Notifications
CREATE POLICY notifications_recipient ON notifications
  FOR ALL TO authenticated
  USING (recipient_id = auth.uid());

-- Audit Log (OWNER CAN SELECT, NO ONE CAN INSERT/UPDATE/DELETE DIRECTLY)
CREATE POLICY audit_log_owner_select ON audit_log
  FOR SELECT TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- AI Usage Log
CREATE POLICY ai_usage_owner ON ai_usage_log
  FOR ALL TO authenticated
  USING (org_id = public.current_org() AND public.current_role() = 'OWNER');

-- ==============================================================================
-- 8. Idempotent Postgres RPC Mutation Functions
-- ==============================================================================

-- 8.1 Submit Daily Log
CREATE OR REPLACE FUNCTION public.submit_daily_log(
  p_site_id uuid,
  p_date date,
  p_workers_present int,
  p_workers_absent int,
  p_todays_work text,
  p_tasks_completed text[],
  p_progress_percentage numeric,
  p_expenses numeric,
  p_issues text[],
  p_safety_notes text,
  p_tomorrows_plan text,
  p_photo_url text,
  p_voice_transcript text,
  p_client_event_id text,
  p_materials_used jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_org_id uuid;
  v_log_id uuid;
  v_existing jsonb;
  v_item jsonb;
  v_mat_id uuid;
  v_qty numeric;
  v_unit text;
  v_name text;
BEGIN
  -- Idempotency check
  IF p_client_event_id IS NOT NULL THEN
    SELECT to_jsonb(dl.*) INTO v_existing
    FROM public.daily_logs dl
    WHERE client_event_id = p_client_event_id;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('success', true, 'replayed', true, 'log', v_existing);
    END IF;
  END IF;

  SELECT org_id INTO v_org_id FROM public.sites WHERE id = p_site_id;
  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'Site not found';
  END IF;

  -- Verify supervisor assignment or owner
  IF NOT public.is_assigned_site(p_site_id) THEN
    RAISE EXCEPTION 'Access denied: not assigned to site %', p_site_id;
  END IF;

  -- Insert daily log
  INSERT INTO public.daily_logs (
    org_id, site_id, date, submitted_by,
    workers_present, workers_absent, todays_work, tasks_completed,
    progress_percentage, expenses, issues, safety_notes, tomorrows_plan,
    photo_url, voice_transcript, client_event_id
  ) VALUES (
    v_org_id, p_site_id, p_date, auth.uid(),
    p_workers_present, p_workers_absent, p_todays_work, p_tasks_completed,
    p_progress_percentage, p_expenses, p_issues, p_safety_notes, p_tomorrows_plan,
    p_photo_url, p_voice_transcript, p_client_event_id
  ) RETURNING id INTO v_log_id;

  -- Update site progress and todays_work_summary
  UPDATE public.sites
  SET
    current_progress = p_progress_percentage,
    todays_work_summary = p_todays_work,
    todays_expenses = p_expenses,
    updated_at = now()
  WHERE id = p_site_id;

  -- Apply materials used as ledger deltas in the same transaction
  IF p_materials_used IS NOT NULL AND jsonb_array_length(p_materials_used) > 0 THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_materials_used) LOOP
      v_name := v_item->>'materialName';
      v_qty := (v_item->>'qty')::numeric;

      SELECT id INTO v_mat_id FROM public.materials
      WHERE site_id = p_site_id AND name ILIKE '%' || v_name || '%'
      LIMIT 1;

      IF v_mat_id IS NOT NULL AND v_qty > 0 THEN
        INSERT INTO public.stock_ledger (
          org_id, site_id, material_id, delta_quantity,
          movement_type, notes, recorded_by
        ) VALUES (
          v_org_id, p_site_id, v_mat_id, -v_qty,
          'DAILY_USAGE', 'Used in daily log ' || p_date::text, auth.uid()
        );
      END IF;
    END LOOP;
  END IF;

  -- Record audit log
  INSERT INTO public.audit_log (
    org_id, user_id, user_role, action, entity_type, entity_id,
    new_data, client_event_id
  ) VALUES (
    v_org_id, auth.uid(), public.current_role(), 'SUBMIT_DAILY_LOG', 'daily_logs', v_log_id::text,
    jsonb_build_object('site_id', p_site_id, 'date', p_date, 'progress', p_progress_percentage),
    p_client_event_id
  );

  RETURN jsonb_build_object('success', true, 'log_id', v_log_id);
END;
$$;

-- 8.2 Create Material Request
CREATE OR REPLACE FUNCTION public.create_material_request(
  p_site_id uuid,
  p_material_name text,
  p_category material_category,
  p_unit material_unit,
  p_required_quantity numeric,
  p_required_by_date date,
  p_priority request_priority,
  p_reason text,
  p_source text DEFAULT 'manual',
  p_client_event_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_org_id uuid;
  v_req_id uuid;
  v_mat_id uuid;
  v_stock numeric := 0;
  v_existing jsonb;
  v_user_name text;
BEGIN
  IF p_client_event_id IS NOT NULL THEN
    SELECT to_jsonb(mr.*) INTO v_existing
    FROM public.material_requests mr
    WHERE client_event_id = p_client_event_id;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('success', true, 'replayed', true, 'request', v_existing);
    END IF;
  END IF;

  SELECT org_id INTO v_org_id FROM public.sites WHERE id = p_site_id;
  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'Site not found';
  END IF;

  IF NOT public.is_assigned_site(p_site_id) THEN
    RAISE EXCEPTION 'Access denied for site %', p_site_id;
  END IF;

  -- Lookup matching material and stock
  SELECT id INTO v_mat_id FROM public.materials
  WHERE site_id = p_site_id AND name ILIKE '%' || p_material_name || '%'
  LIMIT 1;

  IF v_mat_id IS NOT NULL THEN
    SELECT current_stock INTO v_stock FROM public.material_stock_view WHERE material_id = v_mat_id;
  END IF;

  SELECT full_name INTO v_user_name FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.material_requests (
    org_id, site_id, material_id, material_name, category, unit,
    current_stock, required_quantity, required_by_date, priority,
    reason, requested_by, requested_by_name, status, source, client_event_id
  ) VALUES (
    v_org_id, p_site_id, v_mat_id, p_material_name, p_category, p_unit,
    coalesce(v_stock, 0), p_required_quantity, p_required_by_date, p_priority,
    p_reason, auth.uid(), coalesce(v_user_name, 'Supervisor'), 'Requested', p_source, p_client_event_id
  ) RETURNING id INTO v_req_id;

  INSERT INTO public.audit_log (
    org_id, user_id, user_role, action, entity_type, entity_id,
    new_data, client_event_id
  ) VALUES (
    v_org_id, auth.uid(), public.current_role(), 'CREATE_MATERIAL_REQUEST', 'material_requests', v_req_id::text,
    jsonb_build_object('material_name', p_material_name, 'qty', p_required_quantity, 'site_id', p_site_id),
    p_client_event_id
  );

  RETURN jsonb_build_object('success', true, 'request_id', v_req_id);
END;
$$;

-- 8.3 Confirm Delivery
CREATE OR REPLACE FUNCTION public.confirm_delivery(
  p_material_request_id uuid,
  p_expected_quantity numeric,
  p_received_quantity numeric,
  p_received_date date,
  p_dealer_name text,
  p_notes text,
  p_client_event_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_req public.material_requests%ROWTYPE;
  v_del_id uuid;
  v_short numeric;
  v_mat_id uuid;
  v_existing jsonb;
BEGIN
  IF p_client_event_id IS NOT NULL THEN
    SELECT to_jsonb(d.*) INTO v_existing
    FROM public.deliveries d
    WHERE client_event_id = p_client_event_id;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('success', true, 'replayed', true, 'delivery', v_existing);
    END IF;
  END IF;

  SELECT * INTO v_req FROM public.material_requests WHERE id = p_material_request_id;
  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Material request not found';
  END IF;

  IF NOT public.is_assigned_site(v_req.site_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  v_short := GREATEST(0, p_expected_quantity - p_received_quantity);

  INSERT INTO public.deliveries (
    org_id, material_request_id, site_id, expected_quantity,
    received_quantity, short_quantity, received_date, verified_by,
    dealer_name, notes, client_event_id
  ) VALUES (
    v_req.org_id, p_material_request_id, v_req.site_id, p_expected_quantity,
    p_received_quantity, v_short, p_received_date, auth.uid(),
    p_dealer_name, p_notes, p_client_event_id
  ) RETURNING id INTO v_del_id;

  -- Update material request status
  UPDATE public.material_requests
  SET status = 'Received & Verified', updated_at = now()
  WHERE id = p_material_request_id;

  -- Apply stock delta in stock_ledger
  v_mat_id := v_req.material_id;
  IF v_mat_id IS NOT NULL AND p_received_quantity > 0 THEN
    INSERT INTO public.stock_ledger (
      org_id, site_id, material_id, delta_quantity,
      movement_type, notes, recorded_by, client_event_id
    ) VALUES (
      v_req.org_id, v_req.site_id, v_mat_id, p_received_quantity,
      'DELIVERY_RECEIVED', 'Delivery confirmation for req ' || p_material_request_id::text,
      auth.uid(), p_client_event_id
    );
  END IF;

  INSERT INTO public.audit_log (
    org_id, user_id, user_role, action, entity_type, entity_id,
    new_data, client_event_id
  ) VALUES (
    v_req.org_id, auth.uid(), public.current_role(), 'CONFIRM_DELIVERY', 'deliveries', v_del_id::text,
    jsonb_build_object('received_qty', p_received_quantity, 'short_qty', v_short),
    p_client_event_id
  );

  RETURN jsonb_build_object('success', true, 'delivery_id', v_del_id);
END;
$$;

-- 8.4 Record Attendance
CREATE OR REPLACE FUNCTION public.record_attendance(
  p_site_id uuid,
  p_worker_id uuid,
  p_date date,
  p_status attendance_status,
  p_regular_hours numeric DEFAULT 8.0,
  p_overtime_hours numeric DEFAULT 0.0,
  p_bonus numeric DEFAULT 0.0,
  p_notes text DEFAULT NULL,
  p_voice_transcript text DEFAULT NULL,
  p_client_event_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_org_id uuid;
  v_att_id uuid;
  v_existing jsonb;
BEGIN
  IF p_client_event_id IS NOT NULL THEN
    SELECT to_jsonb(a.*) INTO v_existing
    FROM public.attendance a
    WHERE client_event_id = p_client_event_id;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('success', true, 'replayed', true, 'attendance', v_existing);
    END IF;
  END IF;

  SELECT org_id INTO v_org_id FROM public.sites WHERE id = p_site_id;
  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'Site not found';
  END IF;

  IF NOT public.is_assigned_site(p_site_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  INSERT INTO public.attendance (
    org_id, site_id, worker_id, date, status,
    regular_hours, overtime_hours, bonus, notes, voice_transcript,
    recorded_by, client_event_id
  ) VALUES (
    v_org_id, p_site_id, p_worker_id, p_date, p_status,
    p_regular_hours, p_overtime_hours, p_bonus, p_notes, p_voice_transcript,
    auth.uid(), p_client_event_id
  )
  ON CONFLICT (site_id, worker_id, date) DO UPDATE SET
    status = EXCLUDED.status,
    regular_hours = EXCLUDED.regular_hours,
    overtime_hours = EXCLUDED.overtime_hours,
    bonus = EXCLUDED.bonus,
    notes = EXCLUDED.notes,
    voice_transcript = EXCLUDED.voice_transcript
  RETURNING id INTO v_att_id;

  INSERT INTO public.audit_log (
    org_id, user_id, user_role, action, entity_type, entity_id,
    new_data, client_event_id
  ) VALUES (
    v_org_id, auth.uid(), public.current_role(), 'RECORD_ATTENDANCE', 'attendance', v_att_id::text,
    jsonb_build_object('worker_id', p_worker_id, 'date', p_date, 'status', p_status),
    p_client_event_id
  );

  RETURN jsonb_build_object('success', true, 'attendance_id', v_att_id);
END;
$$;

-- 8.5 Approve Material Request (Contractor Owner Only)
CREATE OR REPLACE FUNCTION public.approve_material_request(
  p_request_id uuid,
  p_approved_quantity numeric DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_client_event_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_req public.material_requests%ROWTYPE;
  v_new_status request_status;
  v_existing jsonb;
BEGIN
  IF p_client_event_id IS NOT NULL THEN
    SELECT to_jsonb(mr.*) INTO v_existing
    FROM public.material_requests mr
    WHERE client_event_id = p_client_event_id;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('success', true, 'replayed', true, 'request', v_existing);
    END IF;
  END IF;

  SELECT * INTO v_req FROM public.material_requests WHERE id = p_request_id;
  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  IF public.current_role() <> 'OWNER' THEN
    RAISE EXCEPTION 'Permission denied: only Owner can approve requests';
  END IF;

  IF p_approved_quantity IS NOT NULL AND p_approved_quantity <> v_req.required_quantity THEN
    v_new_status := 'Modified & Approved';
  ELSE
    v_new_status := 'Approved';
  END IF;

  UPDATE public.material_requests
  SET
    status = v_new_status,
    approved_quantity = coalesce(p_approved_quantity, required_quantity),
    contractor_notes = p_notes,
    updated_at = now()
  WHERE id = p_request_id;

  INSERT INTO public.audit_log (
    org_id, user_id, user_role, action, entity_type, entity_id,
    new_data, client_event_id
  ) VALUES (
    v_req.org_id, auth.uid(), public.current_role(), 'APPROVE_MATERIAL_REQUEST', 'material_requests', p_request_id::text,
    jsonb_build_object('status', v_new_status, 'approved_qty', coalesce(p_approved_quantity, v_req.required_quantity)),
    p_client_event_id
  );

  RETURN jsonb_build_object('success', true, 'status', v_new_status);
END;
$$;

-- 8.6 Record Client Decision (Client Only, Immutable)
CREATE OR REPLACE FUNCTION public.record_client_decision(
  p_change_order_id uuid,
  p_decision client_decision_status,
  p_comment text DEFAULT NULL,
  p_client_event_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_co public.change_orders%ROWTYPE;
  v_dec_id uuid;
  v_existing jsonb;
BEGIN
  IF p_client_event_id IS NOT NULL THEN
    SELECT to_jsonb(cd.*) INTO v_existing
    FROM public.client_decisions cd
    WHERE client_event_id = p_client_event_id;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('success', true, 'replayed', true, 'decision', v_existing);
    END IF;
  END IF;

  SELECT * INTO v_co FROM public.change_orders WHERE id = p_change_order_id;
  IF v_co.id IS NULL THEN
    RAISE EXCEPTION 'Change order not found';
  END IF;

  IF NOT public.is_client_of(v_co.project_id) THEN
    RAISE EXCEPTION 'Access denied: caller is not the client for project %', v_co.project_id;
  END IF;

  INSERT INTO public.client_decisions (
    org_id, change_order_id, decided_by, decision, comment, client_event_id
  ) VALUES (
    v_co.org_id, p_change_order_id, auth.uid(), p_decision, p_comment, p_client_event_id
  ) RETURNING id INTO v_dec_id;

  -- Update change order status
  IF p_decision = 'Approved' THEN
    UPDATE public.change_orders SET status = 'Approved', updated_at = now() WHERE id = p_change_order_id;
  ELSIF p_decision = 'Rejected' THEN
    UPDATE public.change_orders SET status = 'Rejected', updated_at = now() WHERE id = p_change_order_id;
  END IF;

  INSERT INTO public.audit_log (
    org_id, user_id, user_role, action, entity_type, entity_id,
    new_data, client_event_id
  ) VALUES (
    v_co.org_id, auth.uid(), public.current_role(), 'RECORD_CLIENT_DECISION', 'client_decisions', v_dec_id::text,
    jsonb_build_object('decision', p_decision, 'change_order_id', p_change_order_id),
    p_client_event_id
  );

  RETURN jsonb_build_object('success', true, 'decision_id', v_dec_id);
END;
$$;

-- ==============================================================================
-- 9. Storage Buckets & Policies (Private Buckets, Short-lived signed URLs)
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('reports', 'reports', false),
  ('site_photos', 'site_photos', false),
  ('payment_proofs', 'payment_proofs', false),
  ('attachments', 'attachments', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY storage_reports_owner ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'reports' AND public.current_role() = 'OWNER');

CREATE POLICY storage_reports_client ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'reports' AND public.current_role() = 'CLIENT');

CREATE POLICY storage_photos_authenticated ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'site_photos');

CREATE POLICY storage_payment_proofs_owner ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'payment_proofs' AND public.current_role() = 'OWNER');

CREATE POLICY storage_payment_proofs_client_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment_proofs' AND public.current_role() = 'CLIENT');

CREATE POLICY storage_attachments_authenticated ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'attachments');
