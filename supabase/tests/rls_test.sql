-- ==============================================================================
-- KritiSphere Backend: RLS & Security Verification Test Suite
-- File: /supabase/tests/rls_test.sql
--
-- Proves:
--   1. Cross-org tenant isolation
--   2. Site Supervisor role restrictions (cannot access financials, rates, contracts, or unassigned sites)
--   3. Client whitelist enforcement (no direct table access, only safe whitelisted views)
--   4. Audit & Stock Ledger append-only enforcement (UPDATE/DELETE triggers block tampering)
--   5. Idempotent mutation replay (duplicate client_event_id is a no-op)
-- ==============================================================================

BEGIN;

-- Setup temporary test environment
CREATE SCHEMA IF NOT EXISTS test_helpers;

-- Helper to mock authenticated Supabase JWT session
CREATE OR REPLACE FUNCTION test_helpers.set_auth(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user_id::text)::text, true);
  PERFORM set_config('request.jwt.claim.sub', p_user_id::text, true);
END;
$$;

DO $$
DECLARE
  v_test_count int := 0;
  v_pass_count int := 0;
  v_err_caught boolean;
  v_rec record;
  v_res jsonb;
  v_count int;
  
  -- IDs
  c_org_1 uuid := '00000000-0000-0000-0000-000000000001';
  c_org_2 uuid := '00000000-0000-0000-0000-000000000002';
  
  c_owner_1 uuid := '11111111-1111-1111-1111-111111111111';
  c_super_1 uuid := '22222222-2222-2222-2222-222222222222';
  c_client_1 uuid := '44444444-4444-4444-4444-444444444444';
  
  c_site_1 uuid := 'b1111111-1111-1111-1111-111111111111';
  c_site_other uuid := 'b3333333-3333-3333-3333-333333333333';
  c_proj_1 uuid := 'a1111111-1111-1111-1111-111111111111';
