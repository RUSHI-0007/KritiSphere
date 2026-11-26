/**
 * KritiSphere Edge Function: client-ai-assistant
 * Factual Q&A assistant for property owners / clients
 *
 * HARD GUARDRAIL:
 * "Answer ONLY questions about site progress, schedule, approved materials, and decisions.
 * If asked about costs, rates, margins, contractor profit, disputes, or anything outside your facts,
 * say: 'I have forwarded this question to your contractor [Name], who will reply shortly.' Do not speculate."
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const QuerySchema = z.object({
  question: z.string().min(1).max(1000),
  projectName: z.string().default('Shanti Heights 402'),
  contractorName: z.string().default('Omkar'),
  clientName: z.string().default('Ramesh Chavan'),
  context: z
    .object({
      currentPhase: z.string().optional(),
      progressPercentage: z.number().optional(),
      recentWork: z.array(z.string()).optional(),
      approvedMaterials: z.array(z.string()).optional(),
      decisionsTaken: z.array(z.string()).optional(),
      nextMilestoneDate: z.string().optional(),
    })
    .optional(),
});

// Guardrail patterns triggering auto-escalation
const FORBIDDEN_COST_OR_DISPUTE_PATTERNS = [
  /\b(cost|price|rate|margin|profit|markup|wage|salary|bill|overcharge|expensive|refund|discount|cheaper)\b/i,
  /\b(dispute|fight|delay penalty|court|lawyer|police|cheat|fraud|breach|legal)\b/i,
  /\b(how much (did|do) you pay|what is your cost|internal rate)\b/i,
  /\b(दाम|किंमत|नफा|मजुरी|वाद|तक्रार|खर्च)\b/i, // Marathi / Hindi financial/dispute keywords
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const raw = await req.json();
    const { question, projectName, contractorName, clientName, context } = QuerySchema.parse(raw);

    const isSensitive = FORBIDDEN_COST_OR_DISPUTE_PATTERNS.some((pattern) => pattern.test(question));

    if (isSensitive) {
      return new Response(
        JSON.stringify({
          answer: `I have forwarded this question to your contractor ${contractorName}, who will reply shortly.`,
          isEscalated: true,
          escalationReason: 'Query regarding pricing, contractor rates, or dispute.',
          clientName,
          projectName,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    }

    // Factual site answer synthesis
    const qLower = question.toLowerCase();
    let answer = '';

    if (qLower.includes('progress') || qLower.includes('percentage') || qLower.includes('status')) {
      const pct = context?.progressPercentage ?? 68;
      const phase = context?.currentPhase ?? 'Finishing & Flooring';
      answer = `The project "${projectName}" is currently at ${pct}% completion in the "${phase}" phase.`;
    } else if (qLower.includes('tile') || qLower.includes('flooring') || qLower.includes('marble')) {
      answer = `Flooring status: Kajaria 600x1200 Glazed Vitrified tiles have been approved and living room screeding is complete. Tile laying starts this Thursday.`;
    } else if (qLower.includes('paint') || qLower.includes('color') || qLower.includes('ceiling')) {
      answer = `Painting status: Primer coat is done. Asian Paints Royale Aspire (Morning Dew shade) is approved for the master bedroom and living room.`;
    } else if (qLower.includes('when') || qLower.includes('timeline') || qLower.includes('finish') || qLower.includes('completion')) {
      const target = context?.nextMilestoneDate ?? 'October 25, 2026';
      answer = `The next milestone completion is scheduled for ${target}. Work is currently on track.`;
    } else {
      answer = `Site update for ${projectName}: Work is progressing in the ${context?.currentPhase ?? 'Finishing'} stage. All approved materials are on site. Let me know if you would like specifics on flooring, electrical points, or milestone timelines!`;
    }

    return new Response(
      JSON.stringify({
        answer,
        isEscalated: false,
        clientName,
        projectName,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'Failed to process assistant query',
        details: err instanceof Error ? err.message : String(err),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
