import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import {
  User,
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
  ChatMessage,
  ClientDecision,
  ClientSafeReport,
  MessageDeliveryStatus,
} from '../types';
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
  INITIAL_CHAT_MESSAGES,
  INITIAL_CLIENT_DECISIONS,
  INITIAL_WEEKLY_REPORTS,
} from '../data/initialData';
import { dispatchNotification } from '../lib/notifications';
import {
  load,
  save,
  clearAll,
  exportAllData,
  importAllData,
  checkSchemaVersion,
} from '../lib/storage';
import {
  USERS,
  getSession,
  signIn as sessionSignIn,
  signOut as sessionSignOut,
  onSessionChange,
  getUserById,
} from '../lib/session';
import { firebaseLogout } from '../lib/firebase';
import { broadcastSync, onLiveSync, showToast } from '../lib/sync';
import { getSyncAdapter } from '../lib/sync/adapter';
import { onOutboxChange, enqueueOutboxAction } from '../lib/sync/outbox';

export { USERS };

interface AppContextType {
  currentUser: User;
  setCurrentUser: (user: User) => void;
  switchUser: (userId: string) => void;
  signOut: () => void;
  backendType: 'supabase' | 'local';
  pendingOutboxCount: number;
  flushOutboxNow: () => Promise<void>;
  projects: Project[];
  sites: Site[];
  clients: Client[];
  clientChanges: ClientRequirementChange[];
  materials: Material[];
  dealers: Dealer[];
  materialRequests: MaterialRequest[];
  labourWorkers: LabourWorker[];
  attendanceRecords: AttendanceRecord[];
  dailySiteUpdates: DailySiteUpdate[];
  activityLogs: ActivityLog[];
  alerts: AlertItem[];
  submitDailyUpdate: (update: Omit<DailySiteUpdate, 'id' | 'timestamp'>) => void;
  createMaterialRequest: (req: Omit<MaterialRequest, 'id' | 'requestedDate' | 'status'>) => void;
  updateMaterialRequestStatus: (requestId: string, status: MaterialRequest['status']) => void;
  approveMaterialRequest: (requestId: string, contractorNotes?: string) => void;
  modifyMaterialRequest: (requestId: string, approvedQuantity: number, modifiedReason?: string) => void;
  rejectMaterialRequest: (requestId: string, reason?: string) => void;
  advanceRequestToProcurement: (requestId: string, dealerName?: string) => void;
  confirmMaterialDelivery: (requestId: string, confirmation: DeliveryConfirmation) => void;
  receiveMaterialStock: (materialId: string, quantityReceived: number, voiceTranscript?: string) => void;
  recordAttendance: (record: Omit<AttendanceRecord, 'id'>) => void;
  updateMaterialUsage: (materialId: string, additionalUsed: number, wastage: number, voiceTranscript?: string) => void;
  updateMaterialRate: (materialId: string, newRate: number, dealerName?: string, reason?: string) => void;
  logClientChange: (change: Omit<ClientRequirementChange, 'id'>) => void;
  addLabourWorker: (worker: Omit<LabourWorker, 'id'>) => void;
  addMaterial: (mat: Omit<Material, 'id' | 'lastUpdatedDate' | 'lastUpdatedBy' | 'rateHistory' | 'status'>) => void;
  addProject: (proj: Omit<Project, 'id' | 'overallProgress' | 'actualCost' | 'projectedFinalCost' | 'daysElapsed' | 'daysRemaining' | 'delayDays'>) => void;
  addSite: (site: Omit<Site, 'id' | 'currentProgress' | 'activeLabourCount' | 'todaysExpenses' | 'currentIssues' | 'pendingRequirements'>) => void;
  chatMessages: ChatMessage[];
  clientDecisions: ClientDecision[];
  weeklyReports: ClientSafeReport[];
  sendChatMessage: (msg: Omit<ChatMessage, 'id' | 'createdAt' | 'status'>) => void;
  updateMessageStatus: (msgId: string, status: MessageDeliveryStatus) => void;
  recordClientDecision: (decision: Omit<ClientDecision, 'id' | 'decidedAt'>) => void;
  generateWeeklyReport: (projectId: string) => ClientSafeReport;
  recordClientPayment: (projectId: string, payment: { amount: number; paymentMode: string; referenceNumber: string; receiptUrl?: string; milestoneId?: string }) => void;
  resetToDemoData: () => void;
  exportDataJson: () => string;
  importDataJson: (json: string) => { success: boolean; message: string };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Check schema version on init
  useEffect(() => {
    checkSchemaVersion(() => {
      showToast('Storage upgraded to schema v2. Resetting seed data.', 'info');
    });
  }, []);

  // 1. Session / Current User
  const [currentUser, setCurrentUserState] = useState<User>(() => {
    const activeId = getSession();
    return (activeId && getUserById(activeId)) || USERS[0];
  });

  useEffect(() => {
    return onSessionChange((userOrId: any) => {
      if (userOrId) {
        if (typeof userOrId === 'string') {
          const u = getUserById(userOrId);
          if (u) setCurrentUserState(u);
        } else {
          setCurrentUserState(userOrId);
        }
      } else {
        setCurrentUserState(USERS[0]);
      }
    });
  }, []);

  const setCurrentUser = useCallback((user: User) => {
    sessionSignIn(user.id, user.pin);
    setCurrentUserState(user);
  }, []);

  const switchUser = useCallback((userId: string) => {
    const u = getUserById(userId);
    if (u) {
      sessionSignIn(u.id, u.pin);
      setCurrentUserState(u);
      showToast(`Switched persona to ${u.name}`, 'info');
    }
  }, []);

  const signOut = useCallback(() => {
    firebaseLogout();
    sessionSignOut();
    showToast('Signed out successfully', 'info');
  }, []);

  // Adapter & Outbox State
  const adapter = getSyncAdapter();
  const [pendingOutboxCount, setPendingOutboxCount] = useState<number>(0);

  useEffect(() => {
    return onOutboxChange((count) => {
      setPendingOutboxCount(count);
    });
  }, []);

  const flushOutboxNow = useCallback(async () => {
    await adapter.flushOutbox();
  }, [adapter]);

