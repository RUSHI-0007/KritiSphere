import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  TrendingUp,
  AlertTriangle,
  Plus,
} from 'lucide-react';

interface CostOverrunEngineProps {
  onOpenClientChange: () => void;
}

export const CostOverrunEngine: React.FC<CostOverrunEngineProps> = ({ onOpenClientChange }) => {
  const { projects, materials, alerts } = useApp();

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-rose-600" />
            <span>Cost Overrun & Delay Early Warning Engine</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-world mathematical cost models identifying material rate inflation, wastage, overtime, & project extension penalties
          </p>
        </div>

        <button
          onClick={onOpenClientChange}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>+ Log Client Change Order</span>
        </button>
      </div>

      {/* Early Warning Cards */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Detected Financial & Delay Risks
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.map((al) => (
            <div
              key={al.id}
              className={`p-5 rounded-2xl border flex items-start gap-4 shadow-xs ${
                al.severity === 'RED'
                  ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                  al.severity === 'RED' ? 'bg-rose-200 text-rose-800' : 'bg-amber-200 text-amber-800'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>

              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">{al.title}</h3>
                  <span className="text-[10px] font-mono text-slate-500">{al.date}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{al.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Project Cost Breakdown */}
      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Project Cost & Margin Projections
        </h2>

        <div className="grid grid-cols-1 gap-6">
          {projects.map((proj) => {
            const variance = proj.projectedFinalCost - proj.budget;
            const isOverrun = variance > 0;
            const projMaterials = materials.filter((m) => m.projectId === proj.id);

            const matCostUsed = projMaterials.reduce(
              (sum, m) => sum + (m.quantityUsed + m.wastageQuantity) * m.currentRate,
              0
            );
            const labourEst = Math.round(proj.actualCost * 0.45);
            const siteOverheadEst = Math.round(proj.actualCost * 0.15);

            return (
              <div key={proj.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{proj.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Client: {proj.clientName} • Contract Value: ₹{(proj.contractValue / 100000).toFixed(2)}L
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-500">Projected Final Cost</div>
                    <div className="text-xl font-bold text-slate-900">
                      ₹{(proj.projectedFinalCost / 100000).toFixed(2)}L{' '}
                      <span className={`text-xs font-bold ${isOverrun ? 'text-rose-600' : 'text-emerald-600'}`}>
                        ({isOverrun ? `+₹${(variance / 100000).toFixed(2)}L Overrun` : 'On Budget'})
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3 Main Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <span className="text-xs text-slate-500 font-medium block mb-1">Approved Budget</span>
                    <div className="text-2xl font-bold text-slate-900">
                      ₹{(proj.budget / 100000).toFixed(2)}L
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">Baseline limit</div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <span className="text-xs text-slate-500 font-medium block mb-1">Actual Spent To-Date</span>
                    <div className="text-2xl font-bold text-sky-700">
                      ₹{(proj.actualCost / 100000).toFixed(2)}L
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {Math.round((proj.actualCost / proj.budget) * 100)}% of budget utilized
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <span className="text-xs text-slate-500 font-medium block mb-1">Projected Final Cost</span>
                    <div className={`text-2xl font-bold ${isOverrun ? 'text-rose-600' : 'text-emerald-600'}`}>
                      ₹{(proj.projectedFinalCost / 100000).toFixed(2)}L
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Includes delay penalties (+₹3.5k/day)
                    </div>
                  </div>
                </div>

                {/* Expense Breakdown */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Actual Expense Category Breakdown
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Material Expenses</span>
                      <span className="font-bold text-teal-700 text-sm">₹{(matCostUsed / 100000).toFixed(2)}L</span>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Labour & Overtime Wages</span>
                      <span className="font-bold text-teal-900 text-sm">₹{(labourEst / 100000).toFixed(2)}L</span>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Site Expenses & Petty</span>
                      <span className="font-bold text-slate-800 text-sm">₹{(siteOverheadEst / 100000).toFixed(2)}L</span>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Delay Overhead Penalty</span>
                      <span className="font-bold text-rose-600 text-sm">₹{(proj.delayDays * 3500).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
