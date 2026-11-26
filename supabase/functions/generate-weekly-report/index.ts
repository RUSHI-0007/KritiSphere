/**
 * KritiSphere Edge Function: generate-weekly-report
 * Builds a ClientSafeReport JSON and client-safe PDF
 *
 * STRICT PRIVACY GUARANTEE:
 * Excludes ALL internal costs, material purchase rates, labour wages, and contractor margin.
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const GenerateReportSchema = z.object({
  projectId: z.string().min(1),
  projectName: z.string().min(1),
  weekNumber: z.number().int().positive().default(1),
  weekStartDate: z.string(),
  weekEndDate: z.string(),
  approvedWorkLogs: z.array(z.string()).default([]),
  milestones: z.array(
    z.object({
      name: z.string(),
      percentage: z.number(),
      targetDate: z.string(),
      isComplete: z.boolean(),
    })
  ).default([]),
  photos: z.array(
    z.object({
      url: z.string(),
      caption: z.string(),
      date: z.string(),
    })
  ).default([]),
  contractValue: z.number().positive(),
  totalPaid: z.number().nonnegative(),
  retentionPercent: z.number().default(5),
  decisionsNeeded: z.array(z.string()).default([]),
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const rawBody = await req.json();
    const validated = GenerateReportSchema.parse(rawBody);

    const retentionAmount = Math.round((validated.contractValue * validated.retentionPercent) / 100);
    const pendingAmount = Math.max(0, validated.contractValue - validated.totalPaid);

    // Build client-safe data structure
    const clientSafeData = {
      id: `report-${validated.projectId}-wk${validated.weekNumber}`,
      projectId: validated.projectId,
      projectName: validated.projectName,
      weekNumber: validated.weekNumber,
      weekStartDate: validated.weekStartDate,
      weekEndDate: validated.weekEndDate,
      workSummary: validated.approvedWorkLogs,
      milestones: validated.milestones,
      upcomingMilestones: validated.milestones.filter((m) => !m.isComplete).slice(0, 3),
      photos: validated.photos,
      financialSummary: {
        totalContractValue: validated.contractValue,
        totalPaid: validated.totalPaid,
        pendingAmount,
        retentionAmount,
      },
      decisionsNeeded: validated.decisionsNeeded,
      generatedAt: new Date().toISOString(),
    };

    // Render Client-Safe HTML / Printable Document (Noto Sans Devanagari supported)
    const reportHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Weekly Site Progress Report - ${validated.projectName}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
          body {
            font-family: 'Inter', 'Noto Sans Devanagari', -apple-system, sans-serif;
            color: #1e293b;
            background: #ffffff;
            margin: 0;
            padding: 32px;
            font-size: 14px;
            line-height: 1.6;
          }
          .header {
            border-bottom: 2px solid #0f766e;
            padding-bottom: 16px;
            margin-bottom: 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .logo {
            font-size: 20px;
            font-weight: 800;
            color: #0f766e;
            letter-spacing: -0.5px;
          }
          .badge {
            background: #f0fdfa;
            color: #0f766e;
            padding: 4px 12px;
            border-radius: 9999px;
            font-weight: 600;
            font-size: 12px;
            border: 1px solid #ccfbf1;
          }
          .section {
            margin-bottom: 24px;
          }
          .section-title {
            font-size: 16px;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 8px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
          }
          .grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-top: 12px;
          }
          .stat-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px;
          }
          .stat-label {
            font-size: 11px;
            text-transform: uppercase;
            color: #64748b;
            font-weight: 600;
          }
          .stat-value {
            font-size: 18px;
            font-weight: 700;
            color: #0f172a;
            margin-top: 4px;
          }
          .progress-bar-bg {
            background: #e2e8f0;
            border-radius: 9999px;
            height: 10px;
            overflow: hidden;
            margin-top: 6px;
          }
          .progress-bar-fill {
            background: #0d9488;
            height: 100%;
          }
          .disclaimer {
            margin-top: 32px;
            padding: 12px;
            background: #f8fafc;
            border-radius: 6px;
            font-size: 11px;
            color: #64748b;
            border-left: 3px solid #0f766e;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">KritiSphere Client Room</div>
            <div style="font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 4px;">${validated.projectName}</div>
            <div style="font-size: 12px; color: #64748b;">Week ${validated.weekNumber} (${validated.weekStartDate} to ${validated.weekEndDate})</div>
          </div>
          <div class="badge">Client Safe Report</div>
        </div>

        <div class="section">
          <div class="section-title">Financial Summary / आर्थिक तपशील</div>
          <div class="grid">
            <div class="stat-card">
              <div class="stat-label">Contract Value</div>
              <div class="stat-value">₹${validated.contractValue.toLocaleString('en-IN')}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Total Paid</div>
              <div class="stat-value" style="color: #0d9488;">₹${validated.totalPaid.toLocaleString('en-IN')}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Pending Balance</div>
              <div class="stat-value">₹${pendingAmount.toLocaleString('en-IN')}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Retention (5%)</div>
              <div class="stat-value" style="color: #64748b;">₹${retentionAmount.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Weekly Progress Highlights / कामाचा आढावा</div>
          <ul>
            ${validated.approvedWorkLogs.map((log) => `<li>${log}</li>`).join('')}
          </ul>
        </div>

        <div class="section">
          <div class="section-title">Milestone Status</div>
          ${validated.milestones
            .map(
              (m) => `
            <div style="margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between; font-weight: 600;">
                <span>${m.name}</span>
                <span>${m.percentage}% ${m.isComplete ? '✓ Complete' : ''}</span>
              </div>
              <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: ${m.percentage}%;"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="disclaimer">
          <strong>Privacy & Legal Notice:</strong> This client progress report is confidential and intended solely for the property owner. It reflects verified physical site execution and stage-wise billing status. All internal contractor material purchase rates and daily wages remain proprietary.
        </div>
      </body>
      </html>
    `;

    return new Response(
      JSON.stringify({
        success: true,
        report: clientSafeData,
        htmlPreview: reportHtml,
        downloadUrl: `data:text/html;charset=utf-8,${encodeURIComponent(reportHtml)}`,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: 'Failed to generate weekly report',
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