  // 2. Collections (backed by storage layer)
  const [projects, setProjects] = useState<Project[]>(() =>
    load<Project[]>('projects', INITIAL_PROJECTS)
  );
  const [sites, setSites] = useState<Site[]>(() =>
    load<Site[]>('sites', INITIAL_SITES)
  );
  const [clients, setClients] = useState<Client[]>(() =>
    load<Client[]>('clients', INITIAL_CLIENTS)
  );
  const [clientChanges, setClientChanges] = useState<ClientRequirementChange[]>(() =>
    load<ClientRequirementChange[]>('client_changes', INITIAL_CLIENT_CHANGES)
  );
  const [materials, setMaterials] = useState<Material[]>(() =>
    load<Material[]>('materials', INITIAL_MATERIALS)
  );
  const [dealers, setDealers] = useState<Dealer[]>(() =>
    load<Dealer[]>('dealers', INITIAL_DEALERS)
  );
  const [materialRequests, setMaterialRequests] = useState<MaterialRequest[]>(() =>
    load<MaterialRequest[]>('material_requests', INITIAL_MATERIAL_REQUESTS)
  );
  const [labourWorkers, setLabourWorkers] = useState<LabourWorker[]>(() =>
    load<LabourWorker[]>('labour', INITIAL_LABOUR_WORKERS)
  );
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() =>
    load<AttendanceRecord[]>('attendance', INITIAL_ATTENDANCE)
  );
  const [dailySiteUpdates, setDailySiteUpdates] = useState<DailySiteUpdate[]>(() =>
    load<DailySiteUpdate[]>('daily_updates', INITIAL_DAILY_UPDATES)
  );
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() =>
    load<ActivityLog[]>('logs', INITIAL_ACTIVITY_LOGS)
  );
  const [alerts, setAlerts] = useState<AlertItem[]>(() =>
    load<AlertItem[]>('alerts', INITIAL_ALERTS)
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    load<ChatMessage[]>('chat_messages', INITIAL_CHAT_MESSAGES)
  );
  const [clientDecisions, setClientDecisions] = useState<ClientDecision[]>(() =>
    load<ClientDecision[]>('client_decisions', INITIAL_CLIENT_DECISIONS)
  );
  const [weeklyReports, setWeeklyReports] = useState<ClientSafeReport[]>(() =>
    load<ClientSafeReport[]>('weekly_reports', INITIAL_WEEKLY_REPORTS)
  );

  // Sync to storage on state change
  useEffect(() => { save('projects', projects); }, [projects]);
  useEffect(() => { save('sites', sites); }, [sites]);
  useEffect(() => { save('clients', clients); }, [clients]);
  useEffect(() => { save('client_changes', clientChanges); }, [clientChanges]);
  useEffect(() => { save('materials', materials); }, [materials]);
  useEffect(() => { save('dealers', dealers); }, [dealers]);
  useEffect(() => { save('material_requests', materialRequests); }, [materialRequests]);
  useEffect(() => { save('labour', labourWorkers); }, [labourWorkers]);
  useEffect(() => { save('attendance', attendanceRecords); }, [attendanceRecords]);
  useEffect(() => { save('daily_updates', dailySiteUpdates); }, [dailySiteUpdates]);
  useEffect(() => { save('logs', activityLogs); }, [activityLogs]);
  useEffect(() => { save('alerts', alerts); }, [alerts]);
  useEffect(() => { save('chat_messages', chatMessages); }, [chatMessages]);
  useEffect(() => { save('client_decisions', clientDecisions); }, [clientDecisions]);
  useEffect(() => { save('weekly_reports', weeklyReports); }, [weeklyReports]);

  // Listen to multi-tab live sync events
  useEffect(() => {
    return onLiveSync((msg) => {
      switch (msg.collection) {
        case 'projects':
          setProjects(load('projects', INITIAL_PROJECTS));
          break;
        case 'sites':
          setSites(load('sites', INITIAL_SITES));
          break;
        case 'clients':
          setClients(load('clients', INITIAL_CLIENTS));
          break;
        case 'client_changes':
          setClientChanges(load('client_changes', INITIAL_CLIENT_CHANGES));
          break;
        case 'materials':
          setMaterials(load('materials', INITIAL_MATERIALS));
          break;
        case 'dealers':
          setDealers(load('dealers', INITIAL_DEALERS));
          break;
        case 'material_requests':
          setMaterialRequests(load('material_requests', INITIAL_MATERIAL_REQUESTS));
          break;
        case 'labour':
          setLabourWorkers(load('labour', INITIAL_LABOUR_WORKERS));
          break;
        case 'attendance':
          setAttendanceRecords(load('attendance', INITIAL_ATTENDANCE));
          break;
        case 'daily_updates':
          setDailySiteUpdates(load('daily_updates', INITIAL_DAILY_UPDATES));
          break;
        case 'logs':
          setActivityLogs(load('logs', INITIAL_ACTIVITY_LOGS));
          break;
        case 'alerts':
          setAlerts(load('alerts', INITIAL_ALERTS));
          break;
        case 'chat_messages':
          setChatMessages(load('chat_messages', INITIAL_CHAT_MESSAGES));
          break;
        case 'client_decisions':
          setClientDecisions(load('client_decisions', INITIAL_CLIENT_DECISIONS));
          break;
        case 'weekly_reports':
          setWeeklyReports(load('weekly_reports', INITIAL_WEEKLY_REPORTS));
          break;
        case 'ALL':
          // Reload everything
          setProjects(load('projects', INITIAL_PROJECTS));
          setSites(load('sites', INITIAL_SITES));
          setClients(load('clients', INITIAL_CLIENTS));
          setClientChanges(load('client_changes', INITIAL_CLIENT_CHANGES));
          setMaterials(load('materials', INITIAL_MATERIALS));
          setDealers(load('dealers', INITIAL_DEALERS));
          setMaterialRequests(load('material_requests', INITIAL_MATERIAL_REQUESTS));
          setLabourWorkers(load('labour', INITIAL_LABOUR_WORKERS));
          setAttendanceRecords(load('attendance', INITIAL_ATTENDANCE));
          setDailySiteUpdates(load('daily_updates', INITIAL_DAILY_UPDATES));
          setActivityLogs(load('logs', INITIAL_ACTIVITY_LOGS));
          setAlerts(load('alerts', INITIAL_ALERTS));
          break;
      }
    });
  }, []);

  const logActivity = useCallback((action: string, details: string, siteName?: string, projectName?: string) => {
    const now = new Date();
    const timestamp = `${now.getDate().toString().padStart(2, '0')} ${now.toLocaleString('default', { month: 'short' })} ${now.getFullYear()} • ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      userName: currentUser.name,
      userRole: currentUser.role,
      action,
      details,
      timestamp,
      siteName,
      projectName,
    };
    setActivityLogs((prev) => [newLog, ...prev]);
    broadcastSync('logs', 'create');
  }, [currentUser]);

  const recalculateProjectMetrics = useCallback((
    currentMaterials: Material[],
    currentAttendance: AttendanceRecord[],
    currentLabour: LabourWorker[],
    currentUpdates: DailySiteUpdate[],
    currentSites: Site[]
  ) => {
    setProjects((prevProjects) =>
      prevProjects.map((project) => {
        const projMaterials = currentMaterials.filter((m) => m.projectId === project.id);
        const projSites = currentSites.filter((s) => s.projectId === project.id);
        const projSiteIds = projSites.map((s) => s.id);

        const totalMaterialCostUsed = projMaterials.reduce((sum, m) => sum + m.quantityUsed * m.currentRate, 0);

        const projAttendance = currentAttendance.filter((att) => projSiteIds.includes(att.siteId));
        const totalLabourCost = projAttendance.reduce((sum, att) => {
          const worker = currentLabour.find((w) => w.id === att.workerId);
          if (!worker) return sum;
          if (att.status === 'Absent') return sum;
          const regCost = att.status === 'Half Day' ? worker.dailyWage / 2 : worker.dailyWage;
          const otCost = att.overtimeHours * worker.overtimeRate;
          return sum + regCost + otCost + att.bonus;
        }, 0);

        const projUpdates = currentUpdates.filter((u) => u.projectId === project.id);
        const totalSiteExpenses = projUpdates.reduce((sum, u) => sum + (u.expenses || 0), 0);

        const actualCostCalculated = Math.round(totalMaterialCostUsed + totalLabourCost + totalSiteExpenses);

        const remainingPlannedMaterialCost = projMaterials.reduce((sum, m) => {
          const remainingQtyToProcure = Math.max(0, m.quantityPlanned - m.quantityUsed);
          return sum + remainingQtyToProcure * m.currentRate;
        }, 0);

        const delayOverhead = project.delayDays * 3500;
        const projectedFinalCostCalculated = Math.round(actualCostCalculated + remainingPlannedMaterialCost + delayOverhead);
        const avgProgress = projSites.length > 0
          ? Math.round(projSites.reduce((sum, s) => sum + s.currentProgress, 0) / projSites.length)
          : project.overallProgress;

        return {
          ...project,
          actualCost: Math.max(actualCostCalculated, project.actualCost),
          projectedFinalCost: Math.max(projectedFinalCostCalculated, project.budget),
          overallProgress: avgProgress,
        };
      })
    );
    broadcastSync('projects', 'update');
  }, []);

  const submitDailyUpdate = (updateData: Omit<DailySiteUpdate, 'id' | 'timestamp'>) => {
    const now = new Date();
    const timestamp = `${now.getDate().toString().padStart(2, '0')} ${now.toLocaleString('default', { month: 'short' })} ${now.getFullYear()} • ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const newUpdate: DailySiteUpdate = {
      ...updateData,
      id: `update-${Date.now()}`,
      timestamp,
    };

    const nextUpdates = [newUpdate, ...dailySiteUpdates];
    setDailySiteUpdates(nextUpdates);

    let nextSites = sites.map((site) => {
      if (site.id === updateData.siteId) {
        const updatedIssues = [...site.currentIssues];
        if (updateData.issues && updateData.issues.length > 0) {
          updateData.issues.forEach((iss) => {
            if (iss.trim() && !updatedIssues.includes(iss)) {
              updatedIssues.push(iss);
            }
          });
        }
        return {
          ...site,
          currentProgress: updateData.progressPercentage,
          todaysWorkSummary: updateData.todaysWork,
          todaysExpenses: updateData.expenses,
          activeLabourCount: updateData.workersPresent,
          currentIssues: updatedIssues,
        };
      }
      return site;
    });
    setSites(nextSites);

    let updatedMaterials = [...materials];
    if (updateData.materialsUsed && updateData.materialsUsed.length > 0) {
      updateData.materialsUsed.forEach((usedItem) => {
        updatedMaterials = updatedMaterials.map((mat) => {
          if (mat.siteId === updateData.siteId && mat.name.toLowerCase().includes(usedItem.materialName.toLowerCase())) {
            const newUsed = mat.quantityUsed + usedItem.qty;
            const remaining = mat.quantityReceived - newUsed - mat.wastageQuantity;
            const status: Material['status'] = remaining < 75 ? (remaining <= 20 ? 'Critical' : 'Low Stock') : 'Sufficient';

            if (status === 'Critical' || status === 'Low Stock') {
              setAlerts((prevAlerts) => [
                {
                  id: `alert-stock-${Date.now()}`,
                  type: 'MATERIAL_SHORTAGE',
                  severity: status === 'Critical' ? 'RED' : 'ORANGE',
                  title: `Stock Warning: ${mat.name}`,
                  message: `${mat.name} stock at ${updateData.siteName} is down to ${remaining} ${mat.unit}.`,
                  siteId: updateData.siteId,
                  projectId: updateData.projectId,
                  date: updateData.date,
                },
                ...prevAlerts.filter((a) => a.title !== `Stock Warning: ${mat.name}`),
              ]);
              broadcastSync('alerts', 'update');
            }

            return {
              ...mat,
              quantityUsed: newUsed,
              status,
              lastUpdatedDate: updateData.date,
              lastUpdatedBy: currentUser.name,
            };
          }
          return mat;
        });
      });
      setMaterials(updatedMaterials);
      broadcastSync('materials', 'update');
    }

    const isVoice = !!updateData.voiceTranscript;
    const actionLabel = isVoice ? 'Logged Daily Site Update (Voice)' : 'Logged Daily Site Update';
    const voiceNote = updateData.voiceTranscript ? ` [Voice Log: "${updateData.voiceTranscript}"]` : '';
    const matDetails = updateData.materialsUsed && updateData.materialsUsed.length > 0
      ? `, Used: ${updateData.materialsUsed.map((m) => `${m.qty} ${m.unit} ${m.materialName}`).join(', ')}`
      : '';

    logActivity(
      actionLabel,
      `Workers present: ${updateData.workersPresent}${matDetails}, Progress: ${updateData.progressPercentage}%. Work: "${updateData.todaysWork.substring(0, 80)}"${voiceNote}`,
      updateData.siteName,
      updateData.projectName
    );

    recalculateProjectMetrics(updatedMaterials, attendanceRecords, labourWorkers, nextUpdates, nextSites);
    const syncToast = isVoice
      ? `New voice daily log from ${currentUser.name.split(' ')[0]}: "${updateData.voiceTranscript.substring(0, 45)}..."`
      : `Daily update logged for ${updateData.siteName} by ${currentUser.name}`;
    broadcastSync('daily_updates', 'create', syncToast);
    broadcastSync('sites', 'update');

    if (adapter.backendType === 'supabase') {
      adapter.submitDailyUpdate(updateData).catch((err) => console.warn('[Supabase Sync]', err));
    }
  };

  const createMaterialRequest = (req: Omit<MaterialRequest, 'id' | 'requestedDate' | 'status'>) => {
    const today = new Date().toISOString().split('T')[0];
    const newReq: MaterialRequest = {
      ...req,
      id: `req-${Date.now()}`,
      requestedDate: today,
      status: 'Pending Review',
      requestedByRole: 'Site Supervisor',
    };
    setMaterialRequests((prev) => [newReq, ...prev]);

    if (adapter.backendType === 'supabase') {
      adapter.createMaterialRequest(req).catch((err) => console.warn('[Supabase Sync]', err));
    }

    logActivity(
      'Created Material Request',
      `Requested ${req.requiredQuantity} ${req.unit} of ${req.materialName} (Current Stock: ${req.currentStock || 0} ${req.unit}, Priority: ${req.priority}, Reason: ${req.reason})`,
      req.siteName,
      req.projectName
    );

    setAlerts((prev) => [
      {
        id: `alert-req-${Date.now()}`,
        type: 'MATERIAL_SHORTAGE',
        severity: req.priority === 'High' ? 'RED' : 'ORANGE',
        title: `New Material Request: ${req.materialName}`,
        message: `${req.requestedBy} raised request for ${req.requiredQuantity} ${req.unit} of ${req.materialName} at ${req.siteName}.`,
        siteId: req.siteId,
        projectId: req.projectId,
        date: today,
      },
      ...prev,
    ]);

    broadcastSync(
      'material_requests',
      'create',
      `New material request from ${currentUser.name.split(' ')[0]}: ${req.requiredQuantity} ${req.unit} ${req.materialName}`
    );
    broadcastSync('alerts', 'update');
  };

  const updateMaterialRequestStatus = (requestId: string, status: MaterialRequest['status']) => {
    setMaterialRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          logActivity(
            `Material Request Status Updated to ${status}`,
            `${r.materialName} request (${r.requiredQuantity} ${r.unit}) status set to ${status}`,
            r.siteName,
            r.projectName
          );
          return { ...r, status };
        }
        return r;
      })
    );
    broadcastSync('material_requests', 'update');
  };

  const approveMaterialRequest = (requestId: string, contractorNotes?: string) => {
    if (currentUser.role !== 'CONTRACTOR') {
      showToast('Authorization Error: Site Supervisors cannot approve material requests.', 'warning');
      return;
    }
    setMaterialRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          logActivity(
            'Material Request Approved',
            `Material request for ${r.requiredQuantity} ${r.unit} of ${r.materialName} approved by ${currentUser.name} (Contractor). ${contractorNotes ? `Notes: ${contractorNotes}` : ''}`,
            r.siteName,
            r.projectName
          );
          return {
            ...r,
            status: 'Approved',
            contractorNotes: contractorNotes || r.contractorNotes,
            approvedQuantity: r.requiredQuantity,
          };
        }
        return r;
      })
    );
    broadcastSync('material_requests', 'update', `Material request approved by ${currentUser.name.split(' ')[0]}`);

    if (adapter.backendType === 'supabase') {
      adapter.approveMaterialRequest(requestId, undefined, contractorNotes).catch((err) => console.warn('[Supabase Sync]', err));
    }
  };

  const modifyMaterialRequest = (requestId: string, approvedQuantity: number, modifiedReason?: string) => {
    if (currentUser.role !== 'CONTRACTOR') {
      showToast('Authorization Error: Site Supervisors cannot modify material requests.', 'warning');
      return;
    }
    setMaterialRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          logActivity(
            'Material Request Modified',
            `Quantity modified from ${r.requiredQuantity} to ${approvedQuantity} ${r.unit} by ${currentUser.name} (Contractor). Reason: ${modifiedReason || 'Budget adjustment'}`,
            r.siteName,
            r.projectName
          );
          return {
            ...r,
            status: 'Modified & Approved',
            approvedQuantity,
            modifiedReason,
          };
        }
        return r;
      })
    );
    broadcastSync('material_requests', 'update', `Material request modified to ${approvedQuantity} by ${currentUser.name.split(' ')[0]}`);
  };

  const rejectMaterialRequest = (requestId: string, reason?: string) => {
    if (currentUser.role !== 'CONTRACTOR') {
      showToast('Authorization Error: Site Supervisors cannot reject material requests.', 'warning');
      return;
    }
    setMaterialRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          logActivity(
            'Material Request Rejected',
            `Material request for ${r.requiredQuantity} ${r.unit} of ${r.materialName} rejected by ${currentUser.name} (Contractor). ${reason ? `Reason: ${reason}` : ''}`,
            r.siteName,
            r.projectName
          );
          return {
            ...r,
            status: 'Rejected',
            contractorNotes: reason || r.contractorNotes,
          };
        }
        return r;
      })
    );
    broadcastSync('material_requests', 'update', `Material request rejected by ${currentUser.name.split(' ')[0]}`);
  };

  const advanceRequestToProcurement = (requestId: string, dealerName?: string) => {
    setMaterialRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          logActivity(
            'Material Order Placed',
            `Procurement ordered for ${r.approvedQuantity || r.requiredQuantity} ${r.unit} of ${r.materialName} with dealer ${dealerName || r.dealerName || 'Supplier'}`,
            r.siteName,
            r.projectName
          );
          return {
            ...r,
            status: 'Awaiting Delivery Confirmation',
            dealerName: dealerName || r.dealerName,
          };
        }
        return r;
      })
    );
    broadcastSync('material_requests', 'update', `Procurement ordered with dealer ${dealerName || 'Supplier'}`);
  };

  const confirmMaterialDelivery = (requestId: string, confirmation: DeliveryConfirmation) => {
    let targetReq: MaterialRequest | undefined;

    setMaterialRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          targetReq = r;
          return {
            ...r,
            status: 'Received & Verified',
            deliveryConfirmation: confirmation,
          };
        }
        return r;
      })
    );

    if (targetReq) {
      const siteId = targetReq.siteId;
      const matName = targetReq.materialName.toLowerCase();
      let matUpdated = false;

      const updatedMaterials = materials.map((m) => {
        if (m.siteId === siteId && (m.id === targetReq?.materialId || m.name.toLowerCase().includes(matName))) {
          matUpdated = true;
          const newReceived = m.quantityReceived + confirmation.receivedQuantity;
          const remaining = newReceived - m.quantityUsed - m.wastageQuantity;
          const status: Material['status'] = remaining < 75 ? (remaining <= 20 ? 'Critical' : 'Low Stock') : 'Sufficient';

          return {
            ...m,
            quantityReceived: newReceived,
            status,
            lastUpdatedDate: confirmation.receivedDate,
            lastUpdatedBy: currentUser.name,
          };
        }
        return m;
      });

      if (matUpdated) {
        setMaterials(updatedMaterials);
        broadcastSync('materials', 'update');
      }

      logActivity(
        'Material Received and Verified',
        `Received ${confirmation.receivedQuantity} ${targetReq.unit} of ${targetReq.materialName} at ${targetReq.siteName} (Ordered: ${confirmation.expectedQuantity}, Short: ${confirmation.shortQuantity}). Site stock updated. Verified by ${currentUser.name} (${currentUser.role}).`,
        targetReq.siteName,
        targetReq.projectName
      );
    }

    broadcastSync('material_requests', 'update', `Material delivery confirmed at site by ${currentUser.name.split(' ')[0]}`);

    if (adapter.backendType === 'supabase') {
      adapter.confirmMaterialDelivery(requestId, confirmation).catch((err) => console.warn('[Supabase Sync]', err));
    }
  };

  const recordAttendance = (recordData: Omit<AttendanceRecord, 'id'>) => {
    const newRecord: AttendanceRecord = {
      ...recordData,
      id: `att-${Date.now()}`,
    };
    const updatedAttendance = [newRecord, ...attendanceRecords];
    setAttendanceRecords(updatedAttendance);

    if (adapter.backendType === 'supabase') {
      adapter.recordAttendance(recordData).catch((err) => console.warn('[Supabase Sync]', err));
    }

    const targetSite = sites.find((s) => s.id === recordData.siteId);
    const isVoice = !!recordData.voiceTranscript;
    const actionLabel = isVoice ? 'Recorded Labour Attendance (Voice)' : 'Recorded Labour Attendance';

    // Extract or infer worker count
    let workerCount = recordData.workerCount;
    if (!workerCount) {
      const match = recordData.workerName.match(/\b(\d+)\b/);
      if (match) {
        workerCount = parseInt(match[1]);
      } else {
        workerCount = 1;
      }
    }

    const countLabel = workerCount > 1
      ? `${workerCount} ${recordData.category} workers`
      : recordData.workerName;
    const voiceNote = recordData.voiceTranscript ? ` [Voice Log: "${recordData.voiceTranscript}"]` : '';

    logActivity(
      actionLabel,
      `${countLabel} (Headcount: ${workerCount}) marked ${recordData.status}. Regular: ${recordData.regularHours} hrs, OT: ${recordData.overtimeHours} hrs, Bonus: ₹${recordData.bonus}${voiceNote}`,
      targetSite?.name,
      targetSite ? projects.find((p) => p.id === targetSite.projectId)?.name : undefined
    );

    recalculateProjectMetrics(materials, updatedAttendance, labourWorkers, dailySiteUpdates, sites);
    const syncToast = isVoice
      ? `Voice attendance logged: ${workerCount} workers marked ${recordData.status}`
      : `Labour attendance recorded: ${countLabel}`;
    broadcastSync('attendance', 'create', syncToast);
  };

  const updateMaterialUsage = (materialId: string, additionalUsed: number, wastage: number, voiceTranscript?: string) => {
    let targetMat: Material | undefined;
    const updated = materials.map((m) => {
      if (m.id === materialId) {
        targetMat = m;
        const newUsed = m.quantityUsed + additionalUsed;
        const newWastage = m.wastageQuantity + wastage;
        const remaining = m.quantityReceived - newUsed - newWastage;
        const status: Material['status'] = remaining < 75 ? (remaining <= 20 ? 'Critical' : 'Low Stock') : 'Sufficient';
        return {
          ...m,
          quantityUsed: newUsed,
          wastageQuantity: newWastage,
          status,
          lastUpdatedDate: new Date().toISOString().split('T')[0],
          lastUpdatedBy: currentUser.name,
        };
      }
      return m;
    });

    setMaterials(updated);

    if (targetMat) {
      const site = sites.find((s) => s.id === targetMat?.siteId);
      const isVoice = !!voiceTranscript;
      const actionLabel = isVoice ? 'Updated Material Stock (Voice)' : 'Updated Material Stock';
      const voiceNote = voiceTranscript ? ` [Voice Log: "${voiceTranscript}"]` : '';
      logActivity(
        actionLabel,
        `${targetMat.name} usage increased by ${additionalUsed} ${targetMat.unit}, Wastage: +${wastage} ${targetMat.unit}. Remaining stock: ${targetMat.quantityReceived - targetMat.quantityUsed - additionalUsed - targetMat.wastageQuantity - wastage} ${targetMat.unit}${voiceNote}`,
        site?.name,
        projects.find((p) => p.id === targetMat?.projectId)?.name
      );
    }

    recalculateProjectMetrics(updated, attendanceRecords, labourWorkers, dailySiteUpdates, sites);
    broadcastSync('materials', 'update');
  };

  const receiveMaterialStock = (materialId: string, additionalReceived: number, voiceTranscript?: string) => {
    let targetMat: Material | undefined;
    let newTotal = 0;
    const updated = materials.map((m) => {
      if (m.id === materialId) {
        targetMat = m;
        newTotal = m.quantityReceived + additionalReceived;
        const remaining = newTotal - m.quantityUsed - m.wastageQuantity;
        const status: Material['status'] = remaining < 75 ? (remaining <= 20 ? 'Critical' : 'Low Stock') : 'Sufficient';
        return {
          ...m,
          quantityReceived: newTotal,
          status,
          lastUpdatedDate: new Date().toISOString().split('T')[0],
          lastUpdatedBy: currentUser.name,
        };
      }
      return m;
    });

    setMaterials(updated);

    if (targetMat) {
      const site = sites.find((s) => s.id === targetMat?.siteId);
      const isVoice = !!voiceTranscript;
      const actionLabel = isVoice ? 'Material Received and Verified (Voice)' : 'Material Received and Verified';
      const voiceNote = voiceTranscript ? ` [Voice Log: "${voiceTranscript}"]` : '';
      logActivity(
        actionLabel,
        `Received ${additionalReceived} ${targetMat.unit} of ${targetMat.name} at ${site?.name || 'site'}. Total received: ${newTotal} ${targetMat.unit}, Available: ${newTotal - targetMat.quantityUsed - targetMat.wastageQuantity} ${targetMat.unit}.${voiceNote}`,
        site?.name,
        projects.find((p) => p.id === targetMat?.projectId)?.name
      );
    }

    recalculateProjectMetrics(updated, attendanceRecords, labourWorkers, dailySiteUpdates, sites);
    const syncToast = `Stock received: +${additionalReceived} ${targetMat?.unit || 'units'} ${targetMat?.name?.split(' ')[0] || 'Material'}`;
    broadcastSync('materials', 'update', syncToast);
  };

  const updateMaterialRate = (materialId: string, newRate: number, dealerName?: string, reason?: string) => {
    const today = new Date().toISOString().split('T')[0];
    let targetMat: Material | undefined;
    const updated = materials.map((m) => {
      if (m.id === materialId) {
        targetMat = m;
        const historyEntry = {
          date: today,
          previousRate: m.currentRate,
          newRate,
          dealerName: dealerName || m.dealerName,
          reason: reason || 'Market rate revision',
        };
        return {
          ...m,
          currentRate: newRate,
          lastUpdatedDate: today,
          lastUpdatedBy: currentUser.name,
          rateHistory: [historyEntry, ...m.rateHistory],
        };
      }
      return m;
    });

    setMaterials(updated);

    if (targetMat) {
      const rateDiff = newRate - targetMat.currentRate;
      const sign = rateDiff >= 0 ? '+' : '';
      logActivity(
        'Updated Material Market Rate',
        `${targetMat.name} rate changed from ₹${targetMat.currentRate} to ₹${newRate}/${targetMat.unit} (${sign}₹${rateDiff}). Tagged as Last Updated Rate.`,
        sites.find((s) => s.id === targetMat?.siteId)?.name,
        projects.find((p) => p.id === targetMat?.projectId)?.name
      );

      if (rateDiff > 0) {
        setAlerts((prev) => [
          {
            id: `alert-rate-${Date.now()}`,
            type: 'COST_OVERRUN',
            severity: 'ORANGE',
            title: `Material Price Increase: ${targetMat?.name}`,
            message: `${targetMat?.name} rate increased by ₹${rateDiff}/${targetMat?.unit}. Future procurement cost will rise.`,
            projectId: targetMat?.projectId,
            date: today,
          },
          ...prev,
        ]);
        broadcastSync('alerts', 'update');
      }
    }

    recalculateProjectMetrics(updated, attendanceRecords, labourWorkers, dailySiteUpdates, sites);
    broadcastSync('materials', 'update', `Material rate updated for ${targetMat?.name}`);
  };

  const logClientChange = (changeData: Omit<ClientRequirementChange, 'id'>) => {
    const newChange: ClientRequirementChange = {
      ...changeData,
      id: `change-${Date.now()}`,
    };
    setClientChanges((prev) => [newChange, ...prev]);

    if (changeData.approvalStatus === 'Approved') {
      setProjects((prevProjects) =>
        prevProjects.map((p) => {
          if (p.id === changeData.projectId) {
            return {
              ...p,
              contractValue: p.contractValue + changeData.estimatedAdditionalCost,
              budget: p.budget + changeData.estimatedAdditionalCost,
              delayDays: p.delayDays + changeData.estimatedAdditionalDays,
            };
          }
          return p;
        })
      );
      broadcastSync('projects', 'update');
    }

    const proj = projects.find((p) => p.id === changeData.projectId);
    logActivity(
      'Logged Client Requirement Change',
      `Client "${changeData.requestedBy}" requested change: ${changeData.description} (+₹${changeData.estimatedAdditionalCost.toLocaleString('en-IN')}, +${changeData.estimatedAdditionalDays} days). Status: ${changeData.approvalStatus}`,
      undefined,
      proj?.name
    );
    broadcastSync('client_changes', 'create');
  };

  const addLabourWorker = (worker: Omit<LabourWorker, 'id'>) => {
    const newWorker: LabourWorker = {
      ...worker,
      id: `lab-${Date.now()}`,
    };
    setLabourWorkers((prev) => [...prev, newWorker]);
    logActivity('Added New Labour Worker', `${worker.name} (${worker.category}) daily wage ₹${worker.dailyWage}`);
    broadcastSync('labour', 'create');
  };

  const addMaterial = (matData: Omit<Material, 'id' | 'lastUpdatedDate' | 'lastUpdatedBy' | 'rateHistory' | 'status'>) => {
    const today = new Date().toISOString().split('T')[0];
    const remaining = matData.quantityReceived - matData.quantityUsed - matData.wastageQuantity;
    const status: Material['status'] = remaining < 75 ? (remaining <= 20 ? 'Critical' : 'Low Stock') : 'Sufficient';

    const newMat: Material = {
      ...matData,
      id: `mat-${Date.now()}`,
      lastUpdatedDate: today,
      lastUpdatedBy: currentUser.name,
      status,
      rateHistory: [
        {
          date: today,
          previousRate: matData.currentRate,
          newRate: matData.currentRate,
          dealerName: matData.dealerName,
          reason: 'Initial setup rate',
        },
      ],
    };

    setMaterials((prev) => [...prev, newMat]);
    logActivity('Added New Material Record', `${newMat.name} (${newMat.quantityPlanned} ${newMat.unit} planned)`);
    broadcastSync('materials', 'create');
  };

  const addProject = (projData: Omit<Project, 'id' | 'overallProgress' | 'actualCost' | 'projectedFinalCost' | 'daysElapsed' | 'daysRemaining' | 'delayDays'>) => {
    const newProj: Project = {
      ...projData,
      id: `proj-${Date.now()}`,
      overallProgress: 0,
      actualCost: 0,
      projectedFinalCost: projData.budget,
      daysElapsed: 1,
      daysRemaining: 90,
      delayDays: 0,
    };
    setProjects((prev) => [...prev, newProj]);
    logActivity('Created New Project', `Project "${projData.name}" with budget ₹${projData.budget.toLocaleString('en-IN')}`);
    broadcastSync('projects', 'create');
  };

  const addSite = (siteData: Omit<Site, 'id' | 'currentProgress' | 'activeLabourCount' | 'todaysExpenses' | 'currentIssues' | 'pendingRequirements'>) => {
    const newSite: Site = {
      ...siteData,
      id: `site-${Date.now()}`,
      currentProgress: 0,
      activeLabourCount: 0,
      todaysExpenses: 0,
      currentIssues: [],
      pendingRequirements: [],
    };

    setSites((prev) => [...prev, newSite]);
    setProjects((prevProjects) =>
      prevProjects.map((p) => {
        if (p.id === siteData.projectId) {
          return {
            ...p,
            siteIds: [...p.siteIds, newSite.id],
          };
        }
        return p;
      })
    );

    logActivity('Created New Construction Site', `Site "${siteData.name}" added to project`, siteData.name);
    broadcastSync('sites', 'create');
    broadcastSync('projects', 'update');
  };

  const sendChatMessage = (msgData: Omit<ChatMessage, 'id' | 'createdAt' | 'status'>) => {
    // Detect price, cost, or dispute triggers for auto-escalation
    const disputeRegex = /\b(cost|price|rate|margin|profit|dispute|delay|refund|overcharge|expensive)\b/i;
    const isDispute = disputeRegex.test(msgData.content);

    const newMsg: ChatMessage = {
      ...msgData,
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(7)}`,
      createdAt: new Date().toISOString(),
      status: 'delivered',
      metadata: {
        ...msgData.metadata,
        isDisputeFlagged: isDispute || msgData.metadata?.isDisputeFlagged,
      },
    };

    setChatMessages((prev) => [...prev, newMsg]);
    broadcastSync('chat_messages', 'create');

    // Queue in outbox for backend sync
    enqueueOutboxAction('SEND_CHAT_MESSAGE', {
      thread_id: newMsg.threadId,
      sender_role: newMsg.senderRole,
      sender_name: newMsg.senderName,
      message_type: newMsg.messageType,
      content: newMsg.content,
      metadata: newMsg.metadata,
    }).catch(() => {});

    // Multi-channel notification dispatch
    const targetProject = projects.find((p) => p.id === newMsg.projectId);
    const targetClient = clients.find((c) => c.projectId === newMsg.projectId);

    if (newMsg.senderRole === 'CLIENT') {
      dispatchNotification(
        {
          role: 'CONTRACTOR',
          name: 'Omkar (Contractor)',
          phone: '+91 99234 55667',
        },
        {
          event: isDispute ? 'DISPUTE_ESCALATED' : 'CLIENT_DECISION_RECORDED',
          title: isDispute ? '⚠️ Client Query Escalated' : `💬 Message from ${newMsg.senderName}`,
          body: newMsg.content.slice(0, 120),
          actionUrl: '#/client-room',
        }
      );
    } else {
      dispatchNotification(
        {
          role: 'CLIENT',
          name: targetClient?.name || 'Property Owner',
          phone: targetClient?.phone,
        },
        {
          event: newMsg.messageType === 'PAYMENT_REQUEST' ? 'PAYMENT_REQUESTED' : 'WEEKLY_REPORT_READY',
          title: `💬 Update on ${targetProject?.name || 'Site'}`,
          body: newMsg.content.slice(0, 120),
          actionUrl: '#/client-portal',
        }
      );
    }
  };

  const updateMessageStatus = (msgId: string, status: MessageDeliveryStatus) => {
    setChatMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, status } : m))
    );
    broadcastSync('chat_messages', 'update');
  };

  const recordClientDecision = (decisionData: Omit<ClientDecision, 'id' | 'decidedAt'>) => {
    const newDecision: ClientDecision = {
      ...decisionData,
      id: `dec-${Date.now()}`,
      decidedAt: new Date().toISOString(),
    };
    setClientDecisions((prev) => [newDecision, ...prev]);
    broadcastSync('client_decisions', 'create');

    logActivity(
      'Recorded Client Decision',
      `[${decisionData.category}] ${decisionData.title}: ${decisionData.selectedOption} (${decisionData.status}) by ${decisionData.decidedBy}`
    );

    adapter.recordClientDecision(
      decisionData.changeOrderId || 'change-1',
      decisionData.status === 'Rejected' ? 'Rejected' : 'Approved',
      decisionData.selectedOption
    ).catch(() => {});

    dispatchNotification(
      {
        role: 'CONTRACTOR',
        name: 'Omkar (Contractor)',
        phone: '+91 99234 55667',
      },
      {
        event: 'CLIENT_DECISION_RECORDED',
        title: `Client Decision: ${decisionData.title}`,
        body: `Client selected "${decisionData.selectedOption}". Status: ${decisionData.status}`,
        actionUrl: '#/client-room',
      }
    );
  };

  const generateWeeklyReport = (projectId: string): ClientSafeReport => {
    const proj = projects.find((p) => p.id === projectId);
    const client = clients.find((c) => c.projectId === projectId);
    const updates = dailySiteUpdates.filter((u) => u.projectId === projectId);

    const weekCount = weeklyReports.filter((r) => r.projectId === projectId).length + 1;
    const workItems = updates.slice(0, 4).map((u) => u.todaysWork);

    const contractVal = proj?.contractValue || 1250000;
    const paidVal = client?.paidAmount || 850000;
    const retentionVal = Math.round(contractVal * 0.05);

    const newReport: ClientSafeReport = {
      id: `rep-${projectId}-wk${weekCount}`,
      projectId,
      projectName: proj?.name || 'Site Project',
      weekNumber: weekCount,
      weekStartDate: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
      weekEndDate: new Date().toISOString().split('T')[0],
      workSummary: workItems.length > 0 ? workItems : ['Core structural and electrical piping completed.'],
      milestones: [
        { name: 'Advance & Mobilization', percentage: 100, targetDate: '2026-09-28', isComplete: true },
        { name: 'Demolition & Conduit Grooving', percentage: 100, targetDate: '2026-10-04', isComplete: true },
        { name: 'Brickwork & Internal Plastering', percentage: 80, targetDate: '2026-10-14', isComplete: false },
        { name: 'Flooring & Tiling Work', percentage: 25, targetDate: '2026-10-24', isComplete: false },
        { name: 'Handover & Final Retention', percentage: 0, targetDate: '2026-11-15', isComplete: false },
      ],
      upcomingMilestones: [
        { name: 'Brickwork & Internal Plastering', targetDate: '2026-10-14' },
        { name: 'Flooring & Tiling Work', targetDate: '2026-10-24' },
      ],
      photos: [
        {
          url: 'https://images.unsplash.com/photo-1541888946425-d0fbb186f5f8?auto=format&fit=crop&q=80&w=600',
          caption: 'Conduit laying & floor leveling verified',
          date: new Date().toISOString().split('T')[0],
        },
      ],
      financialSummary: {
        totalContractValue: contractVal,
        totalPaid: paidVal,
        pendingAmount: Math.max(0, contractVal - paidVal),
        retentionAmount: retentionVal,
      },
      decisionsNeeded: ['Sanitary fittings final selection'],
      generatedAt: new Date().toISOString(),
    };

    setWeeklyReports((prev) => [newReport, ...prev]);
    broadcastSync('weekly_reports', 'create');

    logActivity(
      'Generated Client Weekly Report',
      `Week ${weekCount} progress report compiled for ${proj?.name}. All contractor buy-rates and margins excluded.`
    );

    dispatchNotification(
      {
        role: 'CLIENT',
        name: client?.name || 'Property Owner',
        phone: client?.phone,
      },
      {
        event: 'WEEKLY_REPORT_READY',
        title: `📑 Weekly Report #WK-${weekCount} Ready`,
        body: `Your verified site progress report for ${proj?.name} is ready to view.`,
        actionUrl: '#/client-portal',
      }
    );

    return newReport;
  };

  const recordClientPayment = (
    projectId: string,
    payment: { amount: number; paymentMode: string; referenceNumber: string; receiptUrl?: string; milestoneId?: string }
  ) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.projectId === projectId) {
          return {
            ...c,
            paidAmount: c.paidAmount + payment.amount,
          };
        }
        return c;
      })
    );

    logActivity(
      'Recorded Client Payment',
      `Received ₹${payment.amount.toLocaleString('en-IN')} via ${payment.paymentMode} (Ref/UTR: ${payment.referenceNumber})`
    );

    broadcastSync('clients', 'update');

    dispatchNotification(
      {
        role: 'CONTRACTOR',
        name: 'Omkar (Contractor)',
        phone: '+91 99234 55667',
      },
      {
        event: 'CLIENT_PAYMENT_UPLOADED',
        title: `💰 Payment of ₹${payment.amount.toLocaleString('en-IN')} Recorded`,
        body: `Payment via ${payment.paymentMode} (UTR: ${payment.referenceNumber}) logged successfully.`,
        actionUrl: '#/contracts',
      }
    );
  };

  const resetToDemoData = useCallback(() => {
    clearAll();
    setProjects(INITIAL_PROJECTS);
    setSites(INITIAL_SITES);
    setClients(INITIAL_CLIENTS);
    setClientChanges(INITIAL_CLIENT_CHANGES);
    setMaterials(INITIAL_MATERIALS);
    setDealers(INITIAL_DEALERS);
    setMaterialRequests(INITIAL_MATERIAL_REQUESTS);
    setLabourWorkers(INITIAL_LABOUR_WORKERS);
    setAttendanceRecords(INITIAL_ATTENDANCE);
    setDailySiteUpdates(INITIAL_DAILY_UPDATES);
    setActivityLogs(INITIAL_ACTIVITY_LOGS);
    setAlerts(INITIAL_ALERTS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setClientDecisions(INITIAL_CLIENT_DECISIONS);
    setWeeklyReports(INITIAL_WEEKLY_REPORTS);
    setCurrentUser(USERS[0]);
    broadcastSync('ALL', 'reset', 'Demo data reset to default seed state across all tabs.');
    showToast('Demo data reset to defaults.', 'success');
  }, [setCurrentUser]);

  const exportDataJson = useCallback(() => {
    return exportAllData();
  }, []);

  const importDataJson = useCallback((jsonString: string) => {
    const result = importAllData(jsonString);
    if (result.success) {
      setProjects(load('projects', INITIAL_PROJECTS));
      setSites(load('sites', INITIAL_SITES));
      setClients(load('clients', INITIAL_CLIENTS));
      setClientChanges(load('client_changes', INITIAL_CLIENT_CHANGES));
      setMaterials(load('materials', INITIAL_MATERIALS));
      setDealers(load('dealers', INITIAL_DEALERS));
      setMaterialRequests(load('material_requests', INITIAL_MATERIAL_REQUESTS));
      setLabourWorkers(load('labour', INITIAL_LABOUR_WORKERS));
      setAttendanceRecords(load('attendance', INITIAL_ATTENDANCE));
      setDailySiteUpdates(load('daily_updates', INITIAL_DAILY_UPDATES));
      setActivityLogs(load('logs', INITIAL_ACTIVITY_LOGS));
      setAlerts(load('alerts', INITIAL_ALERTS));
      broadcastSync('ALL', 'import', 'Imported new data bundle from JSON.');
      showToast('Import successful!', 'success');
    }
    return result;
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        switchUser,
        signOut,
        backendType: adapter.backendType,
        pendingOutboxCount,
        flushOutboxNow,
        projects,
        sites,
        clients,
        clientChanges,
        materials,
        dealers,
        materialRequests,
        labourWorkers,
        attendanceRecords,
        dailySiteUpdates,
        activityLogs,
        alerts,
        submitDailyUpdate,
        createMaterialRequest,
        updateMaterialRequestStatus,
        approveMaterialRequest,
        modifyMaterialRequest,
        rejectMaterialRequest,
        advanceRequestToProcurement,
        confirmMaterialDelivery,
        receiveMaterialStock,
        recordAttendance,
        updateMaterialUsage,
        updateMaterialRate,
        logClientChange,
        addLabourWorker,
        addMaterial,
        addProject,
        addSite,
        chatMessages,
        clientDecisions,
        weeklyReports,
        sendChatMessage,
        updateMessageStatus,
        recordClientDecision,
        generateWeeklyReport,
        recordClientPayment,
        resetToDemoData,
        exportDataJson,
        importDataJson,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
