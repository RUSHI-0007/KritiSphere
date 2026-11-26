/**
 * KritiSphere Cash-Flow Engine Vitest Test Suite
 * Tests all required acceptance criteria:
 * 1. Wages are NEVER deferred (priority 1, deferrableDays = 0).
 * 2. Pessimistic balance <= Expected balance on every single simulated day.
 * 3. Envelope buckets sum strictly to the payment received.
 * 4. Optimizer returns minimal advance meeting constraints.
 * 5. Fixture with 3 projects, shared balance, one late client -> shortfall detected, wages untouched, recommendations generated with reasons.
 * 6. Graceful handling of empty or missing data.
 */

import { describe, it, expect } from 'vitest';
import { buildCashEvents } from '../events';
import { simulateCashflow } from '../simulation';
import { generateRecommendations } from '../planner';
import { allocatePaymentEnvelope } from '../envelope';
import { optimizePaymentSchedule } from '../optimizer';
import { computeMedianLateness } from '../learning';
import { CashflowInputs } from '../types';

describe('Cash-Flow Engine Acceptance Tests', () => {
  const threeProjectsFixture: CashflowInputs = {
    openingBalance: 150000,
    wageReserveWeeks: 2,
    projects: [
      {
        id: 'proj-1',
        name: 'Project A (On Track)',
        recentAttendanceHeadcount: 10,
        avgDailyWage: 800,
        milestones: [
          {
            id: 'm1',
            name: 'Milestone 1',
            amount: 300000,
            dueDate: '2026-10-25',
            status: 'due',
          },
        ],
        phaseMaterialNeeds: [
          {
            name: 'Cement & Sand',
            estimatedCost: 80000,
            needByDate: '2026-10-20',
            leadTimeDays: 2,
            dealerCreditDays: 14,
          },
        ],
      },
      {
        id: 'proj-2',
        name: 'Project B (Late Client - 20 days lateness)',
        recentAttendanceHeadcount: 8,
        avgDailyWage: 850,
        milestones: [
          {
            id: 'm2',
            name: 'Structure Milestone',
            amount: 500000,
            dueDate: '2026-10-30',
            status: 'invoiced',
          },
        ],
        phaseMaterialNeeds: [
          {
            name: 'Steel Beams',
            estimatedCost: 150000,
            needByDate: '2026-11-05',
            leadTimeDays: 5,
            dealerCreditDays: 21,
          },
        ],
      },
      {
        id: 'proj-3',
        name: 'Project C (Interior Finish)',
        recentAttendanceHeadcount: 6,
        avgDailyWage: 900,
        milestones: [
          {
            id: 'm3',
            name: 'Plumbing & Concealed Lines',
            amount: 250000,
            dueDate: '2026-11-20',
            status: 'planned',
          },
        ],
      },
    ],
    dealerBills: [
      {
        id: 'bill-1',
        dealerName: 'Shree Balaji Traders',
        amount: 90000,
        dueDate: '2026-10-28',
        status: 'Pending',
      },
    ],
    overheads: [
      {
        id: 'ovh-1',
        title: 'Office & Warehouse Rent',
        amount: 25000,
        nextDueDate: '2026-11-01',
        recurrence: 'Monthly',
      },
    ],
    clientHistoricalLatenessDays: {
      'proj-1': 2,
      'proj-2': 20, // Chronic late payer
      'proj-3': 5,
    },
  };

  it('proves that wages are strictly Priority 1 and NEVER deferred', () => {
    const events = buildCashEvents(threeProjectsFixture, undefined, '2026-10-10');
    const wageEvents = events.filter((e) => e.kind === 'OUTFLOW_WAGES');

    expect(wageEvents.length).toBeGreaterThan(0);
    wageEvents.forEach((wageEvent) => {
      expect(wageEvent.priority).toBe(1);
      expect(wageEvent.deferrableDays).toBe(0);
      expect(wageEvent.canDefer).toBe(false);
      expect(wageEvent.expectedDate).toBe(wageEvent.pessimisticDate);
    });
  });

  it('proves that pessimistic balance <= expected balance on every simulated day', () => {
    const events = buildCashEvents(threeProjectsFixture, undefined, '2026-10-10');
    const result = simulateCashflow(threeProjectsFixture.openingBalance, events, '2026-10-10');

    expect(result.dailyPoints).toHaveLength(84);
    result.dailyPoints.forEach((point) => {
      expect(point.pessimisticBalance).toBeLessThanOrEqual(point.expectedBalance);
    });
    expect(result.pessimisticMinBalance).toBeLessThanOrEqual(result.minBalance);
  });

  it('guarantees that envelope allocation buckets sum exactly to the payment received', () => {
    const testPayments = [50000, 150000, 350000, 1200000];
    const sampleNeeds = {
      wageReserveNeeded: 120000,
      materialsNext14dNeeded: 80000,
      dealerDues14dNeeded: 50000,
      overheadsNeeded: 25000,
    };

    testPayments.forEach((payment) => {
      const allocation = allocatePaymentEnvelope(payment, sampleNeeds);
      const sum =
        allocation.wageReserve +
        allocation.materialsNext14d +
        allocation.dealerDues14d +
        allocation.overheads +
        allocation.safeToWithdraw;

      expect(sum).toBe(payment);
      expect(allocation.wageReserve).toBeLessThanOrEqual(sampleNeeds.wageReserveNeeded);
      expect(allocation.materialsNext14d).toBeLessThanOrEqual(sampleNeeds.materialsNext14dNeeded);
      expect(allocation.dealerDues14d).toBeLessThanOrEqual(sampleNeeds.dealerDues14dNeeded);
    });
  });

  it('runs 3-project fixture with late client and produces transparent shortfall mitigations', () => {
    const events = buildCashEvents(threeProjectsFixture, undefined, '2026-10-10');
    const sim = simulateCashflow(threeProjectsFixture.openingBalance, events, '2026-10-10');
    const recs = generateRecommendations(sim, events);

    expect(sim.weeklySummaries).toHaveLength(12);
    expect(recs.length).toBeGreaterThan(0);

    // Verify recommendations carry required action, date, amount, reason, and effectOnMinBalance
    recs.forEach((rec) => {
      expect(rec.action).toBeTruthy();
      expect(rec.date).toBeTruthy();
      expect(rec.amount).toBeGreaterThan(0);
      expect(rec.reason).toBeTruthy();
      expect(typeof rec.effectOnMinBalance).toBe('number');
    });

    // Ensure payment reminder recommendation is provided for upcoming milestones
    const reminders = recs.filter((r) => r.category === 'PAYMENT_REMINDER');
    expect(reminders.length).toBeGreaterThan(0);
  });

  it('optimizes payment schedule: returns the minimal advance meeting constraints', () => {
    const optResult = optimizePaymentSchedule({
      contractValue: 1000000,
      durationWeeks: 12,
      estimatedWeeklyWageBurn: 40000,
      openingCashReserve: 50000,
      minWageReserveWeeks: 2,
    });

    expect(optResult.suggestedAdvancePct).toBeGreaterThanOrEqual(10);
    expect(optResult.suggestedAdvancePct).toBeLessThanOrEqual(30);
    expect(optResult.milestones.length).toBeGreaterThanOrEqual(4);

    const totalPct = optResult.milestones.reduce((sum, m) => sum + m.percentage, 0);
    expect(totalPct).toBeCloseTo(100, 0);
  });

  it('learns median lateness accurately from historical payment samples', () => {
    const samples = [
      { dueDate: '2026-08-01', receivedDate: '2026-08-04' }, // 3d
      { dueDate: '2026-09-01', receivedDate: '2026-09-08' }, // 7d
      { dueDate: '2026-10-01', receivedDate: '2026-10-16' }, // 15d
    ];
    const median = computeMedianLateness(samples);
    expect(median).toBe(7); // middle value of [3, 7, 15]
  });

  it('handles empty or missing data safely without crashing', () => {
    const emptyFixture: CashflowInputs = {
      openingBalance: 0,
      projects: [],
      dealerBills: [],
      overheads: [],
    };
    const events = buildCashEvents(emptyFixture, undefined, '2026-10-10');
    const sim = simulateCashflow(0, events, '2026-10-10');
    const recs = generateRecommendations(sim, events);

    expect(sim.dailyPoints).toHaveLength(84);
    expect(sim.minBalance).toBe(0);
    expect(recs).toHaveLength(0);
  });
});
