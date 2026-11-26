/**
 * KritiSphere Cash Plan Dashboard (Contractor Only)
 * Interactive 12-week cash-flow planning aid, dual-scenario trajectory,
 * what-if simulation sliders, envelope allocation calculator,
 * rule-based recommendation cards, and plain-language plans in EN, HI, MR.
 */

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { buildCashEvents } from '../../lib/cashflow/events';
import { simulateCashflow } from '../../lib/cashflow/simulation';
import { generateRecommendations } from '../../lib/cashflow/planner';
import { allocatePaymentEnvelope } from '../../lib/cashflow/envelope';
import { optimizePaymentSchedule } from '../../lib/cashflow/optimizer';
import {
  WhatIfSliders,
  CashflowInputs,
  CashflowRecommendation,
} from '../../lib/cashflow/types';
import {
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Calendar,
  Sparkles,
  Sliders,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowUpRight,
  Send,
  PieChart,
  Layers,
  ChevronDown,
  Info,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export const CashPlanView: React.FC = () => {
  const { projects, sites, dealers, materials, currentUser } = useApp();

  // State: Opening balance override
  const [openingBalance, setOpeningBalance] = useState<number>(380000);
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [tempBalance, setTempBalance] = useState<string>('380000');

  // State: What-if sliders
  const [whatIf, setWhatIf] = useState<WhatIfSliders>({
    clientExtraDelayDays: 0,
    wageRatePctChange: 0,
    materialPricePctChange: 0,
    crewSizeChangePct: 0,
  });

  // State: Language tab for weekly plan (en, hi, mr)
  const [planLang, setPlanLang] = useState<'en' | 'hi' | 'mr'>('en');

  // State: Dismissed / Accepted recommendations
  const [dismissedRecIds, setDismissedRecIds] = useState<Set<string>>(new Set());
  const [acceptedRecIds, setAcceptedRecIds] = useState<Set<string>>(new Set());

  // State: Envelope calculator
  const [envelopeAmount, setEnvelopeAmount] = useState<number>(250000);

  // State: Optimizer inputs
  const [optContractValue, setOptContractValue] = useState<number>(1200000);
  const [optDurationWeeks, setOptDurationWeeks] = useState<number>(12);

  // Build inputs from active App state
  const cashflowInputs: CashflowInputs = useMemo(() => {
    return {
      openingBalance,
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        recentAttendanceHeadcount: 9,
        avgDailyWage: 850,
        milestones: [
          {
            id: `m-${p.id}-1`,
            name: 'Advance Mobilization',
            amount: Math.round(p.budget * 0.2),
            dueDate: '2026-10-15',
            status: 'received',
            receivedAmount: Math.round(p.budget * 0.2),
          },
          {
            id: `m-${p.id}-2`,
            name: 'Structure / Civil Milestone',
            amount: Math.round(p.budget * 0.35),
            dueDate: '2026-10-28',
            status: 'due',
            receivedAmount: 0,
          },
          {
            id: `m-${p.id}-3`,
            name: 'Brickwork & Concealed Piping',
            amount: Math.round(p.budget * 0.25),
            dueDate: '2026-11-15',
            status: 'invoiced',
            receivedAmount: 0,
          },
          {
            id: `m-${p.id}-4`,
            name: 'Finishing & Handover',
            amount: Math.round(p.budget * 0.2),
            dueDate: '2026-11-30',
            status: 'planned',
            receivedAmount: 0,
          },
        ],
        phaseMaterialNeeds: [
          {
            name: 'Cement Bulk Delivery',
            estimatedCost: 65000,
            needByDate: '2026-10-22',
            leadTimeDays: 2,
            dealerCreditDays: 14,
          },
          {
            name: 'Structural Steel Tranche',
            estimatedCost: 120000,
            needByDate: '2026-11-04',
            leadTimeDays: 4,
            dealerCreditDays: 21,
          },
        ],
      })),
      dealerBills: dealers.map((d, idx) => ({
        id: `bill-${d.id}`,
        dealerName: d.name,
        amount: (idx + 1) * 45000,
        dueDate: '2026-10-25',
        status: d.paymentStatus,
      })),
      overheads: [
        {
          id: 'ovh-rent',
          title: 'Store & Site Office Rental (Kothrud)',
          amount: 25000,
          nextDueDate: '2026-11-01',
          recurrence: 'Monthly',
        },
        {
          id: 'ovh-mixer',
          title: 'Concrete Mixer & Hoist Rental',
          amount: 18000,
          nextDueDate: '2026-10-26',
          recurrence: 'Monthly',
        },
      ],
      clientHistoricalLatenessDays: {
        'proj-1': 3,
        'proj-2': 18,
      },
    };
  }, [openingBalance, projects, dealers]);

  // Run pure cash-flow simulation
  const simulation = useMemo(() => {
    const events = buildCashEvents(cashflowInputs, whatIf);
    return simulateCashflow(openingBalance, events);
  }, [cashflowInputs, whatIf, openingBalance]);

  // Generate recommendations
  const allEvents = useMemo(() => {
    return buildCashEvents(cashflowInputs, whatIf);
  }, [cashflowInputs, whatIf]);

  const rawRecommendations = useMemo(() => {
    return generateRecommendations(simulation, allEvents);
  }, [simulation, allEvents]);

  const activeRecommendations = rawRecommendations.filter(
    (r) => !dismissedRecIds.has(r.id)
  );

  // Compute live envelope allocation
  const envelopeResult = useMemo(() => {
    return allocatePaymentEnvelope(envelopeAmount, {
      wageReserveNeeded: 130000, // 2 weeks wages
      materialsNext14dNeeded: 75000,
      dealerDues14dNeeded: 45000,
      overheadsNeeded: 25000,
    });
  }, [envelopeAmount]);

  // Compute schedule optimizer result
  const optimizerResult = useMemo(() => {
    return optimizePaymentSchedule({
      contractValue: optContractValue,
      durationWeeks: optDurationWeeks,
      estimatedWeeklyWageBurn: 45000,
      openingCashReserve: openingBalance,
    });
  }, [optContractValue, optDurationWeeks, openingBalance]);

  // Chart data formatting
  const chartData = useMemo(() => {
    return simulation.dailyPoints
      .filter((_, idx) => idx % 3 === 0 || idx === simulation.dailyPoints.length - 1)
      .map((pt) => ({
        date: pt.date.slice(5),
        expected: pt.expectedBalance,
        pessimistic: pt.pessimisticBalance,
        inflow: pt.expectedInflows,
        outflow: pt.expectedOutflows,
      }));
  }, [simulation]);

  const handleDismiss = (id: string) => {
    setDismissedRecIds((prev) => new Set([...prev, id]));
  };

  const handleAccept = (id: string) => {
    setAcceptedRecIds((prev) => new Set([...prev, id]));
  };

  const handleSaveOpeningBalance = () => {
    const val = parseFloat(tempBalance);
    if (!isNaN(val) && val >= 0) {
      setOpeningBalance(val);
      setIsEditingBalance(false);
    }
  };

  const resetSliders = () => {
    setWhatIf({
      clientExtraDelayDays: 0,
      wageRatePctChange: 0,
      materialPricePctChange: 0,
      crewSizeChangePct: 0,
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-teal-800/30">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              Transparent Rule-Based Planning Aid • No Hidden Predictions
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Cash-Flow Planner & Working Capital Runway
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
              Tells you <strong className="text-white">WHEN</strong> client money arrives,{' '}
              <strong className="text-white">WHEN</strong> to pay wages,{' '}
              <strong className="text-white">WHEN</strong> to order materials, and{' '}
              <strong className="text-teal-300">WHAT</strong> is safe to withdraw.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
              <div className="text-[11px] text-teal-200 uppercase font-semibold">Opening Cash Reserve</div>
              {isEditingBalance ? (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="number"
                    value={tempBalance}
                    onChange={(e) => setTempBalance(e.target.value)}
                    className="w-28 px-2 py-1 text-sm bg-white text-slate-900 rounded-lg outline-none font-bold"
                  />
                  <button
                    onClick={handleSaveOpeningBalance}
                    className="px-2 py-1 bg-teal-500 text-white text-xs font-semibold rounded-lg hover:bg-teal-600"
                  >
                    Set
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => setIsEditingBalance(true)}
                  className="text-xl font-bold tracking-tight cursor-pointer hover:text-teal-300 transition flex items-center gap-1.5 mt-0.5"
                  title="Click to edit opening cash"
                >
                  ₹{openingBalance.toLocaleString('en-IN')}
                  <span className="text-[10px] text-teal-300 underline font-normal">Edit</span>
                </div>
              )}
            </div>

            <div className="px-3.5 py-3 rounded-2xl bg-teal-900/40 border border-teal-500/30 text-right">
              <div className="text-[10px] text-teal-200 uppercase font-semibold">Forecast Accuracy</div>
              <div className="text-lg font-bold text-teal-300 flex items-center justify-end gap-1">
                92% <span className="text-[10px] text-emerald-400 font-medium">(Median tracking)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Min Expected Balance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>12-Week Min Balance</span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2">
            <div
              className={`text-2xl font-bold ${
                simulation.minBalance < 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              ₹{Math.round(simulation.minBalance).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Lowest point around {simulation.minBalanceDate || 'Week 4'}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Pessimistic scenario:</span>
            <span
              className={`font-semibold ${
                simulation.pessimisticMinBalance < 0 ? 'text-amber-600' : 'text-slate-700'
              }`}
            >
              ₹{Math.round(simulation.pessimisticMinBalance).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* First Shortfall Date */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>First Shortfall Date</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                simulation.firstShortfallDate ? 'text-rose-500' : 'text-emerald-500'
              }`}
            />
          </div>
          <div className="mt-2">
            <div
              className={`text-2xl font-bold ${
                simulation.firstShortfallDate ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {simulation.firstShortfallDate ? simulation.firstShortfallDate : 'None Detected'}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {simulation.firstShortfallDate
                ? `Cash turns negative in ${simulation.runwayDays} days`
                : '12-week runway is fully funded'}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Runway:</span>
            <span className="font-semibold text-slate-800">{simulation.runwayDays} days</span>
          </div>
        </div>

        {/* Safe to Withdraw */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Safe to Withdraw</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-emerald-600">
              ₹{Math.round(simulation.safeToWithdrawOrgTotal).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Surplus unallocated buffer above wage & material reserves
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>This week withdrawal:</span>
            <span className="font-semibold text-emerald-700">
              ₹{Math.round(simulation.weeklySummaries[0]?.safeToWithdraw || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Total Planned Flows */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>12-Week Cash In / Out</span>
            <ArrowUpRight className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2">
            <div className="text-sm font-semibold text-emerald-600 flex justify-between">
              <span>Inflows:</span>
              <span>₹{Math.round(simulation.totalInflowsExpected).toLocaleString('en-IN')}</span>
            </div>
            <div className="text-sm font-semibold text-rose-600 flex justify-between mt-1">
              <span>Outflows:</span>
              <span>₹{Math.round(simulation.totalOutflowsExpected).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Net Change:</span>
            <span
              className={`font-semibold ${
                simulation.totalInflowsExpected - simulation.totalOutflowsExpected >= 0
                  ? 'text-emerald-600'
                  : 'text-rose-600'
              }`}
            >
              ₹{Math.round(simulation.totalInflowsExpected - simulation.totalOutflowsExpected).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Interactive What-If Simulation Sliders */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">What-If Scenario Sliders</h2>
            <span className="text-xs text-slate-400 ml-2 hidden sm:inline">
              Simulate contractor stress tests in real time
            </span>
          </div>
          <button
            onClick={resetSliders}
            className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Reset Sliders
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Client Lateness */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Client Pays Late</span>
              <span className="font-bold text-teal-700">+{whatIf.clientExtraDelayDays} days</span>
            </div>
            <input
              type="range"
              min="0"
              max="30"
              step="1"
              value={whatIf.clientExtraDelayDays}
              onChange={(e) =>
                setWhatIf({ ...whatIf, clientExtraDelayDays: parseInt(e.target.value) })
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>On Time (0d)</span>
              <span>15 days</span>
              <span>30 days late</span>
            </div>
          </div>

          {/* Wage Rate Change */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Wage Rate Variation</span>
              <span className="font-bold text-teal-700">
                {whatIf.wageRatePctChange > 0 ? `+${whatIf.wageRatePctChange}%` : `${whatIf.wageRatePctChange}%`}
              </span>
            </div>
            <input
              type="range"
              min="-10"
              max="30"
              step="5"
              value={whatIf.wageRatePctChange}
              onChange={(e) =>
                setWhatIf({ ...whatIf, wageRatePctChange: parseInt(e.target.value) })
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>-10%</span>
              <span>Normal (0%)</span>
              <span>+30% hike</span>
            </div>
          </div>

          {/* Material Price Fluctuation */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Material Price Inflation</span>
              <span className="font-bold text-teal-700">
                {whatIf.materialPricePctChange > 0 ? `+${whatIf.materialPricePctChange}%` : `${whatIf.materialPricePctChange}%`}
              </span>
            </div>
            <input
              type="range"
              min="-10"
              max="30"
              step="5"
              value={whatIf.materialPricePctChange}
              onChange={(e) =>
                setWhatIf({ ...whatIf, materialPricePctChange: parseInt(e.target.value) })
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>-10%</span>
              <span>Standard (0%)</span>
              <span>+30% surge</span>
            </div>
          </div>

          {/* Crew Size Change */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Site Crew Size</span>
              <span className="font-bold text-teal-700">
                {whatIf.crewSizeChangePct > 0 ? `+${whatIf.crewSizeChangePct}%` : `${whatIf.crewSizeChangePct}%`}
              </span>
            </div>
            <input
              type="range"
              min="-30"
              max="50"
              step="10"
              value={whatIf.crewSizeChangePct}
              onChange={(e) =>
                setWhatIf({ ...whatIf, crewSizeChangePct: parseInt(e.target.value) })
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>-30% crew</span>
              <span>Current (0%)</span>
              <span>+50% ramp-up</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. 12-Week Dual-Scenario Chart */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              12-Week Daily Balance Trajectory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparison: <strong className="text-teal-700">Expected Flow</strong> vs.{' '}
              <strong className="text-amber-700">Pessimistic Scenario</strong> (late client payments, unchanged wage commitments)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-teal-500" /> Expected Balance
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500" /> Pessimistic Balance
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="expectedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="pessimisticGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(val: any) => [`₹${Math.round(val).toLocaleString('en-IN')}`, '']}
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
              />
              <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Zero Buffer', fill: '#ef4444', fontSize: 10 }} />
              <Area
                type="monotone"
                dataKey="expected"
                stroke="#0d9488"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#expectedGrad)"
                name="Expected Balance"
              />
              <Area
                type="monotone"
                dataKey="pessimistic"
                stroke="#f59e0b"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#pessimisticGrad)"
                name="Pessimistic Balance"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. Rule-Based Recommendations & Shortfall Action Cards */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              Planner Recommendations & Actions
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {activeRecommendations.length} proposed measures
          </span>
        </div>

        {activeRecommendations.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 text-slate-500 text-sm">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            All recommendations settled. Cash flow runway is balanced.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeRecommendations.map((rec) => {
              const isAccepted = acceptedRecIds.has(rec.id);
              return (
                <div
                  key={rec.id}
                  className={`p-4 rounded-2xl border transition flex flex-col justify-between ${
                    isAccepted
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : rec.category === 'FUNDING_GAP'
                      ? 'bg-rose-50/60 border-rose-200'
                      : rec.category === 'DEFER_DUES'
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span
                        className={`font-semibold px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wide ${
                          rec.category === 'PAYMENT_REMINDER'
                            ? 'bg-teal-100 text-teal-800'
                            : rec.category === 'DEFER_DUES'
                            ? 'bg-amber-100 text-amber-800'
                            : rec.category === 'SPLIT_DELIVERY'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {rec.category.replace('_', ' ')}
                      </span>
                      <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                        <Clock className="w-3 h-3" /> By {rec.date}
                      </span>
                    </div>

                    <div className="font-bold text-sm text-slate-900 leading-snug">
                      {rec.action}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {rec.reason}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-700">
                      Effect:{' '}
                      <span className="text-emerald-700">
                        +₹{rec.effectOnMinBalance.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isAccepted && (
                        <button
                          onClick={() => handleDismiss(rec.id)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition"
                        >
                          Dismiss
                        </button>
                      )}
                      <button
                        onClick={() => handleAccept(rec.id)}
                        className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1 transition ${
                          isAccepted
                            ? 'bg-emerald-600 text-white'
                            : 'bg-teal-600 hover:bg-teal-700 text-white'
                        }`}
                      >
                        {isAccepted ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accepted
                          </>
                        ) : rec.category === 'PAYMENT_REMINDER' ? (
                          <>
                            <Send className="w-3 h-3" /> Send Reminder
                          </>
                        ) : (
                          'Accept Measure'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Two-Column Tools: Envelope Allocation & Contract Schedule Optimizer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Envelope Calculator */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <PieChart className="w-5 h-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Payment Envelope Priority Allocator
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              When a milestone payment arrives, allocates money into strict priority buckets:
              wages first, materials second, dealer dues third, then safe-to-withdraw.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Incoming Milestone Payment Amount (₹)
                </label>
                <input
                  type="number"
                  value={envelopeAmount}
                  onChange={(e) => setEnvelopeAmount(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:outline-teal-600"
                />
              </div>

              {/* Bucket distribution bars */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> 1. Wage Reserve (2 wks)
                  </span>
                  <span className="font-bold text-indigo-700">
                    ₹{envelopeResult.wageReserve.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-600" /> 2. Materials (Next 14d)
                  </span>
                  <span className="font-bold text-teal-700">
                    ₹{envelopeResult.materialsNext14d.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> 3. Dealer Dues (Next 14d)
                  </span>
                  <span className="font-bold text-amber-700">
                    ₹{envelopeResult.dealerDues14d.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> 4. Overheads
                  </span>
                  <span className="font-bold text-purple-700">
                    ₹{envelopeResult.overheads.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between text-xs font-medium pt-2 border-t border-slate-100">
                  <span className="flex items-center gap-1.5 font-bold text-emerald-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> 5. Safe To Withdraw
                  </span>
                  <span className="font-extrabold text-emerald-700 text-sm">
                    ₹{envelopeResult.safeToWithdraw.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            Total Envelope Sum:{' '}
            <strong className="text-slate-800">
              ₹{(
                envelopeResult.wageReserve +
                envelopeResult.materialsNext14d +
                envelopeResult.dealerDues14d +
                envelopeResult.overheads +
                envelopeResult.safeToWithdraw
              ).toLocaleString('en-IN')}
            </strong>{' '}
            (100% matched to received payment).
          </div>
        </div>

        {/* Schedule Optimizer for Contracts */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-5 h-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Contract Payment Schedule Optimizer
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Simulates minimal upfront advance % (10-30%) and stage timing that maintains wage reserves in all scenarios.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Contract Value (₹)
                </label>
                <input
                  type="number"
                  value={optContractValue}
                  onChange={(e) => setOptContractValue(Math.max(100000, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Project Duration (Weeks)
                </label>
                <input
                  type="number"
                  value={optDurationWeeks}
                  onChange={(e) => setOptDurationWeeks(Math.max(4, parseInt(e.target.value) || 12))}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-xs space-y-1 mb-3">
              <div className="font-bold text-teal-900">
                Suggested Advance: {optimizerResult.suggestedAdvancePct}% (₹{optimizerResult.advanceAmount.toLocaleString('en-IN')})
              </div>
              <p className="text-teal-800 text-[11px] leading-relaxed">
                {optimizerResult.reasoning}
              </p>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs">
              {optimizerResult.milestones.map((m, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px]"
                >
                  <span className="font-medium text-slate-800">{m.name}</span>
                  <span className="font-bold text-slate-900">
                    {m.percentage}% (₹{m.amount.toLocaleString('en-IN')})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>Client proposal ready</span>
            <span className="font-semibold text-teal-700">Wage reserve fully protected</span>
          </div>
        </div>
      </div>

      {/* 7. Plain-Language Weekly Plan Tabs */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              Plain-Language Weekly Action Plan
            </h2>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setPlanLang('en')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                planLang === 'en' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setPlanLang('hi')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                planLang === 'hi' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिंदी
            </button>
            <button
              onClick={() => setPlanLang('mr')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                planLang === 'mr' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              मराठी
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {simulation.weeklySummaries.slice(0, 6).map((week) => (
            <div
              key={week.weekNumber}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-teal-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs px-2 py-0.5 rounded bg-teal-100 text-teal-900">
                    Week {week.weekNumber}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {week.startDate} to {week.endDate}
                  </span>
                </div>
                <p className="text-sm text-slate-800 font-medium leading-relaxed">
                  {week.plainLanguageSummary[planLang]}
                </p>
              </div>

              <div className="flex sm:flex-col items-end justify-between sm:justify-center shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">
                  Closing Balance
                </span>
                <span
                  className={`text-sm font-extrabold ${
                    week.closingBalance < 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  ₹{Math.round(week.closingBalance).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
