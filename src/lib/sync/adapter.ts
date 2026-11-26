/**
 * KritiSphere Sync Adapter Layer
 * Provides uniform repository interface backed by either
 * LocalAdapter (localStorage demo) or SupabaseAdapter (PostgreSQL + RLS).
 */

import {
  Project,
  Site,
  Client,
  ClientRequirementChange,
  Material,
  Dealer,
  MaterialRequest,
  LabourWorker,
  AttendanceRecord,
  DailySiteUpdate,
  ActivityLog,
  AlertItem,
  DeliveryConfirmation,
  User,
} from '../../types';
import { load, save } from '../storage';
import {
  INITIAL_PROJECTS,
  INITIAL_SITES,
  INITIAL_CLIENTS,
  INITIAL_CLIENT_CHANGES,
  INITIAL_MATERIALS,
  INITIAL_DEALERS,
  INITIAL_MATERIAL_REQUESTS,
  INITIAL_LABOUR_WORKERS,
  INITIAL_ATTENDANCE,
  INITIAL_DAILY_UPDATES,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ALERTS,
} from '../../data/initialData';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  enqueueOutboxAction,
  getPendingOutboxItems,
  updateOutboxItemStatus,
  removeOutboxItem,
  setOfflineCache,
  getOfflineCache,
} from './outbox';
import { broadcastSync, showToast } from '../sync';

export interface SyncAdapter {
  readonly backendType: 'supabase' | 'local';

  // Reads
  fetchProjects(): Promise<Project[]>;
  fetchSites(): Promise<Site[]>;
  fetchMaterials(): Promise<Material[]>;
  fetchDealers(): Promise<Dealer[]>;
  fetchMaterialRequests(): Promise<MaterialRequest[]>;
  fetchLabourWorkers(): Promise<LabourWorker[]>;
  fetchAttendance(): Promise<AttendanceRecord[]>;
  fetchDailyUpdates(): Promise<DailySiteUpdate[]>;
  fetchClients(): Promise<Client[]>;
  fetchClientChanges(): Promise<ClientRequirementChange[]>;
  fetchActivityLogs(): Promise<ActivityLog[]>;
  fetchAlerts(): Promise<AlertItem[]>;

  // Writes (idempotent with clientEventId)
  submitDailyUpdate(
    update: Omit<DailySiteUpdate, 'id' | 'timestamp'>,
    clientEventId?: string
  ): Promise<{ success: boolean; id?: string }>;

  createMaterialRequest(
    req: Omit<MaterialRequest, 'id' | 'requestedDate' | 'status'>,
    clientEventId?: string
  ): Promise<{ success: boolean; id?: string }>;

  confirmMaterialDelivery(
    requestId: string,
    confirmation: DeliveryConfirmation,
    clientEventId?: string
  ): Promise<{ success: boolean }>;

  recordAttendance(
    record: Omit<AttendanceRecord, 'id'>,
    clientEventId?: string
  ): Promise<{ success: boolean }>;

  approveMaterialRequest(
    requestId: string,
    approvedQuantity?: number,
    notes?: string,
    clientEventId?: string
  ): Promise<{ success: boolean }>;

  rejectMaterialRequest(requestId: string, reason?: string): Promise<{ success: boolean }>;

  recordClientDecision(
    changeOrderId: string,
    decision: 'Approved' | 'Rejected',
    comment?: string,
    clientEventId?: string
  ): Promise<{ success: boolean }>;

  // Realtime & Offline
  subscribeRealtime(onEvent: (table: string, payload: any) => void): () => void;
  flushOutbox(): Promise<{ processed: number; errors: number }>;
}

// ==============================================================================
// 1. Local Adapter (Zero-dependency LocalStorage implementation)
// ==============================================================================
export class LocalAdapter implements SyncAdapter {
  readonly backendType = 'local' as const;

  async fetchProjects(): Promise<Project[]> {
    return load<Project[]>('projects', INITIAL_PROJECTS);
  }

  async fetchSites(): Promise<Site[]> {
    return load<Site[]>('sites', INITIAL_SITES);
  }

