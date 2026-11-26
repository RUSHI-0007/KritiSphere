-- ==============================================================================
-- KritiSphere Backend: Seed Demo Data
-- File: /supabase/seed.sql
-- Ports initialData.ts & default users into PostgreSQL
-- ==============================================================================

-- Clean slate for seed
TRUNCATE TABLE
  public.ai_usage_log,
  public.audit_log,
  public.notifications,
  public.reports,
  public.report_settings,
  public.attachments,
  public.message_receipts,
  public.chat_messages,
  public.chat_threads,
  public.cashflow_recommendations,
  public.cashflow_events,
  public.cashflow_plans,
  public.client_decisions,
  public.change_orders,
  public.daily_logs,
  public.attendance,
  public.stock_ledger,
  public.deliveries,
  public.material_requests,
  public.materials,
  public.overhead_items,
  public.subcontractor_payments,
  public.advances,
  public.wage_payments,
  public.wage_periods,
  public.expenses,
  public.dealer_bills,
  public.dealers,
  public.payment_milestones,
  public.contract_acknowledgements,
  public.contract_versions,
  public.contracts,
  public.estimate_scenarios,
  public.estimates,
  public.phases,
  public.site_assignments,
  public.sites,
  public.project_financials,
  public.projects,
  public.clients,
  public.worker_rates,
  public.workers,
  public.invites,
  public.profiles,
  public.organizations
CASCADE;

-- 1. Create Organization
INSERT INTO public.organizations (id, name, contact_email, contact_phone)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Omkar Infrastructure & Builders',
  'omkar@krtisphere.com',
  '+91 99234 55667'
);

-- 2. Mock auth.users (if running locally or testing)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    INSERT INTO auth.users (id, email, raw_user_meta_data)
    VALUES
      ('11111111-1111-1111-1111-111111111111', 'omkar@krtisphere.com', '{"full_name": "Omkar Contractor"}'::jsonb),
      ('22222222-2222-2222-2222-222222222222', 'rushi.khalate@krtisphere.com', '{"full_name": "Rushi Khalate"}'::jsonb),
      ('33333333-3333-3333-3333-333333333333', 'padmakar@krtisphere.com', '{"full_name": "Padmakar Supervisor"}'::jsonb),
      ('44444444-4444-4444-4444-444444444444', 'ramesh.chavan@gmail.com', '{"full_name": "Ramesh Chavan"}'::jsonb)
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- 3. Profiles
INSERT INTO public.profiles (id, org_id, role, full_name, phone, language)
VALUES
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'OWNER', 'Omkar Contractor', '+91 99234 55667', 'en'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'SUPERVISOR', 'Rushi Khalate', '+91 97654 11223', 'mr'),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', 'SUPERVISOR', 'Padmakar Supervisor', '+91 98811 44332', 'hi'),
  ('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000001', 'CLIENT', 'Ramesh Chavan', '+91 98220 12345', 'en')
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

