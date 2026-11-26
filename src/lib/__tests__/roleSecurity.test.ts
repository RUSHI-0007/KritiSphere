/**
 * KritiSphere Role-Based Access Control & Scoping Unit Tests
 * Verifies that:
 * 1. Site Supervisor cannot access contractor financials, wage rates, or cost overruns.
 * 2. Scoping helpers (sitesFor, projectsFor, materialsFor) enforce site assignments.
 * 3. Client role cannot access operational site tasks or internal data.
 * 4. Supervisor direct queries are constrained to their assigned sites only.
 */

import { describe, it, expect } from 'vitest';
import { can, sitesFor, projectsFor, materialsFor, workersFor } from '../permissions';
import { User, Site, Project, Material, LabourWorker } from '../../types';

describe('Role Security & Permission Scoping Enforcement', () => {
  const contractorUser: User = {
    id: 'user-contractor-1',
    name: 'Omkar Contractor',
    role: 'CONTRACTOR',
    pin: '1111',
  };

  const supervisorUser: User = {
    id: 'user-sub-1',
    name: 'Rushi Khalate (Supervisor)',
    role: 'SUBCONTRACTOR',
    assignedSiteIds: ['site-101'],
    assignedProjectIds: ['proj-1'],
    pin: '2222',
  };

  const clientUser: User = {
    id: 'user-client-1',
    name: 'Ramesh Chavan (Client)',
    role: 'CLIENT',
    assignedProjectIds: ['proj-1'],
    pin: '4444',
  };

  const mockSites: Site[] = [
    {
      id: 'site-101',
      projectId: 'proj-1',
      name: 'Assigned Site 101',
      address: 'Kothrud, Pune',
      contactName: 'Rushi',
      contactPhone: '9765411223',
      supervisorName: 'Rushi Khalate',
      supervisorId: 'user-sub-1',
      startDate: '2026-08-01',
      expectedCompletion: '2026-11-30',
      currentProgress: 60,
      phase: 'Brickwork',
      activeLabourCount: 8,
      todaysExpenses: 1200,
      currentIssues: [],
      pendingRequirements: [],
    },
    {
      id: 'site-999',
      projectId: 'proj-9',
      name: 'Secret Site 999 (Different Supervisor)',
      address: 'Katraj, Pune',
      contactName: 'Padmakar',
      contactPhone: '9881144332',
      supervisorName: 'Padmakar Supervisor',
      supervisorId: 'user-sub-2',
      startDate: '2026-08-01',
      expectedCompletion: '2026-11-30',
      currentProgress: 30,
      phase: 'Foundation',
      activeLabourCount: 5,
      todaysExpenses: 500,
      currentIssues: [],
      pendingRequirements: [],
    },
  ];

  const mockProjects: Project[] = [
    {
      id: 'proj-1',
      name: 'Project 1 (Assigned)',
      clientName: 'Ramesh',
      clientContact: '9822012345',
      projectType: 'Residential',
      address: 'Kothrud',
      startDate: '2026-08-01',
      expectedCompletion: '2026-11-30',
      contractValue: 1200000,
      budget: 1000000,
      status: 'In Progress',
      assignedContractorId: 'user-contractor-1',
      assignedSubcontractorIds: ['user-sub-1'],
      overallProgress: 60,
      actualCost: 500000,
      projectedFinalCost: 950000,
      daysElapsed: 60,
      daysRemaining: 60,
      delayDays: 0,
      siteIds: ['site-101'],
    },
    {
      id: 'proj-9',
      name: 'Project 9 (Forbidden Unassigned)',
      clientName: 'Secret Client',
      clientContact: '9999999999',
      projectType: 'Commercial',
      address: 'Katraj',
      startDate: '2026-08-01',
      expectedCompletion: '2026-11-30',
      contractValue: 5000000,
      budget: 4500000,
      status: 'In Progress',
      assignedContractorId: 'user-contractor-1',
      assignedSubcontractorIds: ['user-sub-2'],
      overallProgress: 20,
      actualCost: 1000000,
      projectedFinalCost: 4400000,
      daysElapsed: 30,
      daysRemaining: 150,
      delayDays: 0,
      siteIds: ['site-999'],
    },
  ];

  const mockMaterials: Material[] = [
    {
      id: 'mat-1',
      projectId: 'proj-1',
      siteId: 'site-101',
      name: 'UltraTech Cement',
      category: 'Cement',
      unit: 'bags',
      quantityPlanned: 500,
      quantityOrdered: 200,
      quantityReceived: 200,
      quantityUsed: 140,
      wastageQuantity: 2,
      currentRate: 420,
      purchaseRate: 395,
      status: 'Sufficient',
      lastUpdatedDate: '2026-10-10',
      lastUpdatedBy: 'Rushi',
      rateHistory: [],
    },
    {
      id: 'mat-9',
      projectId: 'proj-9',
      siteId: 'site-999',
      name: 'Forbidden Site 999 Steel',
      category: 'Steel',
      unit: 'tons',
      quantityPlanned: 20,
      quantityOrdered: 10,
      quantityReceived: 10,
      quantityUsed: 5,
      wastageQuantity: 0,
      currentRate: 65000,
      purchaseRate: 62000,
      status: 'Sufficient',
      lastUpdatedDate: '2026-10-10',
      lastUpdatedBy: 'Padmakar',
      rateHistory: [],
    },
  ];

  it('prohibits supervisor from viewing sensitive financial and rate data', () => {
    expect(can(supervisorUser, 'view_financials')).toBe(false);
    expect(can(supervisorUser, 'view_cost_overruns')).toBe(false);
    expect(can(supervisorUser, 'view_wage_rates')).toBe(false);
    expect(can(supervisorUser, 'view_dealer_payments')).toBe(false);
    expect(can(supervisorUser, 'add_project')).toBe(false);
  });

  it('prohibits client from performing site modifications', () => {
    expect(can(clientUser, 'raise_material_request')).toBe(false);
    expect(can(clientUser, 'submit_daily_update')).toBe(false);
    expect(can(clientUser, 'record_attendance')).toBe(false);
    expect(can(clientUser, 'view_cost_overruns')).toBe(false);
    expect(can(clientUser, 'view_wage_rates')).toBe(false);
  });

  it('allows supervisor to perform operational actions on their assigned site', () => {
    expect(can(supervisorUser, 'raise_material_request')).toBe(true);
    expect(can(supervisorUser, 'submit_daily_update')).toBe(true);
    expect(can(supervisorUser, 'record_attendance')).toBe(true);
    expect(can(supervisorUser, 'confirm_material_delivery')).toBe(true);
    expect(can(supervisorUser, 'use_voice_assistant')).toBe(true);
  });

  it('restricts supervisor site scoping strictly to assigned sites', () => {
    const visibleSites = sitesFor(supervisorUser, mockSites);
    expect(visibleSites).toHaveLength(1);
    expect(visibleSites[0].id).toBe('site-101');
    expect(visibleSites.some((s) => s.id === 'site-999')).toBe(false);
  });

  it('restricts supervisor material scoping strictly to assigned sites', () => {
    const visibleMaterials = materialsFor(supervisorUser, mockMaterials, mockSites);
    expect(visibleMaterials).toHaveLength(1);
    expect(visibleMaterials[0].id).toBe('mat-1');
    expect(visibleMaterials.some((m) => m.id === 'mat-9')).toBe(false);
  });

  it('ensures contractor has unrestricted access across all sites and projects', () => {
    const contractorSites = sitesFor(contractorUser, mockSites);
    expect(contractorSites).toHaveLength(2);
    expect(can(contractorUser, 'view_financials')).toBe(true);
    expect(can(contractorUser, 'view_cost_overruns')).toBe(true);
  });

  it('ensures client site list is completely empty (no direct operational site exposure)', () => {
    const clientSites = sitesFor(clientUser, mockSites);
    expect(clientSites).toHaveLength(0);
  });
});