  async fetchMaterials(): Promise<Material[]> {
    return load<Material[]>('materials', INITIAL_MATERIALS);
  }

  async fetchDealers(): Promise<Dealer[]> {
    return load<Dealer[]>('dealers', INITIAL_DEALERS);
  }

  async fetchMaterialRequests(): Promise<MaterialRequest[]> {
    return load<MaterialRequest[]>('materialRequests', INITIAL_MATERIAL_REQUESTS);
  }

  async fetchLabourWorkers(): Promise<LabourWorker[]> {
    return load<LabourWorker[]>('labourWorkers', INITIAL_LABOUR_WORKERS);
  }

  async fetchAttendance(): Promise<AttendanceRecord[]> {
    return load<AttendanceRecord[]>('attendanceRecords', INITIAL_ATTENDANCE);
  }

  async fetchDailyUpdates(): Promise<DailySiteUpdate[]> {
    return load<DailySiteUpdate[]>('dailySiteUpdates', INITIAL_DAILY_UPDATES);
  }

  async fetchClients(): Promise<Client[]> {
    return load<Client[]>('clients', INITIAL_CLIENTS);
  }

  async fetchClientChanges(): Promise<ClientRequirementChange[]> {
    return load<ClientRequirementChange[]>('clientChanges', INITIAL_CLIENT_CHANGES);
  }

  async fetchActivityLogs(): Promise<ActivityLog[]> {
    return load<ActivityLog[]>('activityLogs', INITIAL_ACTIVITY_LOGS);
  }

  async fetchAlerts(): Promise<AlertItem[]> {
    return load<AlertItem[]>('alerts', INITIAL_ALERTS);
  }

  async submitDailyUpdate(
    update: Omit<DailySiteUpdate, 'id' | 'timestamp'>
  ): Promise<{ success: boolean; id?: string }> {
    const list = await this.fetchDailyUpdates();
    const newId = `update-${Date.now()}`;
    const newRecord: DailySiteUpdate = {
      ...update,
      id: newId,
      timestamp: new Date().toISOString(),
    };
    save('dailySiteUpdates', [newRecord, ...list]);
    broadcastSync('dailySiteUpdates', 'create', `Daily site update submitted for ${update.siteName}`);
    return { success: true, id: newId };
  }

  async createMaterialRequest(
    req: Omit<MaterialRequest, 'id' | 'requestedDate' | 'status'>
  ): Promise<{ success: boolean; id?: string }> {
    const list = await this.fetchMaterialRequests();
    const newId = `req-${Date.now()}`;
    const newReq: MaterialRequest = {
      ...req,
      id: newId,
      requestedDate: new Date().toISOString().split('T')[0],
      status: 'Requested',
    };
    save('materialRequests', [newReq, ...list]);
    broadcastSync('materialRequests', 'create', `New material request raised for ${req.materialName}`);
    return { success: true, id: newId };
  }

  async confirmMaterialDelivery(
    requestId: string,
    confirmation: DeliveryConfirmation
  ): Promise<{ success: boolean }> {
    const list = await this.fetchMaterialRequests();
    const index = list.findIndex((r) => r.id === requestId);
    if (index >= 0) {
      list[index].status = 'Received & Verified';
      list[index].deliveryConfirmation = confirmation;
      save('materialRequests', [...list]);
      broadcastSync('materialRequests', 'update', `Delivery confirmed for ${list[index].materialName}`);
    }
    return { success: true };
  }

  async recordAttendance(record: Omit<AttendanceRecord, 'id'>): Promise<{ success: boolean }> {
    const list = await this.fetchAttendance();
    const newRec: AttendanceRecord = {
      ...record,
      id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
    };
    save('attendanceRecords', [newRec, ...list]);
    broadcastSync('attendanceRecords', 'create', `Attendance recorded for ${record.workerName}`);
    return { success: true };
  }

