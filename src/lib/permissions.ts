import {
  User,
  UserRole,
  Site,
  Project,
  Material,
  LabourWorker,
  MaterialRequest,
  DailySiteUpdate,
  ActivityLog,
} from '../types';

export type PermissionAction =
  | 'view_financials'
  | 'approve_material_request'
  | 'reject_material_request'
  | 'modify_material_request'
  | 'update_material_rate'
  | 'add_material'
  | 'view_dealer_payments'
  | 'log_client_change'
  | 'view_client_details'
  | 'view_cost_overruns'
  | 'view_wage_rates'
  | 'view_labour_bonuses'
  | 'add_project'
  | 'add_site'
  | 'raise_material_request'
  | 'confirm_material_delivery'
  | 'record_attendance'
  | 'submit_daily_update'
  | 'use_voice_assistant';

export interface NavItemConfig {
  id: string;
  label: string;
  hash: string;
  allowedRoles: UserRole[];
  badgeKey?: 'pendingRequests' | 'criticalAlerts';
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    hash: '#/dashboard',
    allowedRoles: ['CONTRACTOR', 'SUBCONTRACTOR'],
  },
  {
    id: 'projects',
    label: 'Projects & Sites',
    hash: '#/projects',
    allowedRoles: ['CONTRACTOR', 'SUBCONTRACTOR'],
  },
  {
    id: 'materials',
    label: 'Materials Stock',
    hash: '#/materials',
    allowedRoles: ['CONTRACTOR', 'SUBCONTRACTOR'],
    badgeKey: 'pendingRequests',
  },
  {
    id: 'labour',
    label: 'Labour & Wages',
    hash: '#/labour',
    allowedRoles: ['CONTRACTOR', 'SUBCONTRACTOR'],
  },
  {
    id: 'cost-engine',
    label: 'Cost Overruns',
    hash: '#/cost-engine',
    allowedRoles: ['CONTRACTOR'], // Hidden & forbidden for Site Supervisor
    badgeKey: 'criticalAlerts',
  },
  {
    id: 'cash-plan',
    label: 'Cash Plan',
    hash: '#/cash-plan',
    allowedRoles: ['CONTRACTOR'], // Owner only
  },
  {
    id: 'contracts',
    label: 'Contracts & Milestones',
    hash: '#/contracts',
    allowedRoles: ['CONTRACTOR'],
  },
  {
    id: 'client-room',
    label: 'Client Room',
    hash: '#/client-room',
    allowedRoles: ['CONTRACTOR'],
  },
  {
    id: 'client-portal',
    label: 'Client Portal',
    hash: '#/client-portal',
    allowedRoles: ['CLIENT'],
  },
  {
    id: 'audit-log',
    label: 'Audit Log',
    hash: '#/audit-log',
    allowedRoles: ['CONTRACTOR', 'SUBCONTRACTOR'],
  },
];

/**
 * Check if a user has permission to perform an action
 */
export function can(user: User, action: PermissionAction): boolean {
  if (user.role === 'CONTRACTOR') {
    // Contractor has full control
    return true;
  }

  if (user.role === 'CLIENT') {
    // Client cannot perform operational site tasks
    return false;
  }

  // Site Supervisor (SUBCONTRACTOR) permissions
  switch (action) {
    case 'raise_material_request':
    case 'confirm_material_delivery':
    case 'record_attendance':
    case 'submit_daily_update':
    case 'use_voice_assistant':
      return true;

    case 'view_financials':
    case 'approve_material_request':
    case 'reject_material_request':
    case 'modify_material_request':
    case 'update_material_rate':
    case 'add_material':
    case 'view_dealer_payments':
    case 'log_client_change':
    case 'view_client_details':
    case 'view_cost_overruns':
    case 'view_wage_rates':
    case 'view_labour_bonuses':
    case 'add_project':
    case 'add_site':
    default:
      return false;
  }
}

/**
 * Data-scoping helpers (eliminates fuzzy supervisorName text matching)
 */

export function sitesFor(user: User, sites: Site[]): Site[] {
  if (user.role === 'CONTRACTOR') return sites;
  if (user.role === 'CLIENT') return [];

  return sites.filter((site) => {
    if (user.assignedSiteIds?.includes(site.id)) return true;
    if (site.supervisorId === user.id) return true;
    return false;
  });
}

export function projectsFor(user: User, projects: Project[], sites: Site[]): Project[] {
  if (user.role === 'CONTRACTOR') return projects;

  const mySites = sitesFor(user, sites);
  const mySiteProjectIds = new Set(mySites.map((s) => s.projectId));

  return projects.filter((project) => {
    if (user.assignedProjectIds?.includes(project.id)) return true;
    if (mySiteProjectIds.has(project.id)) return true;
    return false;
  });
}

export function materialsFor(user: User, materials: Material[], sites: Site[]): Material[] {
  if (user.role === 'CONTRACTOR') return materials;

  const mySiteIds = new Set(sitesFor(user, sites).map((s) => s.id));
  return materials.filter((m) => mySiteIds.has(m.siteId));
}

export function workersFor(user: User, workers: LabourWorker[], sites: Site[]): LabourWorker[] {
  if (user.role === 'CONTRACTOR') return workers;

  const mySiteIds = new Set(sitesFor(user, sites).map((s) => s.id));
  return workers.filter((w) => mySiteIds.has(w.siteId));
}

export function requestsFor(user: User, requests: MaterialRequest[], sites: Site[]): MaterialRequest[] {
  if (user.role === 'CONTRACTOR') return requests;

  const mySiteIds = new Set(sitesFor(user, sites).map((s) => s.id));
  return requests.filter((r) => mySiteIds.has(r.siteId));
}

export function updatesFor(user: User, updates: DailySiteUpdate[], sites: Site[]): DailySiteUpdate[] {
  if (user.role === 'CONTRACTOR') return updates;

  const mySiteIds = new Set(sitesFor(user, sites).map((s) => s.id));
  return updates.filter((u) => mySiteIds.has(u.siteId));
}

export function logsFor(user: User, logs: ActivityLog[]): ActivityLog[] {
  if (user.role === 'CONTRACTOR') return logs;

  return logs.filter((log) => log.userName === user.name);
}
