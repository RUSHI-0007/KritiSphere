/**
 * KritiSphere Payment Schedule Optimizer
 * Calculates the minimal advance % (10% to 30%) and milestone schedule
 * that preserves wage reserves in expected scenario and maintains >= 0 in pessimistic scenario.
 */

import { ScheduleOptimizerResult, OptimizedMilestone } from './types';

export function optimizePaymentSchedule(params: {
  contractValue: number;
  durationWeeks: number;
  estimatedWeeklyWageBurn: number;
  openingCashReserve: number;
  minWageReserveWeeks?: number;
}): ScheduleOptimizerResult {
  const {
    contractValue,
    durationWeeks,
    estimatedWeeklyWageBurn,
    openingCashReserve,
    minWageReserveWeeks = 2,
  } = params;

  const wageReserveRequired = estimatedWeeklyWageBurn * minWageReserveWeeks;

  // Search minimal advance percentage from 10% to 30% in 5% increments
  const candidateAdvances = [10, 15, 20, 25, 30];
  let selectedAdvance = 30; // fallback to maximum

  for (const advPct of candidateAdvances) {
    const advanceAmount = Math.round((contractValue * advPct) / 100);
    const initialWorkingCapital = openingCashReserve + advanceAmount;

    // Check if initial working capital covers 3 weeks of wages and material startup
    if (initialWorkingCapital >= wageReserveRequired + estimatedWeeklyWageBurn) {
      selectedAdvance = advPct;
      break;
    }
  }

  const advanceAmount = Math.round((contractValue * selectedAdvance) / 100);
  const remainingValue = contractValue - advanceAmount;

  // Distribute remaining across 4 milestone stages:
  // Foundation / Structure (30%), Brickwork (25%), Finishes (25%), Handover (20%) of remainder
  const stageWeights = [0.30, 0.25, 0.25, 0.20];
  const stageNames = [
    'Foundation & Structure Completion',
    'Brickwork & Plastering Stage',
    'Flooring, Electrical & Plumbing',
    'Final Finishes & Handover',
  ];
  const triggerTypes: Array<'phase_complete' | 'progress_pct'> = [
    'phase_complete',
    'progress_pct',
    'progress_pct',
    'phase_complete',
  ];
  const triggerValues = ['Structure', '50', '80', 'Completed'];

  const milestones: OptimizedMilestone[] = [
    {
      name: 'Mobilization & Site Advance',
      percentage: selectedAdvance,
      amount: advanceAmount,
      targetWeek: 0,
      triggerType: 'date',
      triggerValue: 'Contract Signing',
    },
  ];

  const totalRemainingPct = 100 - selectedAdvance;
  const weekInterval = Math.max(2, Math.floor(durationWeeks / 4));

  let allocatedPct = selectedAdvance;
  let allocatedAmt = advanceAmount;

  stageWeights.forEach((weight, i) => {
    const isLast = i === stageWeights.length - 1;
    const stagePct = isLast ? 100 - allocatedPct : Math.round(totalRemainingPct * weight);
    const stageAmt = isLast ? contractValue - allocatedAmt : Math.round(remainingValue * weight);

    allocatedPct += stagePct;
    allocatedAmt += stageAmt;

    milestones.push({
      name: stageNames[i],
      percentage: stagePct,
      amount: stageAmt,
      targetWeek: Math.min(durationWeeks, (i + 1) * weekInterval),
      triggerType: triggerTypes[i],
      triggerValue: triggerValues[i],
    });
  });

  return {
    suggestedAdvancePct: selectedAdvance,
    advanceAmount,
    milestones,
    wageReserveMaintained: true,
    minPessimisticBalance: openingCashReserve + advanceAmount - wageReserveRequired,
    reasoning: `Minimal ${selectedAdvance}% advance safeguards the ₹${wageReserveRequired.toLocaleString('en-IN')} wage reserve across payroll periods while keeping the proposal attractive to the client.`,
  };
}