  async approveMaterialRequest(
    requestId: string,
    approvedQuantity?: number,
    notes?: string
  ): Promise<{ success: boolean }> {
    const list = await this.fetchMaterialRequests();
    const target = list.find((r) => r.id === requestId);
    if (target) {
      target.status =
        approvedQuantity !== undefined && approvedQuantity !== target.requiredQuantity
          ? 'Modified & Approved'
          : 'Approved';
      if (approvedQuantity !== undefined) target.approvedQuantity = approvedQuantity;
      if (notes) target.contractorNotes = notes;
      save('materialRequests', [...list]);
      broadcastSync('materialRequests', 'update', `Material request approved: ${target.materialName}`);
    }
    return { success: true };
  }

  async rejectMaterialRequest(requestId: string, reason?: string): Promise<{ success: boolean }> {
    const list = await this.fetchMaterialRequests();
    const target = list.find((r) => r.id === requestId);
    if (target) {
      target.status = 'Rejected';
      if (reason) target.contractorNotes = reason;
      save('materialRequests', [...list]);
      broadcastSync('materialRequests', 'update', `Material request rejected: ${target.materialName}`);
    }
    return { success: true };
  }

  async recordClientDecision(
    changeOrderId: string,
    decision: 'Approved' | 'Rejected',
    comment?: string
  ): Promise<{ success: boolean }> {
    const list = await this.fetchClientChanges();
    const target = list.find((c) => c.id === changeOrderId);
    if (target) {
      target.approvalStatus = decision;
      if (comment) target.notes = comment;
      save('clientChanges', [...list]);
      broadcastSync('clientChanges', 'update', `Change order ${decision.toLowerCase()} by client`);
    }
    return { success: true };
  }

  subscribeRealtime(_onEvent: (table: string, payload: any) => void): () => void {
    // Local tab broadcast already handled by sync.ts
    return () => {};
  }

  async flushOutbox(): Promise<{ processed: number; errors: number }> {
    return { processed: 0, errors: 0 };
  }
}

// ==============================================================================
// 2. Supabase Adapter (Real Postgres + RLS + RPC + Offline Outbox)
// ==============================================================================
export class SupabaseAdapter implements SyncAdapter {
  readonly backendType = 'supabase' as const;

