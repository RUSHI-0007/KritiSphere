/**
 * KritiSphere Cash-Flow Planner & Recommendation Engine
 * Generates transparent, rule-based recommendations when shortfalls appear:
 * - Wages remain untouched (Priority 1)
 * - Defer deferrable dealer dues within credit limits
 * - Split material deliveries or shift order dates
 * - Payment reminders for overdue / at-risk inflows
 * - Explicit residual funding gaps
 */

import { CashEvent, CashflowRecommendation, SimulationResult } from './types';

export function generateRecommendations(
  simulation: SimulationResult,
  events: CashEvent[]
): CashflowRecommendation[] {
  const recommendations: CashflowRecommendation[] = [];

  // If there is no shortfall or min balance is healthy (> ₹20,000), return general payment reminders
  const minBal = simulation.minBalance;
  const shortfallDate = simulation.firstShortfallDate;

  // 1. One-tap payment reminders for pending/due/overdue inflows
  const upcomingInflows = events.filter((e) => e.kind === 'INFLOW_MILESTONE');
  upcomingInflows.forEach((inflow) => {
    recommendations.push({
      id: `rec-reminder-${inflow.id}`,
      action: `Send payment reminder for "${inflow.description}"`,
      date: inflow.expectedDate,
      amount: inflow.amount,
      reason: `Ensure prompt settlement before critical payroll date to safeguard cash buffer.`,
      effectOnMinBalance: inflow.amount,
      priority: 1,
      category: 'PAYMENT_REMINDER',
      targetMilestoneId: inflow.metadata?.milestoneId,
      status: 'proposed',
    });
  });

  if (minBal < 0 && shortfallDate) {
    const deficit = Math.abs(minBal);

    // 2. Defer dealer dues (Priority 3 outflows before or around shortfall date)
    const deferrableDealerEvents = events.filter(
      (e) => e.kind === 'OUTFLOW_DEALER' && e.canDefer && e.expectedDate <= shortfallDate
    );

    let cumulativeDeferred = 0;
    deferrableDealerEvents.forEach((dealerEvent) => {
      cumulativeDeferred += dealerEvent.amount;
      recommendations.push({
        id: `rec-defer-${dealerEvent.id}`,
        action: `Negotiate 10-day extension on dealer bill (${dealerEvent.description})`,
        date: dealerEvent.expectedDate,
        amount: dealerEvent.amount,
        reason: `Avoid dipping negative by ₹${deficit.toLocaleString('en-IN')} on ${shortfallDate}. Wages remain strictly protected.`,
        effectOnMinBalance: dealerEvent.amount,
        priority: 2,
        category: 'DEFER_DUES',
        status: 'proposed',
      });
    });

    // 3. Split material delivery or use dealer credit
    const criticalMaterialEvents = events.filter(
      (e) => e.kind === 'OUTFLOW_MATERIALS' && e.expectedDate <= shortfallDate && e.amount > 30000
    );

    criticalMaterialEvents.forEach((matEvent) => {
      const splitAmount = Math.round(matEvent.amount * 0.5);
      recommendations.push({
        id: `rec-split-${matEvent.id}`,
        action: `Split material procurement into two tranches for ${matEvent.description}`,
        date: matEvent.expectedDate,
        amount: splitAmount,
        reason: `Orders 50% now and remaining upon receipt of next milestone payment.`,
        effectOnMinBalance: splitAmount,
        priority: 3,
        category: 'SPLIT_DELIVERY',
        status: 'proposed',
      });
    });

    // 4. Residual funding gap recommendation if measures are insufficient
    const totalPotentialRelief = cumulativeDeferred + (criticalMaterialEvents.length > 0 ? 30000 : 0);
    const residualGap = Math.max(0, deficit - totalPotentialRelief);

    if (residualGap > 0) {
      recommendations.push({
        id: `rec-gap-${Date.now()}`,
        action: `Arrange temporary bridge credit or request milestone advance: ₹${residualGap.toLocaleString('en-IN')}`,
        date: shortfallDate,
        amount: residualGap,
        reason: `Residual gap after deferring dues. Recommend requesting advance on next client milestone or utilizing bank credit line.`,
        effectOnMinBalance: residualGap,
        priority: 4,
        category: 'FUNDING_GAP',
        status: 'proposed',
      });
    }
  }

  return recommendations;
}
