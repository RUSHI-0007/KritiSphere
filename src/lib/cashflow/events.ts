/**
 * KritiSphere Cash-Flow Event Builder
 * Pure TypeScript function: constructs CashEvents with deterministic priorities.
 * Priority 1: Wages (NEVER deferred, deferrableDays = 0)
 * Priority 2: Materials on critical path within lead times
 * Priority 3: Dealer bills
 * Priority 4: Subcontractors
 * Priority 5: Overheads / Discretionary
 */

import { CashEvent, CashflowInputs, WhatIfSliders } from './types';

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function buildCashEvents(
  inputs: CashflowInputs,
  whatIf: WhatIfSliders = {
    clientExtraDelayDays: 0,
    wageRatePctChange: 0,
    materialPricePctChange: 0,
    crewSizeChangePct: 0,
  },
  referenceDateStr: string = new Date().toISOString().split('T')[0]
): CashEvent[] {
  const events: CashEvent[] = [];
  const refDate = new Date(referenceDateStr);

  // 1. Client Milestone Inflows
  inputs.projects.forEach((proj) => {
    const historicalDelay = inputs.clientHistoricalLatenessDays?.[proj.id] ?? 5; // default 5d median lateness
    const clientExtraDelay = whatIf.clientExtraDelayDays || 0;

    proj.milestones.forEach((m) => {
      // Skip already fully received milestones
      if (m.status === 'received' && (m.receivedAmount || 0) >= m.amount) return;

      const remainingAmount = Math.max(0, m.amount - (m.receivedAmount || 0));
      if (remainingAmount <= 0) return;

      const baseDueDate = m.dueDate;
      const expectedDate = addDays(baseDueDate, historicalDelay + clientExtraDelay);
      const pessimisticDate = addDays(baseDueDate, historicalDelay + clientExtraDelay + 14);

      events.push({
        id: `inflow-${proj.id}-${m.id}`,
        projectId: proj.id,
        projectName: proj.name,
        date: baseDueDate,
        expectedDate,
        pessimisticDate,
        amount: remainingAmount,
        kind: 'INFLOW_MILESTONE',
        certainty: m.status === 'invoiced' ? 0.9 : m.status === 'due' ? 0.85 : 0.7,
        deferrableDays: 0,
        priority: 1,
        description: `${proj.name}: ${m.name}`,
        canDefer: false,
        metadata: { milestoneId: m.id, status: m.status },
      });
    });
  });

  // 2. Wage Run-Rate Outflows (Priority 1: Wages - NEVER DEFERRED)
  // Plan for 12 weeks of weekly Saturday payrolls
  inputs.projects.forEach((proj) => {
    const baseHeadcount = proj.recentAttendanceHeadcount || 8;
    const effectiveHeadcount = Math.max(1, Math.round(baseHeadcount * (1 + (whatIf.crewSizeChangePct || 0) / 100)));
    const baseWage = proj.avgDailyWage || 850;
    const effectiveDailyWage = baseWage * (1 + (whatIf.wageRatePctChange || 0) / 100);
    const weeklyWageAmount = Math.round(effectiveHeadcount * effectiveDailyWage * 6); // 6 working days / week

    // Generate weekly payrolls for next 12 weeks on Saturdays
    for (let week = 1; week <= 12; week++) {
      const payDate = new Date(refDate);
      payDate.setDate(payDate.getDate() + (week * 7) - ((payDate.getDay() + 1) % 7));
      const payDateStr = payDate.toISOString().split('T')[0];

      events.push({
        id: `wage-${proj.id}-w${week}`,
        projectId: proj.id,
        projectName: proj.name,
        date: payDateStr,
        expectedDate: payDateStr,
        pessimisticDate: payDateStr, // Wages must be paid on exact schedule
        amount: weeklyWageAmount,
        kind: 'OUTFLOW_WAGES',
        certainty: 1.0,
        deferrableDays: 0, // STRICT: WAGES ARE NEVER DEFERRED!
        priority: 1,
        description: `Weekly Wages (Crew of ${effectiveHeadcount} @ ₹${Math.round(effectiveDailyWage)}/day)`,
        canDefer: false,
      });
    }
  });

  // 3. Material Needs (Priority 2: Critical path materials)
  inputs.projects.forEach((proj) => {
    if (proj.phaseMaterialNeeds) {
      proj.phaseMaterialNeeds.forEach((mat, idx) => {
        const priceMultiplier = 1 + (whatIf.materialPricePctChange || 0) / 100;
        const adjustedCost = Math.round(mat.estimatedCost * priceMultiplier);
        const orderDate = addDays(mat.needByDate, -Math.max(1, mat.leadTimeDays));
        const paymentDate = addDays(orderDate, Math.max(0, mat.dealerCreditDays));

        events.push({
          id: `mat-${proj.id}-${idx}`,
          projectId: proj.id,
          projectName: proj.name,
          date: orderDate,
          expectedDate: paymentDate,
          pessimisticDate: paymentDate,
          amount: adjustedCost,
          kind: 'OUTFLOW_MATERIALS',
          certainty: 0.95,
          deferrableDays: Math.min(14, mat.dealerCreditDays || 7),
          priority: 2,
          description: `${proj.name}: ${mat.name} (Need by ${mat.needByDate})`,
          canDefer: true,
        });
      });
    }
  });

  // 4. Dealer Bills (Priority 3: Payables)
  inputs.dealerBills.forEach((bill) => {
    if (bill.status === 'Paid') return;
    const remainingBill = Math.max(0, bill.amount - (bill.paidAmount || 0));
    if (remainingBill <= 0) return;

    events.push({
      id: `dealer-${bill.id}`,
      date: bill.dueDate,
      expectedDate: bill.dueDate,
      pessimisticDate: addDays(bill.dueDate, 7), // Can stretch up to 7-15 days with supplier grace
      amount: remainingBill,
      kind: 'OUTFLOW_DEALER',
      certainty: 1.0,
      deferrableDays: 15,
      priority: 3,
      description: `Dealer bill due: ${bill.dealerName}`,
      canDefer: true,
      metadata: { billId: bill.id },
    });
  });

  // 5. Overhead Items (Priority 5: Recurring rent, machinery, permits)
  inputs.overheads.forEach((ovh) => {
    // Generate monthly recurring instances across the 12-week window (3 months)
    for (let m = 0; m < 3; m++) {
      const dueDate = addDays(ovh.nextDueDate, m * 30);
      events.push({
        id: `ovh-${ovh.id}-m${m}`,
        date: dueDate,
        expectedDate: dueDate,
        pessimisticDate: addDays(dueDate, 5),
        amount: ovh.amount,
        kind: 'OUTFLOW_OVERHEAD',
        certainty: 1.0,
        deferrableDays: 7,
        priority: 5,
        description: `Overhead: ${ovh.title}`,
        canDefer: true,
      });
    }
  });

  // Sort events chronologically
  return events.sort((a, b) => a.expectedDate.localeCompare(b.expectedDate));
}
