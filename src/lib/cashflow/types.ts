/**
 * KritiSphere Cash-Flow Planner Types
 * Core domain types for rule-based 12-week cash planning,
 * scenario simulation, envelope allocation, and contract optimization.
 */

export type CashEventKind =
  | 'INFLOW_MILESTONE'
  | 'OUTFLOW_WAGES'
  | 'OUTFLOW_MATERIALS'
  | 'OUTFLOW_DEALER'
  | 'OUTFLOW_SUBCONTRACTOR'
  | 'OUTFLOW_OVERHEAD';

export interface CashEvent {
  id: string;
  projectId?: string;
  projectName?: string;
  date: string; // Base / planned date (YYYY-MM-DD)
  expectedDate: string; // Adjusted with client median delay or lead time
  pessimisticDate: string; // Adjusted with late percentile
  amount: number;
  kind: CashEventKind;
  certainty: number; // 0.0 - 1.0
  deferrableDays: number; // 0 for wages, 7-30 for dealers
  priority: 1 | 2 | 3 | 4 | 5; // 1 = wages, 2 = materials, 3 = dealers, 4 = subcontractors, 5 = overhead
  description: string;
  canDefer: boolean;
  metadata?: Record<string, any>;
}

export interface DaySimulationPoint {
  date: string;
  expectedBalance: number;
  pessimisticBalance: number;
  expectedInflows: number;
  expectedOutflows: number;
  events: CashEvent[];
}

export interface WeeklySummary {
  weekNumber: number;
  startDate: string;
  endDate: string;
  openingBalance: number;
  closingBalance: number;
  pessimisticClosingBalance: number;
  wagesDue: number;
  materialsDue: number;
  dealerDue: number;
  inflows: number;
  netChange: number;
  safeToWithdraw: number;
  plainLanguageSummary: {
    en: string;
    hi: string;
    mr: string;
  };
}

export interface SimulationResult {
  startDate: string;
  endDate: string;
  openingBalance: number;
  dailyPoints: DaySimulationPoint[];
  minBalance: number;
  minBalanceDate: string | null;
  pessimisticMinBalance: number;
  pessimisticMinBalanceDate: string | null;
  firstShortfallDate: string | null;
  runwayDays: number;
  weeklySummaries: WeeklySummary[];
  totalInflowsExpected: number;
  totalOutflowsExpected: number;
  safeToWithdrawOrgTotal: number;
}

export interface CashflowRecommendation {
  id: string;
  action: string;
  date: string;
  amount: number;
  reason: string;
  effectOnMinBalance: number;
  priority: number;
  category: 'DEFER_DUES' | 'SPLIT_DELIVERY' | 'PAYMENT_REMINDER' | 'FUNDING_GAP';
  targetMilestoneId?: string;
  status: 'proposed' | 'accepted' | 'dismissed';
}

export interface EnvelopeAllocation {
  totalPayment: number;
  wageReserve: number; // Priority 1 (e.g. 2 weeks wages)
  materialsNext14d: number; // Priority 2
  dealerDues14d: number; // Priority 3
  overheads: number; // Priority 4
  safeToWithdraw: number; // Priority 5: Unallocated remainder
  shortfalls: {
    wageShortfall: number;
    materialShortfall: number;
    dealerShortfall: number;
  };
}

export interface OptimizedMilestone {
  name: string;
  percentage: number;
  amount: number;
  targetWeek: number;
  triggerType: 'date' | 'phase_complete' | 'progress_pct';
  triggerValue: string;
}

export interface ScheduleOptimizerResult {
  suggestedAdvancePct: number;
  advanceAmount: number;
  milestones: OptimizedMilestone[];
  wageReserveMaintained: boolean;
  minPessimisticBalance: number;
  reasoning: string;
}

export interface WhatIfSliders {
  clientExtraDelayDays: number; // e.g. 0 to 30 days
  wageRatePctChange: number; // e.g. -10% to +30%
  materialPricePctChange: number; // e.g. -10% to +30%
  crewSizeChangePct: number; // e.g. -20% to +50%
}

export interface CashflowInputs {
  openingBalance: number;
  wageReserveWeeks?: number;
  weeklyPayDay?: number; // 0 = Sun, 6 = Sat
  projects: Array<{
    id: string;
    name: string;
    milestones: Array<{
      id: string;
      name: string;
      amount: number;
      dueDate: string;
      status: 'planned' | 'invoiced' | 'due' | 'received' | 'overdue';
      receivedAmount?: number;
    }>;
    recentAttendanceHeadcount?: number;
    avgDailyWage?: number;
    phaseMaterialNeeds?: Array<{
      name: string;
      estimatedCost: number;
      needByDate: string;
      leadTimeDays: number;
      dealerCreditDays: number;
    }>;
  }>;
  dealerBills: Array<{
    id: string;
    dealerName: string;
    amount: number;
    dueDate: string;
    paidAmount?: number;
    status: string;
  }>;
  overheads: Array<{
    id: string;
    title: string;
    amount: number;
    nextDueDate: string;
    recurrence: string;
  }>;
  clientHistoricalLatenessDays?: Record<string, number>;
}
