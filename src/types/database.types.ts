/**
-- KritiSphere Supabase Database TypeScript Definitions
-- Automatically mapped to /supabase/migrations/20261010000000_initial_schema.sql
*/

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'OWNER' | 'SUPERVISOR' | 'CLIENT';
export type SitePhase =
  | 'Planning'
  | 'Foundation'
  | 'Structure'
  | 'Brickwork'
  | 'Plastering'
  | 'Plumbing'
  | 'Electrical'
  | 'Flooring'
  | 'Painting'
  | 'Finishing'
  | 'Completed';

export type MaterialCategory =
  | 'Cement'
  | 'Steel'
  | 'Sand'
  | 'Aggregate'
  | 'Bricks'
  | 'Blocks'
  | 'Tiles'
  | 'Paint'
  | 'Electrical'
  | 'Plumbing'
  | 'Wood'
  | 'Hardware'
  | 'Glass'
  | 'Flooring'
  | 'Fixtures'
  | 'Other';

export type MaterialUnit =
  | 'bags'
  | 'kg'
  | 'tons'
  | 'cubic feet'
  | 'cubic meter'
  | 'pieces'
  | 'liters'
  | 'boxes'
  | 'sq.ft'
  | 'running feet'
  | 'brass';

export type RequestPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type RequestStatus =
  | 'Draft'
  | 'Submitted'
  | 'Pending Review'
  | 'Requested'
  | 'Approved'
  | 'Modified'
  | 'Modified & Approved'
  | 'Rejected'
  | 'Procurement'
  | 'Ordered'
  | 'Awaiting Delivery Confirmation'
  | 'Delivered'
  | 'Received & Verified';

export type AttendanceStatus = 'Present' | 'Absent' | 'Half Day' | 'Leave';
export type MilestoneStatus = 'planned' | 'invoiced' | 'due' | 'received' | 'overdue';
export type MilestoneTriggerType = 'date' | 'phase_complete' | 'progress_pct';
export type DealerBillStatus = 'Pending' | 'Partial' | 'Paid' | 'Overdue';
export type ChangeOrderStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
export type ClientDecisionStatus = 'Approved' | 'Rejected' | 'Pending';
export type CashflowRecStatus = 'proposed' | 'accepted' | 'dismissed';
export type ChatMessageType =
  | 'TEXT'
  | 'REPORT'
  | 'PHOTO_BATCH'
  | 'PAYMENT_REQUEST'
  | 'CHANGE_ORDER'
  | 'CONTRACT_ACK'
  | 'SYSTEM';