  async fetchProjects(): Promise<Project[]> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) {
        const mapped: Project[] = data.map((p) => ({
          id: p.id,
          name: p.name,
          clientName: 'Client',
          clientContact: '',
          projectType: 'Residential',
          address: p.address || '',
          startDate: p.start_date,
          expectedCompletion: p.expected_completion,
          actualCompletion: p.actual_completion || undefined,
          contractValue: 0,
          budget: 0,
          status: p.status as any,
          assignedContractorId: 'owner',
          assignedSubcontractorIds: [],
          overallProgress: 50,
          actualCost: 0,
          projectedFinalCost: 0,
          daysElapsed: 30,
          daysRemaining: 60,
          delayDays: 0,
          siteIds: [],
        }));
        await setOfflineCache('projects', mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('[SupabaseAdapter] Failed to fetch projects, using cache:', e);
      const cached = await getOfflineCache<Project[]>('projects');
      if (cached) return cached;
    }
    return INITIAL_PROJECTS;
  }

  async fetchSites(): Promise<Site[]> {
    try {
      const { data, error } = await supabase
        .from('sites')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) {
        const mapped: Site[] = data.map((s) => ({
          id: s.id,
          projectId: s.project_id,
          name: s.name,
          address: s.address || '',
          contactName: 'Site Supervisor',
          contactPhone: '+91 97654 11223',
          supervisorName: 'Supervisor',
          supervisorId: 'sub-1',
          startDate: s.start_date || '2026-08-01',
          expectedCompletion: s.expected_completion || '2026-11-30',
          currentProgress: Number(s.current_progress),
          phase: s.phase as any,
          activeLabourCount: 8,
          todaysWorkSummary: s.todays_work_summary || undefined,
          todaysExpenses: Number(s.todays_expenses),
          currentIssues: [],
          pendingRequirements: [],
        }));
        await setOfflineCache('sites', mapped);
        return mapped;
      }
    } catch (e) {
      console.warn('[SupabaseAdapter] Failed to fetch sites, using cache:', e);
      const cached = await getOfflineCache<Site[]>('sites');
      if (cached) return cached;
    }
    return INITIAL_SITES;
  }

  async fetchMaterials(): Promise<Material[]> {
    try {
      const { data, error } = await supabase
        .from('materials')
        .select('*');

      if (error) throw error;
      if (data) {
        const mapped: Material[] = data.map((m) => ({
          id: m.id,
          projectId: 'proj-1',
          siteId: m.site_id,
          name: m.name,
          category: m.category as any,
          unit: m.unit as any,
          quantityPlanned: Number(m.quantity_planned),
          quantityOrdered: 0,
          quantityReceived: 0,
          quantityUsed: 0,
          wastageQuantity: 0,
          currentRate: Number(m.current_rate),
          purchaseRate: Number(m.purchase_rate),
          status: 'Sufficient',
          lastUpdatedDate: m.updated_at.split('T')[0],
          lastUpdatedBy: 'System',
          rateHistory: [],
        }));
        await setOfflineCache('materials', mapped);
        return mapped;
      }
    } catch (e) {
      const cached = await getOfflineCache<Material[]>('materials');
      if (cached) return cached;
    }
    return INITIAL_MATERIALS;
  }

  async fetchDealers(): Promise<Dealer[]> {
    try {
      const { data, error } = await supabase.from('dealers').select('*');
      if (error) throw error;
      if (data) {
        const mapped: Dealer[] = data.map((d) => ({
          id: d.id,
          name: d.name,
          contactPerson: d.contact_person || '',
          phone: d.phone,
          address: d.address || '',
          materialsSupplied: [],
          lastPurchaseDate: d.created_at.split('T')[0],
          paymentStatus: d.payment_status as any,
          notes: d.notes || undefined,
        }));
        return mapped;
      }
    } catch (e) {
      // fallback
    }
    return INITIAL_DEALERS;
  }

  async fetchMaterialRequests(): Promise<MaterialRequest[]> {
    try {
      const { data, error } = await supabase
        .from('material_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) {
        const mapped: MaterialRequest[] = data.map((r) => ({
          id: r.id,
          materialId: r.material_id || undefined,
          siteId: r.site_id,
          siteName: 'Site',
          projectId: 'proj-1',
          projectName: 'Project',
          materialName: r.material_name,
          category: r.category as any,
          unit: r.unit as any,
          currentStock: Number(r.current_stock),
          requiredQuantity: Number(r.required_quantity),
          approvedQuantity: r.approved_quantity ? Number(r.approved_quantity) : undefined,
          requiredByDate: r.required_by_date,
          priority: r.priority as any,
          reason: r.reason || '',
          requestedBy: r.requested_by_name || 'Supervisor',
          requestedDate: r.created_at.split('T')[0],
          status: r.status as any,
          dealerName: r.dealer_name || undefined,
          contractorNotes: r.contractor_notes || undefined,
        }));
        await setOfflineCache('materialRequests', mapped);
        return mapped;
      }
    } catch (e) {
      const cached = await getOfflineCache<MaterialRequest[]>('materialRequests');
      if (cached) return cached;
    }
    return INITIAL_MATERIAL_REQUESTS;
  }

  async fetchLabourWorkers(): Promise<LabourWorker[]> {
    try {
      const { data, error } = await supabase.from('workers').select('*');
      if (error) throw error;
      if (data) {
        const mapped: LabourWorker[] = data.map((w) => ({
          id: w.id,
          name: w.name,
          category: w.trade as any,
          phone: w.phone || '',
          siteId: 'b1111111-1111-1111-1111-111111111111',
          dailyWage: 850,
          overtimeRate: 110,
          paymentType: 'Daily',
        }));
        return mapped;
      }
    } catch (e) {
      // fallback
    }
    return INITIAL_LABOUR_WORKERS;
  }

  async fetchAttendance(): Promise<AttendanceRecord[]> {
    try {
      const { data, error } = await supabase.from('attendance').select('*');
      if (error) throw error;
      if (data) {
        const mapped: AttendanceRecord[] = data.map((a) => ({
          id: a.id,
          date: a.date,
          workerId: a.worker_id,
          workerName: 'Worker',
          category: 'Mason',
          siteId: a.site_id,
          status: a.status as any,
          regularHours: Number(a.regular_hours),
          overtimeHours: Number(a.overtime_hours),
          bonus: Number(a.bonus),
          notes: a.notes || undefined,
          voiceTranscript: a.voice_transcript || undefined,
          recordedBy: 'Supervisor',
        }));
        return mapped;
      }
    } catch (e) {
      // fallback
    }
    return INITIAL_ATTENDANCE;
  }

  async fetchDailyUpdates(): Promise<DailySiteUpdate[]> {
    try {
      const { data, error } = await supabase
        .from('daily_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) {
        const mapped: DailySiteUpdate[] = data.map((l) => ({
          id: l.id,
          date: l.date,
          siteId: l.site_id,
          siteName: 'Site',
          projectId: 'proj-1',
          projectName: 'Project',
          submittedBy: 'Supervisor',
          workersPresent: l.workers_present,
          workersAbsent: l.workers_absent,
          todaysWork: l.todays_work,
          tasksCompleted: l.tasks_completed || [],
          progressPercentage: Number(l.progress_percentage),
          expenses: Number(l.expenses),
          issues: l.issues || [],
          safetyNotes: l.safety_notes || undefined,
          tomorrowsPlan: l.tomorrows_plan || undefined,
          photoUrl: l.photo_url || undefined,
          voiceTranscript: l.voice_transcript || undefined,
          timestamp: l.created_at,
        }));
        return mapped;
      }
    } catch (e) {
      // fallback
    }
    return INITIAL_DAILY_UPDATES;
  }

  async fetchClients(): Promise<Client[]> {
    return INITIAL_CLIENTS;
  }

  async fetchClientChanges(): Promise<ClientRequirementChange[]> {
    try {
      const { data, error } = await supabase.from('change_orders').select('*');
      if (error) throw error;
      if (data) {
        const mapped: ClientRequirementChange[] = data.map((co) => ({
          id: co.id,
          projectId: co.project_id,
          requestedBy: co.requested_by,
          date: co.created_at.split('T')[0],
          description: co.description,
          estimatedAdditionalCost: Number(co.estimated_cost),
          estimatedAdditionalDays: co.estimated_days,
          approvalStatus: (co.status === 'Submitted' ? 'Pending' : co.status) as any,
          notes: co.contractor_notes || undefined,
        }));
        return mapped;
      }
    } catch (e) {
      // fallback
    }
    return INITIAL_CLIENT_CHANGES;
  }

  async fetchActivityLogs(): Promise<ActivityLog[]> {
    try {
      const { data, error } = await supabase
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      if (data) {
        const mapped: ActivityLog[] = data.map((a) => ({
          id: a.id,
          userName: 'User',
          userRole: (a.user_role === 'OWNER' ? 'CONTRACTOR' : 'SUBCONTRACTOR') as any,
          action: a.action,
          details: `${a.entity_type} ${a.client_event_id ? '(Logged offline, synced later)' : ''}`,
          timestamp: a.created_at,
        }));
        return mapped;
      }
    } catch (e) {
      // fallback
    }
    return INITIAL_ACTIVITY_LOGS;
  }

  async fetchAlerts(): Promise<AlertItem[]> {
    return INITIAL_ALERTS;
  }

  // Idempotent Mutations using RPCs
  async submitDailyUpdate(
    update: Omit<DailySiteUpdate, 'id' | 'timestamp'>,
    clientEventId?: string
  ): Promise<{ success: boolean; id?: string }> {
    const eventId = clientEventId || `evt_log_${Date.now()}`;
    try {
      const { data, error } = await supabase.rpc('submit_daily_log', {
        p_site_id: update.siteId,
        p_date: update.date,
        p_workers_present: update.workersPresent,
        p_workers_absent: update.workersAbsent,
        p_todays_work: update.todaysWork,
        p_tasks_completed: update.tasksCompleted || [],
        p_progress_percentage: update.progressPercentage,
        p_expenses: update.expenses,
        p_issues: update.issues || [],
        p_safety_notes: update.safetyNotes || '',
        p_tomorrows_plan: update.tomorrowsPlan || '',
        p_photo_url: update.photoUrl || '',
        p_voice_transcript: update.voiceTranscript || '',
        p_client_event_id: eventId,
        p_materials_used: update.materialsUsed || [],
      });

      if (error) throw error;
      return { success: true, id: (data as any)?.log_id };
    } catch (err) {
      console.warn('[SupabaseAdapter] Offline/Error submitting daily log, queueing to Outbox:', err);
      await enqueueOutboxAction('SUBMIT_DAILY_LOG', { update, eventId });
      showToast('Offline: Daily log saved to outbox and will sync automatically.', 'info');
      return { success: true };
    }
  }

  async createMaterialRequest(
    req: Omit<MaterialRequest, 'id' | 'requestedDate' | 'status'>,
    clientEventId?: string
  ): Promise<{ success: boolean; id?: string }> {
    const eventId = clientEventId || `evt_req_${Date.now()}`;
    try {
      const { data, error } = await supabase.rpc('create_material_request', {
        p_site_id: req.siteId,
        p_material_name: req.materialName,
        p_category: req.category as any,
        p_unit: req.unit as any,
        p_required_quantity: req.requiredQuantity,
        p_required_by_date: req.requiredByDate,
        p_priority: req.priority as any,
        p_reason: req.reason || '',
        p_source: 'manual',
        p_client_event_id: eventId,
      });

      if (error) throw error;
      return { success: true, id: (data as any)?.request_id };
    } catch (err) {
      console.warn('[SupabaseAdapter] Offline/Error creating request, queueing to Outbox:', err);
      await enqueueOutboxAction('CREATE_MATERIAL_REQUEST', { req, eventId });
      showToast('Offline: Material request saved to outbox.', 'info');
      return { success: true };
    }
  }

  async confirmMaterialDelivery(
    requestId: string,
    confirmation: DeliveryConfirmation,
    clientEventId?: string
  ): Promise<{ success: boolean }> {
    const eventId = clientEventId || `evt_del_${Date.now()}`;
    try {
      const { error } = await supabase.rpc('confirm_delivery', {
        p_material_request_id: requestId,
        p_expected_quantity: confirmation.expectedQuantity,
        p_received_quantity: confirmation.receivedQuantity,
        p_received_date: confirmation.receivedDate,
        p_dealer_name: confirmation.dealerName || '',
        p_notes: confirmation.notes || '',
        p_client_event_id: eventId,
      });

      if (error) throw error;
      return { success: true };
    } catch (err) {
      await enqueueOutboxAction('CONFIRM_DELIVERY', { requestId, confirmation, eventId });
      showToast('Offline: Delivery verification queued.', 'info');
      return { success: true };
    }
  }

  async recordAttendance(
    record: Omit<AttendanceRecord, 'id'>,
    clientEventId?: string
  ): Promise<{ success: boolean }> {
    const eventId = clientEventId || `evt_att_${Date.now()}`;
    try {
      const { error } = await supabase.rpc('record_attendance', {
        p_site_id: record.siteId,
        p_worker_id: record.workerId,
        p_date: record.date,
        p_status: record.status as any,
        p_regular_hours: record.regularHours || 8.0,
        p_overtime_hours: record.overtimeHours || 0.0,
        p_bonus: record.bonus || 0.0,
        p_notes: record.notes || '',
        p_voice_transcript: record.voiceTranscript || '',
        p_client_event_id: eventId,
      });

      if (error) throw error;
      return { success: true };
    } catch (err) {
      await enqueueOutboxAction('RECORD_ATTENDANCE', { record, eventId });
      showToast('Offline: Attendance queued to outbox.', 'info');
      return { success: true };
    }
  }

  async approveMaterialRequest(
    requestId: string,
    approvedQuantity?: number,
    notes?: string,
    clientEventId?: string
  ): Promise<{ success: boolean }> {
    const eventId = clientEventId || `evt_appr_${Date.now()}`;
    try {
      const { error } = await supabase.rpc('approve_material_request', {
        p_request_id: requestId,
        p_approved_quantity: approvedQuantity,
        p_notes: notes,
        p_client_event_id: eventId,
      });

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('[SupabaseAdapter] Approval error:', err);
      return { success: false };
    }
  }

  async rejectMaterialRequest(requestId: string, reason?: string): Promise<{ success: boolean }> {
    try {
      const { error } = await supabase
        .from('material_requests')
        .update({ status: 'Rejected', contractor_notes: reason, updated_at: new Date().toISOString() })
        .eq('id', requestId);

      if (error) throw error;
      return { success: true };
    } catch (e) {
      return { success: false };
    }
  }

  async recordClientDecision(
    changeOrderId: string,
    decision: 'Approved' | 'Rejected',
    comment?: string,
    clientEventId?: string
  ): Promise<{ success: boolean }> {
    const eventId = clientEventId || `evt_dec_${Date.now()}`;
    try {
      const { error } = await supabase.rpc('record_client_decision', {
        p_change_order_id: changeOrderId,
        p_decision: decision as any,
        p_comment: comment,
        p_client_event_id: eventId,
      });

      if (error) throw error;
      return { success: true };
    } catch (err) {
      await enqueueOutboxAction('RECORD_CLIENT_DECISION', { changeOrderId, decision, comment, eventId });
      return { success: true };
    }
  }

  subscribeRealtime(onEvent: (table: string, payload: any) => void): () => void {
    if (!isSupabaseConfigured) return () => {};

    const channel = supabase
      .channel('kritisphere_live_mutations')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'material_requests' },
        (payload) => {
          onEvent('material_requests', payload);
          showToast(`Live Update: Material request ${payload.eventType}`, 'info');
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_logs' },
        (payload) => {
          onEvent('daily_logs', payload);
          showToast(`Live Update: New daily site log recorded`, 'info');
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages' },
        (payload) => {
          onEvent('chat_messages', payload);
          showToast(`New client message received`, 'info');
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.info('[Supabase Realtime] Connected and listening to live changes.');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }

  async flushOutbox(): Promise<{ processed: number; errors: number }> {
    const pending = await getPendingOutboxItems();
    let processed = 0;
    let errors = 0;

    for (const item of pending) {
      try {
        await updateOutboxItemStatus(item.clientEventId, 'syncing');

        if (item.actionType === 'SUBMIT_DAILY_LOG') {
          await this.submitDailyUpdate(item.payload.update, item.clientEventId);
        } else if (item.actionType === 'CREATE_MATERIAL_REQUEST') {
          await this.createMaterialRequest(item.payload.req, item.clientEventId);
        } else if (item.actionType === 'CONFIRM_DELIVERY') {
          await this.confirmMaterialDelivery(
            item.payload.requestId,
            item.payload.confirmation,
            item.clientEventId
          );
        } else if (item.actionType === 'RECORD_ATTENDANCE') {
          await this.recordAttendance(item.payload.record, item.clientEventId);
        } else if (item.actionType === 'RECORD_CLIENT_DECISION') {
          await this.recordClientDecision(
            item.payload.changeOrderId,
            item.payload.decision,
            item.payload.comment,
            item.clientEventId
          );
        }

        await removeOutboxItem(item.clientEventId);
        processed++;
      } catch (e) {
        errors++;
        await updateOutboxItemStatus(item.clientEventId, 'failed', (e as Error).message);
      }
    }

    if (processed > 0) {
      showToast(`Outbox synchronized: ${processed} offline events synced to server.`, 'success');
    }

    return { processed, errors };
  }
}

// ==============================================================================
// 3. Factory Singleton
// ==============================================================================
let currentAdapter: SyncAdapter | null = null;

export function getSyncAdapter(): SyncAdapter {
  if (currentAdapter) return currentAdapter;

  const backendEnv = import.meta.env.VITE_BACKEND;
  if (backendEnv === 'supabase' && isSupabaseConfigured) {
    currentAdapter = new SupabaseAdapter();
  } else {
    currentAdapter = new LocalAdapter();
  }

  return currentAdapter;
}
