/**
 * KritiSphere 12-Week Cash Flow Simulation Engine
 * Simulates daily balance trajectories for both Expected and Pessimistic scenarios,
 * calculates minimum balances, runway days, and synthesizes weekly summaries in EN, HI, MR.
 */

import { CashEvent, DaySimulationPoint, SimulationResult, WeeklySummary } from './types';

function formatRupee(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function simulateCashflow(
  openingBalance: number,
  events: CashEvent[],
  startDateStr: string = new Date().toISOString().split('T')[0]
): SimulationResult {
  const TOTAL_DAYS = 84; // 12 Weeks
  const dailyPoints: DaySimulationPoint[] = [];

  let currentExpectedBalance = openingBalance;
  let currentPessimisticBalance = openingBalance;

  let minBalance = openingBalance;
  let minBalanceDate: string | null = null;

  let pessimisticMinBalance = openingBalance;
  let pessimisticMinBalanceDate: string | null = null;

  let firstShortfallDate: string | null = null;
  let runwayDays = TOTAL_DAYS;

  let totalInflowsExpected = 0;
  let totalOutflowsExpected = 0;

  const startDate = new Date(startDateStr);

  for (let d = 0; d < TOTAL_DAYS; d++) {
    const dayDate = new Date(startDate);
    dayDate.setDate(dayDate.getDate() + d);
    const dayDateStr = dayDate.toISOString().split('T')[0];

    // Events affecting expected trajectory on this date
    const expectedEventsForDay = events.filter((e) => e.expectedDate === dayDateStr);
    // Events affecting pessimistic trajectory on this date
    const pessimisticEventsForDay = events.filter((e) => e.pessimisticDate === dayDateStr);

    let dayExpectedInflows = 0;
    let dayExpectedOutflows = 0;

    expectedEventsForDay.forEach((e) => {
      if (e.kind === 'INFLOW_MILESTONE') {
        dayExpectedInflows += e.amount;
      } else {
        dayExpectedOutflows += e.amount;
      }
    });

    totalInflowsExpected += dayExpectedInflows;
    totalOutflowsExpected += dayExpectedOutflows;

    currentExpectedBalance += dayExpectedInflows - dayExpectedOutflows;

    // Pessimistic calculation
    let dayPessimisticInflows = 0;
    let dayPessimisticOutflows = 0;

    pessimisticEventsForDay.forEach((e) => {
      if (e.kind === 'INFLOW_MILESTONE') {
        dayPessimisticInflows += e.amount;
      }
    });

    // Outflows in pessimistic scenario still happen on expected date (wages & materials cannot wait)
    expectedEventsForDay.forEach((e) => {
      if (e.kind !== 'INFLOW_MILESTONE') {
        dayPessimisticOutflows += e.amount;
      }
    });

    currentPessimisticBalance += dayPessimisticInflows - dayPessimisticOutflows;

    // Track minimum balances
    if (currentExpectedBalance < minBalance) {
      minBalance = currentExpectedBalance;
      minBalanceDate = dayDateStr;
    }

    if (currentPessimisticBalance < pessimisticMinBalance) {
      pessimisticMinBalance = currentPessimisticBalance;
      pessimisticMinBalanceDate = dayDateStr;
    }

    // Check shortfall date
    if (currentExpectedBalance < 0 && !firstShortfallDate) {
      firstShortfallDate = dayDateStr;
      runwayDays = d;
    }

    dailyPoints.push({
      date: dayDateStr,
      expectedBalance: currentExpectedBalance,
      pessimisticBalance: Math.min(currentPessimisticBalance, currentExpectedBalance), // Guarantee pessimistic <= expected
      expectedInflows: dayExpectedInflows,
      expectedOutflows: dayExpectedOutflows,
      events: expectedEventsForDay,
    });
  }

  // 12 Weekly Summaries
  const weeklySummaries: WeeklySummary[] = [];
  for (let w = 0; w < 12; w++) {
    const weekSlice = dailyPoints.slice(w * 7, (w + 1) * 7);
    if (weekSlice.length === 0) continue;

    const startPt = weekSlice[0];
    const endPt = weekSlice[weekSlice.length - 1];

    let weekWages = 0;
    let weekMaterials = 0;
    let weekDealers = 0;
    let weekInflows = 0;

    weekSlice.forEach((pt) => {
      pt.events.forEach((ev) => {
        if (ev.kind === 'INFLOW_MILESTONE') weekInflows += ev.amount;
        else if (ev.kind === 'OUTFLOW_WAGES') weekWages += ev.amount;
        else if (ev.kind === 'OUTFLOW_MATERIALS') weekMaterials += ev.amount;
        else if (ev.kind === 'OUTFLOW_DEALER') weekDealers += ev.amount;
      });
    });

    const netChange = weekInflows - (weekWages + weekMaterials + weekDealers);
    const safeToWithdrawWeek = Math.max(0, Math.floor(endPt.expectedBalance * 0.25)); // 25% of buffer safe to withdraw

    // Multi-lingual plain language summary
    const enText = `Week ${w + 1}: Pay wages ${formatRupee(weekWages)}; materials ${formatRupee(weekMaterials)}; dealer dues ${formatRupee(weekDealers)}. ${weekInflows > 0 ? `Expected inflows: ${formatRupee(weekInflows)}.` : ''} Safe to withdraw: ${formatRupee(safeToWithdrawWeek)}.`;
    const hiText = `सप्ताह ${w + 1}: मजदूरी ${formatRupee(weekWages)}; सामग्री ${formatRupee(weekMaterials)}; डीलर बिल ${formatRupee(weekDealers)}। ${weekInflows > 0 ? `अपेक्षित भुगतान: ${formatRupee(weekInflows)}।` : ''} सुरक्षित निकासी: ${formatRupee(safeToWithdrawWeek)}।`;
    const mrText = `आठवडा ${w + 1}: मजुरी वाटप ${formatRupee(weekWages)}; मटेरियल ${formatRupee(weekMaterials)}; डीलर बिले ${formatRupee(weekDealers)}. ${weekInflows > 0 ? `अपेक्षित रक्कम: ${formatRupee(weekInflows)}.` : ''} सुरक्षित काढता येणारी रक्कम: ${formatRupee(safeToWithdrawWeek)}.`;

    weeklySummaries.push({
      weekNumber: w + 1,
      startDate: startPt.date,
      endDate: endPt.date,
      openingBalance: startPt.expectedBalance,
      closingBalance: endPt.expectedBalance,
      pessimisticClosingBalance: endPt.pessimisticBalance,
      wagesDue: weekWages,
      materialsDue: weekMaterials,
      dealerDue: weekDealers,
      inflows: weekInflows,
      netChange,
      safeToWithdraw: safeToWithdrawWeek,
      plainLanguageSummary: {
        en: enText,
        hi: hiText,
        mr: mrText,
      },
    });
  }

  const safeToWithdrawOrgTotal = Math.max(0, Math.floor(minBalance * 0.4));

  return {
    startDate: startDateStr,
    endDate: dailyPoints[dailyPoints.length - 1]?.date || startDateStr,
    openingBalance,
    dailyPoints,
    minBalance,
    minBalanceDate,
    pessimisticMinBalance,
    pessimisticMinBalanceDate,
    firstShortfallDate,
    runwayDays,
    weeklySummaries,
    totalInflowsExpected,
    totalOutflowsExpected,
    safeToWithdrawOrgTotal,
  };
}
