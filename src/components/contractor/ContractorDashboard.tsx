import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MaterialRequest } from '../../types';
import { ModifyRequestModal } from './ModifyRequestModal';
import {
  Building2,
  AlertTriangle,
  TrendingUp,
  Package,
  Users,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  IndianRupee,
  FileText,
  Edit3,
  Truck,
  ShieldCheck,
  Mic,
} from 'lucide-react';

interface ContractorDashboardProps {
  onOpenDailyUpdate: () => void;
  onOpenMaterialRequest: () => void;
  onOpenClientChange: () => void;
  onNavigateToProjects: () => void;
  onNavigateToMaterials: () => void;
  onNavigateToCostEngine: () => void;
}

export const ContractorDashboard: React.FC<ContractorDashboardProps> = ({
  onOpenClientChange,
  onNavigateToProjects,
  onNavigateToMaterials,
  onNavigateToCostEngine,
}) => {
  const {
    projects,
    sites,
    materials,
    materialRequests,
    dailySiteUpdates,
    alerts,
    attendanceRecords,
    approveMaterialRequest,
    rejectMaterialRequest,
    advanceRequestToProcurement,
    currentUser,
  } = useApp();

  const [modifyModalReq, setModifyModalReq] = useState<MaterialRequest | null>(null);

  // Aggregate KPI metrics
  const totalBudget = projects.reduce((sum, p) => sum + p.budget, 0);
  const totalActualCost = projects.reduce((sum, p) => sum + p.actualCost, 0);
  const totalProjectedCost = projects.reduce((sum, p) => sum + p.projectedFinalCost, 0);
  const totalOverrun = Math.max(0, totalProjectedCost - totalBudget);

  const pendingRequests = materialRequests.filter(
    (r) => r.status === 'Pending Review' || r.status === 'Requested'
  );
  const approvedAwaitingProcurement = materialRequests.filter(
    (r) => r.status === 'Approved' || r.status === 'Modified & Approved'
  );
  const todayAttendance = attendanceRecords.filter(
    (a) => a.date === new Date().toISOString().split('T')[0] && a.status === 'Present'
  );

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-200">
              Contractor Command Center
            </span>
            <span className="text-xs text-slate-500">• Logged as {currentUser.name} (Contractor)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Multi-Project Review & Decision Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
            Site Supervisors report site shortages, daily stock usage & site progress. Review pending site material requests, evaluate budget impact, and make approval decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button onClick={onNavigateToMaterials} className="btn-secondary">
            <Package className="w-4 h-4 text-teal-600" />
            <span>All Site Materials ({materialRequests.length})</span>
          </button>

          <button onClick={onOpenClientChange} className="btn-primary">
            <FileText className="w-4 h-4" />
            <span>+ Change Order</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Active Projects</span>
            <Building2 className="w-4 h-4 text-teal-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{projects.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{sites.length} Active Sites</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Total Contract Budget</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900">₹{(totalBudget / 100000).toFixed(1)}L</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Contractor Limit</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Actual Cost Spent</span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div>
            <div className="text-xl font-bold text-teal-700">₹{(totalActualCost / 100000).toFixed(2)}L</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Stock + Wages + Fees</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Projected Overrun</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div>
            <div className={`text-xl font-bold ${totalOverrun > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {totalOverrun > 0 ? `+₹${(totalOverrun / 100000).toFixed(2)}L` : '₹0'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {totalOverrun > 0 ? '🔴 Over Budget Warning' : '🟢 Within Budget'}
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Workers On-Site</span>
            <Users className="w-4 h-4 text-teal-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-teal-700">{todayAttendance.length || 18}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Present Today</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Pending Requests</span>
            <Package className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-600">{pendingRequests.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Site Requirements</div>
          </div>
        </div>
      </div>

      {/* Early Warning Alert Section */}
      {alerts.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <h2 className="text-base font-bold text-slate-900">Live Early Warning & Delay Risk Alerts</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                {alerts.length} Active
              </span>
            </div>
            <button
              onClick={onNavigateToCostEngine}
              className="text-xs text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1"
            >
              <span>Full Cost Analysis</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alerts.map((al) => (
              <div
                key={al.id}
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  al.severity === 'RED'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                    : al.severity === 'ORANGE'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-teal-50/70 border-teal-200 text-teal-950'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold ${
                    al.severity === 'RED'
                      ? 'bg-rose-200 text-rose-800'
                      : al.severity === 'ORANGE'
                      ? 'bg-amber-200 text-amber-800'
                      : 'bg-teal-200 text-teal-800'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold leading-snug">{al.title}</h3>
                    <span className="text-[10px] text-slate-500 font-mono">{al.date}</span>
                  </div>
                  <p className="text-xs mt-1 text-slate-700 leading-relaxed">{al.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Projects Overview + Right Sidebar (Pending Requests & Live Feed) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projects Section (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-700" />
              <span>Projects & Site Locations</span>
            </h2>
            <button
              onClick={onNavigateToProjects}
              className="text-xs text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1"
            >
              <span>Manage Sites ({sites.length})</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {projects.map((project) => {
              const projSites = sites.filter((s) => s.projectId === project.id);
              const variance = project.projectedFinalCost - project.budget;
              const isOverrun = variance > 0;

              return (
                <div
                  key={project.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
                >
                  {/* Top Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{project.name}</h3>
                        <span
                          className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                            project.status === 'On Track'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : project.status === 'Delayed'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {project.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Client: <strong className="text-slate-800">{project.clientName}</strong> ({project.clientContact}) • {project.address}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs text-slate-500 font-medium">Budget vs Projected</div>
                      <div className="text-sm font-bold text-slate-900">
                        ₹{(project.budget / 100000).toFixed(2)}L{' '}
                        <span className={`text-xs ${isOverrun ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}`}>
                          ({isOverrun ? `+₹${(variance / 100000).toFixed(2)}L Over` : 'On Budget'})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Progress & Days */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-600 font-semibold">Overall Site Progress</span>
                        <span className="font-bold text-teal-700">{project.overallProgress}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                        <div
                          className="bg-teal-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${project.overallProgress}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center">
                      <span className="text-[10px] text-slate-500 block font-medium">Timeline Elapsed</span>
                      <span className="text-xs font-bold text-slate-800">
                        {project.daysElapsed} Days elapsed ({project.daysRemaining} remaining)
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-center">
                      <span className="text-[10px] text-slate-500 block font-medium">Projected Delay</span>
                      <span className={`text-xs font-bold ${project.delayDays > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {project.delayDays > 0 ? `+${project.delayDays} Days Delay` : 'On Schedule'}
                      </span>
                    </div>
                  </div>

                  {/* Nested Sites Cards */}
                  <div className="pt-3 border-t border-slate-100">
                    <div className="text-xs font-semibold text-slate-500 mb-2 flex items-center justify-between">
                      <span>Active Construction Sites ({projSites.length})</span>
                      <span className="text-[11px] text-slate-400">Assigned Supervisors</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {projSites.map((site) => (
                        <div
                          key={site.id}
                          className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-teal-600" />
                              <span>{site.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Phase: <strong className="text-teal-700">{site.phase}</strong> • Supervisor: {site.supervisorName}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-bold text-emerald-700">{site.currentProgress}%</span>
                            <div className="text-[10px] text-slate-500">{site.activeLabourCount} Labour</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Pending Requests & Live Feed */}
        <div className="space-y-6">
          {/* Pending Material Requests Review Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-600" />
                <span>Pending Material Requests</span>
              </h2>
              <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                {pendingRequests.length} Awaiting Approval
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto mb-2 opacity-80" />
                No pending material requests from site supervisors. All requests have been processed.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((req) => {
                  const targetMat = materials.find(
                    (m) => m.siteId === req.siteId && m.name.toLowerCase().includes(req.materialName.toLowerCase())
                  );
                  const rate = targetMat?.currentRate || 350;
                  const estimatedCost = req.requiredQuantity * rate;

                  return (
                    <div key={req.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-bold text-slate-900">{req.materialName}</h3>
                            <span
                              className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                                req.priority === 'High'
                                  ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                  : 'bg-amber-100 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {req.priority} Priority
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Requested By: <strong className="text-slate-900">{req.requestedBy}</strong> ({req.requestedByRole || 'Site Supervisor'})
                          </p>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                          Req by: {req.requiredByDate}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-white p-2.5 rounded-lg border border-slate-200">
                        <div>
                          <span className="text-slate-500 block text-[10px]">Site & Project</span>
                          <span className="font-semibold text-slate-800">{req.siteName}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Current Site Stock</span>
                          <span className="font-bold text-amber-700">{req.currentStock || 0} {req.unit}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Requested Quantity</span>
                          <span className="font-bold text-slate-900">{req.requiredQuantity} {req.unit}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px]">Est. Cost Impact</span>
                          <span className="font-bold text-emerald-700">₹{estimatedCost.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="bg-amber-50/80 p-2.5 rounded-lg border border-amber-200 text-xs text-amber-900 italic">
                        "Reason: {req.reason}"
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-1">
                        <button
                          onClick={() => approveMaterialRequest(req.id)}
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1 transition shadow-2xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => setModifyModalReq(req)}
                          className="py-1.5 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1 transition shadow-2xs"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Modify</span>
                        </button>
                        <button
                          onClick={() => rejectMaterialRequest(req.id, 'Budget constraint')}
                          className="py-1.5 px-2.5 bg-white hover:bg-rose-50 text-rose-700 border border-slate-300 font-semibold text-xs rounded-lg flex items-center gap-1 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Approved Requests Awaiting Procurement */}
          {approvedAwaitingProcurement.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  <span>Approved Requests — Ready for Order</span>
                </h2>
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">
                  {approvedAwaitingProcurement.length} Approved
                </span>
              </div>

              <div className="space-y-2">
                {approvedAwaitingProcurement.map((req) => (
                  <div key={req.id} className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-emerald-950">
                        {req.materialName} ({req.approvedQuantity || req.requiredQuantity} {req.unit})
                      </div>
                      <div className="text-[11px] text-emerald-800">
                        {req.siteName} • {req.status}
                      </div>
                    </div>
                    <button
                      onClick={() => advanceRequestToProcurement(req.id)}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs flex items-center gap-1 shadow-2xs transition"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Place Order</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Site Updates Feed */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-600" />
                <span>Live Site Updates Feed</span>
              </h2>
              <span className="text-xs text-slate-500">{dailySiteUpdates.length} Logs</span>
            </div>

            <div className="space-y-3 max-h-105 overflow-y-auto pr-1">
              {dailySiteUpdates.map((update) => (
                <div key={update.id} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{update.siteName}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{update.timestamp}</span>
                  </div>

                  <p className="text-xs text-slate-800 leading-snug">{update.todaysWork}</p>

                  {update.voiceTranscript && (
                    <div className="bg-teal-50 border border-teal-200/90 rounded-xl p-2.5 text-[11px] text-teal-950 flex items-start gap-2 shadow-2xs">
                      <div className="w-5 h-5 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Mic className="w-3 h-3" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-teal-800 block">
                          Supervisor Voice Dictation:
                        </span>
                        <p className="italic text-teal-900 font-medium">"{update.voiceTranscript}"</p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                      Workers: {update.workersPresent}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 font-semibold">
                      Progress: {update.progressPercentage}%
                    </span>
                    {update.expenses > 0 && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                        Exp: ₹{update.expenses}
                      </span>
                    )}
                  </div>

                  {update.issues && update.issues.length > 0 && (
                    <div className="text-[11px] text-rose-800 bg-rose-50 p-2 rounded border border-rose-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                      <span>Issue: {update.issues[0]}</span>
                    </div>
                  )}

                  <div className="text-[10px] text-slate-500 text-right pt-1 border-t border-slate-200">
                    Updated by: <strong className="text-slate-800">{update.submittedBy}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modify Request Modal */}
      {modifyModalReq && (
        <ModifyRequestModal
          request={modifyModalReq}
          onClose={() => setModifyModalReq(null)}
        />
      )}
    </div>
  );
};