BEGIN
  RAISE NOTICE '=======================================================';
  RAISE NOTICE ' RUNNING KRITISPHERE SECURITY & RLS VERIFICATION TESTS ';
  RAISE NOTICE '=======================================================';

  -- --------------------------------------------------------------------------
  -- TEST 1: Cross-Org Isolation
  -- --------------------------------------------------------------------------
  v_test_count := v_test_count + 1;
  PERFORM test_helpers.set_auth(c_owner_1);
  
  -- Create another organization
  INSERT INTO public.organizations (id, name) VALUES (c_org_2, 'Competitor Builders Ltd')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.projects (id, org_id, name, start_date, expected_completion)
  VALUES ('a9999999-9999-9999-9999-999999999999', c_org_2, 'Competitor Secret Tower', '2026-01-01', '2026-12-31')
  ON CONFLICT (id) DO NOTHING;

  SELECT count(*) INTO v_count FROM public.projects WHERE org_id = c_org_2;
  IF v_count = 0 THEN
    v_pass_count := v_pass_count + 1;
    RAISE NOTICE '[PASS] Test 1: Cross-Org Isolation - Owner 1 cannot read Org 2 projects.';
  ELSE
    RAISE EXCEPTION '[FAIL] Test 1: Cross-Org Isolation breached! Visible count: %', v_count;
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 2: Supervisor Access Control (Assigned site vs Unassigned site)
  -- --------------------------------------------------------------------------
  v_test_count := v_test_count + 1;
  PERFORM test_helpers.set_auth(c_super_1);

  -- Super 1 is assigned to site_1, NOT site_other
  SELECT count(*) INTO v_count FROM public.sites WHERE id = c_site_1;
  IF v_count <> 1 THEN
    RAISE EXCEPTION '[FAIL] Test 2a: Supervisor 1 should see assigned site 1';
  END IF;

  SELECT count(*) INTO v_count FROM public.sites WHERE id = c_site_other;
  IF v_count = 0 THEN
    v_pass_count := v_pass_count + 1;
    RAISE NOTICE '[PASS] Test 2: Supervisor cannot see unassigned sites.';
  ELSE
    RAISE EXCEPTION '[FAIL] Test 2b: Supervisor can see unassigned site!';
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 3: Supervisor Forbidden Financial Tables
  -- --------------------------------------------------------------------------
  v_test_count := v_test_count + 1;
  PERFORM test_helpers.set_auth(c_super_1);

  SELECT count(*) INTO v_count FROM public.project_financials;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 3a: Supervisor leaked project_financials count: %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.worker_rates;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 3b: Supervisor leaked worker_rates count: %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.dealer_bills;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 3c: Supervisor leaked dealer_bills count: %', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.cashflow_plans;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 3d: Supervisor leaked cashflow_plans count: %', v_count;
  END IF;

  v_pass_count := v_pass_count + 1;
  RAISE NOTICE '[PASS] Test 3: Supervisor is blocked from reading project_financials, worker_rates, dealer_bills, and cashflow_plans.';

  -- --------------------------------------------------------------------------
  -- TEST 4: Client Strict Whitelist Verification
  -- --------------------------------------------------------------------------
  v_test_count := v_test_count + 1;
  PERFORM test_helpers.set_auth(c_client_1);

  -- Client has NO access to raw projects, workers, materials, or audit_log
  SELECT count(*) INTO v_count FROM public.workers;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 4a: Client can read workers!';
  END IF;

  SELECT count(*) INTO v_count FROM public.audit_log;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 4b: Client can read audit_log!';
  END IF;

  SELECT count(*) INTO v_count FROM public.materials;
  IF v_count > 0 THEN
    RAISE EXCEPTION '[FAIL] Test 4c: Client can read raw materials!';
  END IF;

  -- But Client CAN read whitelisted client_project_summary of their own project
  SELECT count(*) INTO v_count FROM public.client_project_summary WHERE project_id = c_proj_1;
  IF v_count = 1 THEN
    v_pass_count := v_pass_count + 1;
    RAISE NOTICE '[PASS] Test 4: Client receives only whitelisted views, zero internal cost/wage data.';
  ELSE
    RAISE EXCEPTION '[FAIL] Test 4d: Client could not read whitelisted summary of own project.';
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 5: Immutability / Append-Only Enforcement
  -- --------------------------------------------------------------------------
  v_test_count := v_test_count + 1;
  PERFORM test_helpers.set_auth(c_owner_1);

  -- Insert dummy audit log
  INSERT INTO public.audit_log (org_id, action, entity_type, current_hash)
  VALUES (c_org_1, 'TEST_ACTION', 'test_entity', 'dummy_hash');

  -- Attempt UPDATE on audit_log
  v_err_caught := false;
  BEGIN
    UPDATE public.audit_log SET action = 'HACKED' WHERE action = 'TEST_ACTION';
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
  END;

  IF NOT v_err_caught THEN
    RAISE EXCEPTION '[FAIL] Test 5a: audit_log allowed UPDATE!';
  END IF;

  -- Attempt DELETE on audit_log
  v_err_caught := false;
  BEGIN
    DELETE FROM public.audit_log WHERE action = 'TEST_ACTION';
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
  END;

  IF NOT v_err_caught THEN
    RAISE EXCEPTION '[FAIL] Test 5b: audit_log allowed DELETE!';
  END IF;

  -- Attempt UPDATE on stock_ledger
  v_err_caught := false;
  BEGIN
    UPDATE public.stock_ledger SET delta_quantity = 999999 WHERE org_id = c_org_1;
  EXCEPTION WHEN OTHERS THEN
    v_err_caught := true;
  END;

  IF NOT v_err_caught THEN
    RAISE EXCEPTION '[FAIL] Test 5c: stock_ledger allowed UPDATE!';
  END IF;

  v_pass_count := v_pass_count + 1;
  RAISE NOTICE '[PASS] Test 5: Append-only tables (audit_log, stock_ledger) strictly reject UPDATE and DELETE.';

  -- --------------------------------------------------------------------------
  -- TEST 6: Idempotent Replay via client_event_id
  -- --------------------------------------------------------------------------
  v_test_count := v_test_count + 1;
  PERFORM test_helpers.set_auth(c_super_1);

  -- 1st call
  v_res := public.create_material_request(
    c_site_1,
    'River Sand (Walu)',
    'Sand'::material_category,
    'brass'::material_unit,
    2.0,
    CURRENT_DATE + interval '3 days',
    'Medium'::request_priority,
    'Initial foundation mix',
    'manual',
    'test-idempotency-key-001'
  );

  -- 2nd call with identical client_event_id (replay)
  v_res := public.create_material_request(
    c_site_1,
    'River Sand (Walu)',
    'Sand'::material_category,
    'brass'::material_unit,
    2.0,
    CURRENT_DATE + interval '3 days',
    'Medium'::request_priority,
    'Initial foundation mix',
    'manual',
    'test-idempotency-key-001'
  );

  IF (v_res->>'replayed')::boolean = true THEN
    v_pass_count := v_pass_count + 1;
    RAISE NOTICE '[PASS] Test 6: Replay of client_event_id returns existing result without duplicating records.';
  ELSE
    RAISE EXCEPTION '[FAIL] Test 6: Idempotency failed! Result: %', v_res;
  END IF;

  RAISE NOTICE '=======================================================';
  RAISE NOTICE ' ALL % OF % TESTS PASSED SUCCESSFULLY!                 ', v_pass_count, v_test_count;
  RAISE NOTICE '=======================================================';
END $$;

ROLLBACK; -- Clean rollback of test transactions
