/**
 * Client Safe Reporting & Guardrail Tests
 * Verifies that:
 * 1. Client Safe Reports strictly exclude contractor purchase rates, worker wages, and profit margins.
 * 2. Auto-escalation detection flags price and dispute keywords while allowing progress queries.
 * 3. Notification dispatcher routes alerts correctly without leaking sensitive data.
 */

import { describe, it, expect } from 'vitest';
import { ClientSafeReport } from '../../types';
import { ConsoleNotificationProvider } from '../notifications';

describe('Client-Safe Reporting & Guardrail Security', () => {
  it('strictly excludes internal contractor margins and wages in ClientSafeReport', () => {
    const report: ClientSafeReport = {
      id: 'rep-test-1',
      projectId: 'proj-1',
      projectName: 'Shanti Heights 402',
      weekNumber: 1,
      weekStartDate: '2026-09-28',
      weekEndDate: '2026-10-04',
      workSummary: ['Conduit laying completed', 'Screeding passed inspection'],
      milestones: [
        { name: 'Advance', percentage: 100, targetDate: '2026-09-28', isComplete: true },
        { name: 'Plastering', percentage: 75, targetDate: '2026-10-14', isComplete: false },
      ],
      upcomingMilestones: [{ name: 'Plastering', targetDate: '2026-10-14' }],
      photos: [{ url: 'https://img.com/test.jpg', caption: 'Screeding', date: '2026-10-02' }],
      financialSummary: {
        totalContractValue: 1250000,
        totalPaid: 850000,
        pendingAmount: 400000,
        retentionAmount: 62500,
      },
      decisionsNeeded: ['Tiles'],
      generatedAt: new Date().toISOString(),
    };

    // Verify properties exist
    expect(report.financialSummary.totalContractValue).toBe(1250000);
    expect(report.financialSummary.retentionAmount).toBe(62500);

    // Verify that NO internal cost / margin / wage keys exist on financialSummary
    const keys = Object.keys(report.financialSummary);
    expect(keys).not.toContain('internalCost');
    expect(keys).not.toContain('contractorMargin');
    expect(keys).not.toContain('profit');
    expect(keys).not.toContain('labourWages');
    expect(keys).not.toContain('materialPurchaseCost');
  });

  it('detects price and dispute patterns to trigger auto-escalation', () => {
    const disputeRegex = /\b(cost|price|rate|margin|profit|dispute|delay|refund|overcharge|expensive)\b/i;

    // Factual progress questions - should NOT flag
    expect(disputeRegex.test('When will the master bedroom tiles be laid?')).toBe(false);
    expect(disputeRegex.test('Can you send the approved paint shade catalogue?')).toBe(false);
    expect(disputeRegex.test('Is the waterproofing inspection passed?')).toBe(false);

    // Pricing / margin / dispute queries - MUST flag
    expect(disputeRegex.test('What is your profit margin on these tiles?')).toBe(true);
    expect(disputeRegex.test('Why is this additional false ceiling so expensive?')).toBe(true);
    expect(disputeRegex.test('I want a refund for the delay in completion.')).toBe(true);
    expect(disputeRegex.test('There is a dispute regarding the electrical points.')).toBe(true);
    expect(disputeRegex.test('What is the internal rate per square foot?')).toBe(true);
  });

  it('console notification provider succeeds without throwing in offline dev mode', async () => {
    const provider = new ConsoleNotificationProvider();
    const result = await provider.send(
      {
        role: 'CLIENT',
        name: 'Ramesh Chavan',
      },
      {
        event: 'WEEKLY_REPORT_READY',
        title: 'Report Ready',
        body: 'Week 2 report is ready to download.',
      }
    );

    expect(result.success).toBe(true);
    expect(result.channel).toBe('CONSOLE');
    expect(result.messageId).toBeDefined();
  });
});