export type ReportStatus = 'draft' | 'approved' | 'sent';
export type NotificationType = 'INFO' | 'WARNING' | 'ACTION_REQUIRED';
export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'revoked';

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          contact_email: string | null;
          contact_phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          org_id: string | null;
          role: UserRole;
          full_name: string;
          phone: string | null;
          language: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          org_id?: string | null;
          role: UserRole;
          full_name: string;
          phone?: string | null;
          language?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string | null;
          role?: UserRole;
          full_name?: string;
          phone?: string | null;
          language?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      invites: {
        Row: {
          id: string;
          org_id: string;
          role: UserRole;
          token: string;
          email: string | null;
          phone: string | null;
          site_id: string | null;
          project_id: string | null;
          expires_at: string;
          status: InviteStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          role: UserRole;
          token: string;
          email?: string | null;
          phone?: string | null;
          site_id?: string | null;
          project_id?: string | null;
          expires_at: string;
          status?: InviteStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          role?: UserRole;
          token?: string;
          email?: string | null;
          phone?: string | null;
          site_id?: string | null;
          project_id?: string | null;
          expires_at?: string;
          status?: InviteStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      workers: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          trade: string;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          trade: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          trade?: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      worker_rates: {
        Row: {
          id: string;
          org_id: string;
          worker_id: string;
          daily_wage: number;
          overtime_rate: number;
          payment_type: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          worker_id: string;
          daily_wage: number;
          overtime_rate?: number;
          payment_type?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          worker_id?: string;
          daily_wage?: number;
          overtime_rate?: number;
          payment_type?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      clients: {
        Row: {
          id: string;
          org_id: string;
          user_id: string | null;
          name: string;
          phone: string;
          email: string | null;
          address: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id?: string | null;
          name: string;
          phone: string;
          email?: string | null;
          address?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string | null;
          name?: string;
          phone?: string;
          email?: string | null;
          address?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      projects: {
        Row: {
          id: string;
          org_id: string;
          client_id: string | null;
          name: string;
          address: string | null;
          start_date: string;
          expected_completion: string;
          actual_completion: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          client_id?: string | null;
          name: string;
          address?: string | null;
          start_date: string;
          expected_completion: string;
          actual_completion?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          client_id?: string | null;
          name?: string;
          address?: string | null;
          start_date?: string;
          expected_completion?: string;
          actual_completion?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      project_financials: {
        Row: {
          id: string;
          org_id: string;
          project_id: string;
          contract_value: number;
          budget: number;
          actual_cost: number;
          projected_final_cost: number;
          margin_pct: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id: string;
          contract_value: number;
          budget: number;
          actual_cost?: number;
          projected_final_cost?: number;
          margin_pct?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string;
          contract_value?: number;
          budget?: number;
          actual_cost?: number;
          projected_final_cost?: number;
          margin_pct?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      sites: {
        Row: {
          id: string;
          org_id: string;
          project_id: string;
          name: string;
          address: string | null;
          phase: SitePhase;
          current_progress: number;
          start_date: string | null;
          expected_completion: string | null;
          todays_expenses: number;
          todays_work_summary: string | null;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id: string;
          name: string;
          address?: string | null;
          phase?: SitePhase;
          current_progress?: number;
          start_date?: string | null;
          expected_completion?: string | null;
          todays_expenses?: number;
          todays_work_summary?: string | null;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string;
          name?: string;
          address?: string | null;
          phase?: SitePhase;
          current_progress?: number;
          start_date?: string | null;
          expected_completion?: string | null;
          todays_expenses?: number;
          todays_work_summary?: string | null;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      site_assignments: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          supervisor_id: string;
          assigned_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          site_id: string;
          supervisor_id: string;
          assigned_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          site_id?: string;
          supervisor_id?: string;
          assigned_at?: string;
        };
      };
      contracts: {
        Row: {
          id: string;
          org_id: string;
          project_id: string;
          client_id: string;
          contract_value: number;
          gst_rate: number;
          retention_pct: number;
          change_order_rule: string | null;
          defect_liability_months: number;
          validity_date: string | null;
          current_version: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id: string;
          client_id: string;
          contract_value: number;
          gst_rate?: number;
          retention_pct?: number;
          change_order_rule?: string | null;
          defect_liability_months?: number;
          validity_date?: string | null;
          current_version?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string;
          client_id?: string;
          contract_value?: number;
          gst_rate?: number;
          retention_pct?: number;
          change_order_rule?: string | null;
          defect_liability_months?: number;
          validity_date?: string | null;
          current_version?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      contract_versions: {
        Row: {
          id: string;
          org_id: string;
          contract_id: string;
          version_number: number;
          terms_summary: string;
          scope_details: string | null;
          pdf_url: string | null;
          changes_summary: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          contract_id: string;
          version_number: number;
          terms_summary: string;
          scope_details?: string | null;
          pdf_url?: string | null;
          changes_summary?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          contract_id?: string;
          version_number?: number;
          terms_summary?: string;
          scope_details?: string | null;
          pdf_url?: string | null;
          changes_summary?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      payment_milestones: {
        Row: {
          id: string;
          org_id: string;
          contract_id: string;
          project_id: string;
          name: string;
          amount: number;
          percentage: number | null;
          trigger_type: MilestoneTriggerType;
          trigger_value: string | null;
          due_date: string;
          status: MilestoneStatus;
          received_amount: number;
          received_at: string | null;
          proof_attachment_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          contract_id: string;
          project_id: string;
          name: string;
          amount: number;
          percentage?: number | null;
          trigger_type: MilestoneTriggerType;
          trigger_value?: string | null;
          due_date: string;
          status?: MilestoneStatus;
          received_amount?: number;
          received_at?: string | null;
          proof_attachment_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          contract_id?: string;
          project_id?: string;
          name?: string;
          amount?: number;
          percentage?: number | null;
          trigger_type?: MilestoneTriggerType;
          trigger_value?: string | null;
          due_date?: string;
          status?: MilestoneStatus;
          received_amount?: number;
          received_at?: string | null;
          proof_attachment_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      dealers: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          contact_person: string | null;
          phone: string;
          address: string | null;
          payment_status: DealerBillStatus;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          contact_person?: string | null;
          phone: string;
          address?: string | null;
          payment_status?: DealerBillStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          contact_person?: string | null;
          phone?: string;
          address?: string | null;
          payment_status?: DealerBillStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      dealer_bills: {
        Row: {
          id: string;
          org_id: string;
          dealer_id: string;
          bill_number: string | null;
          amount: number;
          bill_date: string;
          due_date: string;
          status: DealerBillStatus;
          paid_amount: number;
          paid_at: string | null;
          proof_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          dealer_id: string;
          bill_number?: string | null;
          amount: number;
          bill_date: string;
          due_date: string;
          status?: DealerBillStatus;
          paid_amount?: number;
          paid_at?: string | null;
          proof_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          dealer_id?: string;
          bill_number?: string | null;
          amount?: number;
          bill_date?: string;
          due_date?: string;
          status?: DealerBillStatus;
          paid_amount?: number;
          paid_at?: string | null;
          proof_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      materials: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          name: string;
          category: MaterialCategory;
          unit: MaterialUnit;
          quantity_planned: number;
          current_rate: number;
          purchase_rate: number;
          reorder_level: number;
          dealer_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          site_id: string;
          name: string;
          category: MaterialCategory;
          unit: MaterialUnit;
          quantity_planned?: number;
          current_rate?: number;
          purchase_rate?: number;
          reorder_level?: number;
          dealer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          site_id?: string;
          name?: string;
          category?: MaterialCategory;
          unit?: MaterialUnit;
          quantity_planned?: number;
          current_rate?: number;
          purchase_rate?: number;
          reorder_level?: number;
          dealer_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      material_requests: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          material_id: string | null;
          material_name: string;
          category: MaterialCategory;
          unit: MaterialUnit;
          current_stock: number;
          required_quantity: number;
          approved_quantity: number | null;
          required_by_date: string;
          priority: RequestPriority;
          reason: string | null;
          requested_by: string | null;
          requested_by_name: string | null;
          status: RequestStatus;
          dealer_name: string | null;
          contractor_notes: string | null;
          modified_reason: string | null;
          source: string;
          client_event_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          site_id: string;
          material_id?: string | null;
          material_name: string;
          category: MaterialCategory;
          unit: MaterialUnit;
          current_stock?: number;
          required_quantity: number;
          approved_quantity?: number | null;
          required_by_date: string;
          priority?: RequestPriority;
          reason?: string | null;
          requested_by?: string | null;
          requested_by_name?: string | null;
          status?: RequestStatus;
          dealer_name?: string | null;
          contractor_notes?: string | null;
          modified_reason?: string | null;
          source?: string;
          client_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          site_id?: string;
          material_id?: string | null;
          material_name?: string;
          category?: MaterialCategory;
          unit?: MaterialUnit;
          current_stock?: number;
          required_quantity?: number;
          approved_quantity?: number | null;
          required_by_date?: string;
          priority?: RequestPriority;
          reason?: string | null;
          requested_by?: string | null;
          requested_by_name?: string | null;
          status?: RequestStatus;
          dealer_name?: string | null;
          contractor_notes?: string | null;
          modified_reason?: string | null;
          source?: string;
          client_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      deliveries: {
        Row: {
          id: string;
          org_id: string;
          material_request_id: string | null;
          site_id: string;
          expected_quantity: number;
          received_quantity: number;
          short_quantity: number;
          received_date: string;
          verified_by: string | null;
          dealer_name: string | null;
          notes: string | null;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          material_request_id?: string | null;
          site_id: string;
          expected_quantity: number;
          received_quantity: number;
          short_quantity?: number;
          received_date: string;
          verified_by?: string | null;
          dealer_name?: string | null;
          notes?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          material_request_id?: string | null;
          site_id?: string;
          expected_quantity?: number;
          received_quantity?: number;
          short_quantity?: number;
          received_date?: string;
          verified_by?: string | null;
          dealer_name?: string | null;
          notes?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
      };
      stock_ledger: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          material_id: string;
          delta_quantity: number;
          movement_type: string;
          notes: string | null;
          recorded_by: string | null;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          site_id: string;
          material_id: string;
          delta_quantity: number;
          movement_type: string;
          notes?: string | null;
          recorded_by?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          site_id?: string;
          material_id?: string;
          delta_quantity?: number;
          movement_type?: string;
          notes?: string | null;
          recorded_by?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
      };
      attendance: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          worker_id: string;
          date: string;
          status: AttendanceStatus;
          check_in: string | null;
          check_out: string | null;
          regular_hours: number;
          overtime_hours: number;
          bonus: number;
          notes: string | null;
          voice_transcript: string | null;
          recorded_by: string | null;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          site_id: string;
          worker_id: string;
          date: string;
          status?: AttendanceStatus;
          check_in?: string | null;
          check_out?: string | null;
          regular_hours?: number;
          overtime_hours?: number;
          bonus?: number;
          notes?: string | null;
          voice_transcript?: string | null;
          recorded_by?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          site_id?: string;
          worker_id?: string;
          date?: string;
          status?: AttendanceStatus;
          check_in?: string | null;
          check_out?: string | null;
          regular_hours?: number;
          overtime_hours?: number;
          bonus?: number;
          notes?: string | null;
          voice_transcript?: string | null;
          recorded_by?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
      };
      daily_logs: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          date: string;
          submitted_by: string | null;
          workers_present: number;
          workers_absent: number;
          todays_work: string;
          tasks_completed: string[];
          progress_percentage: number;
          expenses: number;
          issues: string[];
          safety_notes: string | null;
          tomorrows_plan: string | null;
          photo_url: string | null;
          voice_transcript: string | null;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          site_id: string;
          date: string;
          submitted_by?: string | null;
          workers_present?: number;
          workers_absent?: number;
          todays_work: string;
          tasks_completed?: string[];
          progress_percentage?: number;
          expenses?: number;
          issues?: string[];
          safety_notes?: string | null;
          tomorrows_plan?: string | null;
          photo_url?: string | null;
          voice_transcript?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          site_id?: string;
          date?: string;
          submitted_by?: string | null;
          workers_present?: number;
          workers_absent?: number;
          todays_work?: string;
          tasks_completed?: string[];
          progress_percentage?: number;
          expenses?: number;
          issues?: string[];
          safety_notes?: string | null;
          tomorrows_plan?: string | null;
          photo_url?: string | null;
          voice_transcript?: string | null;
          client_event_id?: string | null;
          created_at?: string;
        };
      };
      change_orders: {
        Row: {
          id: string;
          org_id: string;
          project_id: string;
          requested_by: string;
          description: string;
          estimated_cost: number;
          estimated_days: number;
          status: ChangeOrderStatus;
          contractor_notes: string | null;
          client_event_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id: string;
          requested_by: string;
          description: string;
          estimated_cost: number;
          estimated_days?: number;
          status?: ChangeOrderStatus;
          contractor_notes?: string | null;
          client_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string;
          requested_by?: string;
          description?: string;
          estimated_cost?: number;
          estimated_days?: number;
          status?: ChangeOrderStatus;
          contractor_notes?: string | null;
          client_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      client_decisions: {
        Row: {
          id: string;
          org_id: string;
          change_order_id: string;
          decided_by: string;
          decision: ClientDecisionStatus;
          comment: string | null;
          ip_address: string | null;
          client_event_id: string | null;
          decided_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          change_order_id: string;
          decided_by: string;
          decision: ClientDecisionStatus;
          comment?: string | null;
          ip_address?: string | null;
          client_event_id?: string | null;
          decided_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          change_order_id?: string;
          decided_by?: string;
          decision?: ClientDecisionStatus;
          comment?: string | null;
          ip_address?: string | null;
          client_event_id?: string | null;
          decided_at?: string;
        };
      };
      cashflow_plans: {
        Row: {
          id: string;
          org_id: string;
          plan_name: string;
          opening_balance: number;
          snapshot_date: string;
          min_balance: number | null;
          runway_days: number | null;
          first_shortfall_date: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          plan_name: string;
          opening_balance: number;
          snapshot_date?: string;
          min_balance?: number | null;
          runway_days?: number | null;
          first_shortfall_date?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          plan_name?: string;
          opening_balance?: number;
          snapshot_date?: string;
          min_balance?: number | null;
          runway_days?: number | null;
          first_shortfall_date?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };
      chat_threads: {
        Row: {
          id: string;
          org_id: string;
          project_id: string;
          title: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id: string;
          title?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string;
          title?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      chat_messages: {
        Row: {
          id: string;
          org_id: string;
          thread_id: string;
          sender_id: string | null;
          sender_role: UserRole;
          sender_name: string;
          message_type: ChatMessageType;
          content: string;
          metadata: Json;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          thread_id: string;
          sender_id?: string | null;
          sender_role: UserRole;
          sender_name: string;
          message_type?: ChatMessageType;
          content: string;
          metadata?: Json;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          thread_id?: string;
          sender_id?: string | null;
          sender_role?: UserRole;
          sender_name?: string;
          message_type?: ChatMessageType;
          content?: string;
          metadata?: Json;
          client_event_id?: string | null;
          created_at?: string;
        };
      };
      message_receipts: {
        Row: {
          id: string;
          message_id: string;
          user_id: string;
          delivered_at: string | null;
          seen_at: string | null;
        };
        Insert: {
          id?: string;
          message_id: string;
          user_id: string;
          delivered_at?: string | null;
          seen_at?: string | null;
        };
        Update: {
          id?: string;
          message_id?: string;
          user_id?: string;
          delivered_at?: string | null;
          seen_at?: string | null;
        };
      };
      reports: {
        Row: {
          id: string;
          org_id: string;
          project_id: string;
          week_number: number;
          year: number;
          report_date: string;
          status: ReportStatus;
          summary_bullets: string[];
          client_safe_data: Json;
          pdf_url: string | null;
          approved_by: string | null;
          approved_at: string | null;
          sent_at: string | null;
          client_event_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          project_id: string;
          week_number: number;
          year: number;
          report_date: string;
          status?: ReportStatus;
          summary_bullets?: string[];
          client_safe_data: Json;
          pdf_url?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          sent_at?: string | null;
          client_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          project_id?: string;
          week_number?: number;
          year?: number;
          report_date?: string;
          status?: ReportStatus;
          summary_bullets?: string[];
          client_safe_data?: Json;
          pdf_url?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          sent_at?: string | null;
          client_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      audit_log: {
        Row: {
          id: string;
          org_id: string;
          user_id: string | null;
          user_role: UserRole | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_data: Json | null;
          new_data: Json | null;
          ip_address: string | null;
          prev_hash: string | null;
          current_hash: string;
          client_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id?: string | null;
          user_role?: UserRole | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          old_data?: Json | null;
          new_data?: Json | null;
          ip_address?: string | null;
          prev_hash?: string | null;
          current_hash: string;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string | null;
          user_role?: UserRole | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          old_data?: Json | null;
          new_data?: Json | null;
          ip_address?: string | null;
          prev_hash?: string | null;
          current_hash?: string;
          client_event_id?: string | null;
          created_at?: string;
        };
      };
    };
    Views: {
      client_project_summary: {
        Row: {
          project_id: string;
          org_id: string;
          name: string;
          address: string | null;
          start_date: string;
          expected_completion: string;
          actual_completion: string | null;
          status: string;
          client_id: string;
        };
      };
      client_milestones: {
        Row: {
          milestone_id: string;
          project_id: string;
          name: string;
          trigger_type: MilestoneTriggerType;
          due_date: string;
          status: MilestoneStatus;
          amount: number;
          received_amount: number;
          received_at: string | null;
        };
      };
      client_reports: {
        Row: {
          report_id: string;
          project_id: string;
          week_number: number;
          year: number;
          report_date: string;
          status: ReportStatus;
          summary_bullets: string[];
          client_safe_data: Json;
          pdf_url: string | null;
          sent_at: string | null;
        };
      };
      material_stock_view: {
        Row: {
          material_id: string;
          org_id: string;
          site_id: string;
          name: string;
          category: MaterialCategory;
          unit: MaterialUnit;
          reorder_level: number;
          current_stock: number;
        };
      };
      supervisor_materials_view: {
        Row: {
          id: string;
          org_id: string;
          site_id: string;
          name: string;
          category: MaterialCategory;
          unit: MaterialUnit;
          quantity_planned: number;
          reorder_level: number;
          current_stock: number;
        };
      };
      supervisor_workers_view: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          trade: string;
          phone: string | null;
          created_at: string;
        };
      };
    };
    Functions: {
      submit_daily_log: {
        Args: {
          p_site_id: string;
          p_date: string;
          p_workers_present: number;
          p_workers_absent: number;
          p_todays_work: string;
          p_tasks_completed: string[];
          p_progress_percentage: number;
          p_expenses: number;
          p_issues: string[];
          p_safety_notes?: string;
          p_tomorrows_plan?: string;
          p_photo_url?: string;
          p_voice_transcript?: string;
          p_client_event_id?: string;
          p_materials_used?: Json;
        };
        Returns: Json;
      };
      create_material_request: {
        Args: {
          p_site_id: string;
          p_material_name: string;
          p_category: MaterialCategory;
          p_unit: MaterialUnit;
          p_required_quantity: number;
          p_required_by_date: string;
          p_priority: RequestPriority;
          p_reason?: string;
          p_source?: string;
          p_client_event_id?: string;
        };
        Returns: Json;
      };
      confirm_delivery: {
        Args: {
          p_material_request_id: string;
          p_expected_quantity: number;
          p_received_quantity: number;
          p_received_date: string;
          p_dealer_name?: string;
          p_notes?: string;
          p_client_event_id?: string;
        };
        Returns: Json;
      };
      record_attendance: {
        Args: {
          p_site_id: string;
          p_worker_id: string;
          p_date: string;
          p_status: AttendanceStatus;
          p_regular_hours?: number;
          p_overtime_hours?: number;
          p_bonus?: number;
          p_notes?: string;
          p_voice_transcript?: string;
          p_client_event_id?: string;
        };
        Returns: Json;
      };
      approve_material_request: {
        Args: {
          p_request_id: string;
          p_approved_quantity?: number;
          p_notes?: string;
          p_client_event_id?: string;
        };
        Returns: Json;
      };
      record_client_decision: {
        Args: {
          p_change_order_id: string;
          p_decision: ClientDecisionStatus;
          p_comment?: string;
          p_client_event_id?: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      user_role: UserRole;
      site_phase: SitePhase;
      material_category: MaterialCategory;
      material_unit: MaterialUnit;
      request_priority: RequestPriority;
      request_status: RequestStatus;
      attendance_status: AttendanceStatus;
      milestone_status: MilestoneStatus;
      milestone_trigger_type: MilestoneTriggerType;
      dealer_bill_status: DealerBillStatus;
      change_order_status: ChangeOrderStatus;
      client_decision_status: ClientDecisionStatus;
      cashflow_rec_status: CashflowRecStatus;
      chat_message_type: ChatMessageType;
      report_status: ReportStatus;
      notification_type: NotificationType;
      invite_status: InviteStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