-- 4. Clients
INSERT INTO public.clients (id, org_id, user_id, name, phone, email, address)
VALUES
  ('c1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 'Ramesh Chavan', '+91 98220 12345', 'ramesh.chavan@gmail.com', 'Flat 402, Shanti Heights, Kothrud, Pune - 411038'),
  ('c2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', NULL, 'Sunita Patil', '+91 98901 67890', 'sunita.patil@patilenterprises.com', 'Plot 88, Katraj-Kondhwa Road, Katraj, Pune - 411046');

-- 5. Projects
INSERT INTO public.projects (id, org_id, client_id, name, address, start_date, expected_completion, status)
VALUES
  ('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'c1111111-1111-1111-1111-111111111111', 'Shanti Heights Residential Interior & Civil', 'Near Vanaz Metro Station, Kothrud, Pune', '2026-08-01', '2026-11-30', 'In Progress'),
  ('a2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'c2222222-2222-2222-2222-222222222222', 'Patil Commercial Complex', 'Plot 88, Katraj-Kondhwa Road, Katraj, Pune', '2026-07-15', '2027-01-31', 'In Progress');

-- Project Financials (OWNER ONLY)
INSERT INTO public.project_financials (id, org_id, project_id, contract_value, budget, actual_cost, projected_final_cost, margin_pct)
VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', 1250000.00, 1100000.00, 850000.00, 1145000.00, 8.40),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'a2222222-2222-2222-2222-222222222222', 4500000.00, 3900000.00, 2200000.00, 4150000.00, 7.78);

-- 6. Sites
INSERT INTO public.sites (id, org_id, project_id, name, address, phase, current_progress, start_date, expected_completion, todays_expenses, todays_work_summary)
VALUES
  ('b1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', 'Kothrud Site A1 - Main Structure & Brickwork', 'Shanti Heights, Near Vanaz Metro Station, Kothrud, Pune', 'Brickwork', 68.0, '2026-08-01', '2026-11-15', 2400.00, 'Completed 2nd floor exterior brickwork. Started plastering preparation on West wall.'),
  ('b2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111', 'Kothrud Site A2 - Interior & Plumbing Work', 'Shanti Heights Flat 402, Kothrud, Pune', 'Plumbing', 42.0, '2026-09-10', '2026-11-30', 1100.00, 'Supreme CPVC line pressure testing passed for Bathroom 1. Concealed wiring in progress.'),
  ('b3333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', 'a2222222-2222-2222-2222-222222222222', 'Katraj Commercial Tower - Civil Framework', 'Plot 88, Katraj-Kondhwa Road, Katraj, Pune', 'Structure', 55.0, '2026-07-15', '2027-01-31', 4800.00, 'Ground floor columns de-shuttering completed. Column curing underway.');

-- Site Assignments (Supervisor mapping)
INSERT INTO public.site_assignments (org_id, site_id, supervisor_id)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'), -- Rushi -> Site A1
  ('00000000-0000-0000-0000-000000000001', 'b2222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333'), -- Padmakar -> Site A2
  ('00000000-0000-0000-0000-000000000001', 'b3333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333'); -- Padmakar -> Katraj

-- 7. Workers & Rates
INSERT INTO public.workers (id, org_id, name, trade, phone)
VALUES
  ('w1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Baburao Shinde', 'Mason', '+91 98501 23456'),
  ('w2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'Santosh Pawar', 'Mason', '+91 98502 34567'),
  ('w3333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', 'Ganesh Jadhav', 'General Labour', '+91 98503 45678'),
  ('w4444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000001', 'Mahesh More', 'Plumber', '+91 98505 67890'),
  ('w5555555-5555-5555-5555-555555555555', '00000000-0000-0000-0000-000000000001', 'Prakash Gaikwad', 'Electrician', '+91 98506 78901');

INSERT INTO public.worker_rates (org_id, worker_id, daily_wage, overtime_rate, payment_type)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'w1111111-1111-1111-1111-111111111111', 850.00, 110.00, 'Daily'),
  ('00000000-0000-0000-0000-000000000001', 'w2222222-2222-2222-2222-222222222222', 850.00, 110.00, 'Daily'),
  ('00000000-0000-0000-0000-000000000001', 'w3333333-3333-3333-3333-333333333333', 600.00, 75.00, 'Daily'),
  ('00000000-0000-0000-0000-000000000001', 'w4444444-4444-4444-4444-444444444444', 900.00, 120.00, 'Daily'),
  ('00000000-0000-0000-0000-000000000001', 'w5555555-5555-5555-5555-555555555555', 900.00, 120.00, 'Daily');

-- 8. Dealers & Bills
INSERT INTO public.dealers (id, org_id, name, contact_person, phone, address, payment_status)
VALUES
  ('d1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'Shree Balaji Building Materials', 'Sanjay Oswal', '+91 94220 55443', 'Near Vanaz Corner, Paud Road, Kothrud, Pune', 'Pending'),
  ('d2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'Pune Steel & TMT Traders', 'Vijay Agarwal', '+91 98221 66778', 'Timber Market, Bhavani Peth, Pune', 'Pending');

INSERT INTO public.dealer_bills (org_id, dealer_id, bill_number, amount, bill_date, due_date, status)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'd1111111-1111-1111-1111-111111111111', 'SBBM-2026-088', 84000.00, '2026-10-01', '2026-10-18', 'Pending'),
  ('00000000-0000-0000-0000-000000000001', 'd2222222-2222-2222-2222-222222222222', 'PST-9912', 156000.00, '2026-09-28', '2026-10-25', 'Pending');

-- 9. Materials & Stock Ledger
INSERT INTO public.materials (id, org_id, site_id, name, category, unit, quantity_planned, current_rate, purchase_rate, reorder_level, dealer_id)
VALUES
  ('m1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'UltraTech 53 Grade Cement', 'Cement', 'bags', 500.0, 420.00, 395.00, 80.0, 'd1111111-1111-1111-1111-111111111111'),
  ('m2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'River Sand (Walu)', 'Sand', 'brass', 15.0, 7200.00, 6800.00, 3.0, 'd1111111-1111-1111-1111-111111111111'),
  ('m3333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'Red Clay Bricks', 'Bricks', 'pieces', 10000.0, 9.50, 9.00, 1500.0, 'd1111111-1111-1111-1111-111111111111');

-- Stock ledger deltas to build balances (e.g. 60 bags cement, 4 brass sand, 1200 bricks)
INSERT INTO public.stock_ledger (org_id, site_id, material_id, delta_quantity, movement_type, notes)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 200.0, 'DELIVERY_RECEIVED', 'Initial bulk delivery'),
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', -140.0, 'DAILY_USAGE', 'Usage to date'),
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 10.0, 'DELIVERY_RECEIVED', 'Initial delivery'),
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', -6.0, 'DAILY_USAGE', 'Civil foundation & plaster'),
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'm3333333-3333-3333-3333-333333333333', 5000.0, 'DELIVERY_RECEIVED', 'Truck load 1'),
  ('00000000-0000-0000-0000-000000000001', 'b1111111-1111-1111-1111-111111111111', 'm3333333-3333-3333-3333-333333333333', -3800.0, 'DAILY_USAGE', 'Exterior brickwork');

-- 10. Material Requests
INSERT INTO public.material_requests (
  id, org_id, site_id, material_id, material_name, category, unit,
  current_stock, required_quantity, required_by_date, priority,
  reason, requested_by, requested_by_name, status, source
) VALUES (
  'r1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001',
  'b1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111',
  'UltraTech 53 Grade Cement', 'Cement', 'bags', 60.0, 100.0,
  CURRENT_DATE + interval '2 days', 'High',
  'Current stock critical (60 bags left). External plastering begins on Monday.',
  '22222222-2222-2222-2222-222222222222', 'Rushi Khalate', 'Requested', 'voice'
);

-- 11. Contracts, Versions & Payment Milestones
INSERT INTO public.contracts (
  id, org_id, project_id, client_id, contract_value, gst_rate, retention_pct,
  change_order_rule, defect_liability_months, validity_date
) VALUES (
  'ct111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111',
  1250000.00, 18.00, 5.00,
  'All additions or alterations require written client approval before site execution.',
  12, '2026-11-30'
);

INSERT INTO public.contract_versions (
  id, org_id, contract_id, version_number, terms_summary, changes_summary, created_by
) VALUES (
  gen_random_uuid(), '00000000-0000-0000-0000-000000000001',
  'ct111111-1111-1111-1111-111111111111', 1,
  'Standard residential turnkey civil and interior contract with 5 stage payment milestones.',
  'Initial agreed contract specification.', '11111111-1111-1111-1111-111111111111'
);

INSERT INTO public.payment_milestones (
  id, org_id, contract_id, project_id, name, amount, percentage,
  trigger_type, trigger_value, due_date, status, received_amount, received_at
) VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'ct111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Advance Booking & Mobilization', 250000.00, 20.0, 'date', '2026-08-01', '2026-08-05', 'received', 250000.00, '2026-08-04T11:00:00Z'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'ct111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Foundation & Structure Completion', 350000.00, 28.0, 'phase_complete', 'Structure', '2026-09-15', 'received', 350000.00, '2026-09-17T15:30:00Z'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'ct111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Brickwork & Concealed Piping Stage', 250000.00, 20.0, 'progress_pct', '65', CURRENT_DATE + interval '4 days', 'due', 0.00, NULL),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'ct111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Flooring & Painting Completion', 250000.00, 20.0, 'phase_complete', 'Painting', '2026-11-15', 'planned', 0.00, NULL),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'ct111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Final Handover & Retention', 150000.00, 12.0, 'phase_complete', 'Completed', '2026-11-30', 'planned', 0.00, NULL);

-- 12. Change Orders & Decisions
INSERT INTO public.change_orders (
  id, org_id, project_id, requested_by, description, estimated_cost,
  estimated_days, status, contractor_notes
) VALUES (
  'co111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111', 'Ramesh Chavan (Client)',
  'Requested additional false ceiling design with LED strip channels in main living area.',
  35000.00, 3, 'Approved', 'Approved by Contractor Omkar. Added 3 days to interior completion timeline.'
);

INSERT INTO public.client_decisions (
  org_id, change_order_id, decided_by, decision, comment
) VALUES (
  '00000000-0000-0000-0000-000000000001', 'co111111-1111-1111-1111-111111111111',
  '44444444-4444-4444-4444-444444444444', 'Approved',
  'Confirmed via in-app chat. Proceed with ceiling materials.'
);

-- 13. Cash Flow Opening Plan & Overheads
INSERT INTO public.cashflow_plans (
  id, org_id, plan_name, opening_balance, snapshot_date, min_balance, runway_days
) VALUES (
  'cf111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001',
  'Q4 2026 Operational Cash Plan', 380000.00, CURRENT_DATE, 42000.00, 28
);

INSERT INTO public.overhead_items (
  org_id, title, amount, recurrence, next_due_date, is_active
) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Site Office & Store Rental (Kothrud)', 25000.00, 'Monthly', '2026-11-01', true),
  ('00000000-0000-0000-0000-000000000001', 'Concrete Mixer & Hoist Rental', 18000.00, 'Monthly', '2026-10-25', true);

-- 14. Client Room: Chat Threads & Messages
INSERT INTO public.chat_threads (id, org_id, project_id, title)
VALUES (
  'th111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001',
  'a1111111-1111-1111-1111-111111111111', 'Shanti Heights - Owner & Client Room'
);

INSERT INTO public.chat_messages (
  id, org_id, thread_id, sender_id, sender_role, sender_name,
  message_type, content, created_at
) VALUES
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'th111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'OWNER', 'Omkar Contractor', 'TEXT', 'Namaste Rameshji! Welcome to your project room on KritiSphere. All progress reports, photos, and payment milestone notices will be shared here directly.', now() - interval '5 days'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'th111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'CLIENT', 'Ramesh Chavan', 'TEXT', 'Dhanyawad Omkarji. The brickwork progress looks good so far. Can you please share the plumbing update by Friday?', now() - interval '4 days'),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'th111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'OWNER', 'Omkar Contractor', 'CHANGE_ORDER', 'Change Order #1: Living room false ceiling design with LED strip channels. Additional cost: ₹35,000, 3 days duration impact.', now() - interval '3 days');

-- 15. Report Settings
INSERT INTO public.report_settings (
  org_id, project_id, scheduled_weekday, scheduled_time, timezone, language, auto_send
) VALUES (
  '00000000-0000-0000-0000-000000000001', 'a1111111-1111-1111-1111-111111111111',
  5, '17:00:00', 'Asia/Kolkata', 'en', false
);
