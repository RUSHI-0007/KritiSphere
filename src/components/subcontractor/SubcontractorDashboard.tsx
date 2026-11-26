import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MaterialRequest } from '../../types';
import { sitesFor } from '../../lib/permissions';
import { ConfirmDeliveryModal } from './ConfirmDeliveryModal';
import {
  HardHat,
  CheckCircle2,
  Package,
  Users,
  Clock,
  Plus,
  ArrowRight,
  Truck,
  PackageCheck,
  AlertCircle,
  FileText,
  Mic,
} from 'lucide-react';

interface SubcontractorDashboardProps {
  onOpenDailyUpdate: () => void;
  onOpenMaterialRequest: () => void;
  onOpenAttendanceModal: () => void;
}

export const SubcontractorDashboard: React.FC<SubcontractorDashboardProps> = ({
  onOpenDailyUpdate,
  onOpenMaterialRequest,
  onOpenAttendanceModal,
}) => {
  const {
    sites,
    projects,
    materials,
    materialRequests,
    currentUser,
    dailySiteUpdates,
    updateMaterialUsage,
  } = useApp();

  const [isCheckedIn, setIsCheckedIn] = useState<boolean>(true);
  const [quickMaterialModalOpen, setQuickMaterialModalOpen] = useState<string | null>(null);
  const [confirmDeliveryReq, setConfirmDeliveryReq] = useState<MaterialRequest | null>(null);
  const [additionalUsedQty, setAdditionalUsedQty] = useState<number>(10);
  const [additionalWastageQty, setAdditionalWastageQty] = useState<number>(1);

  // Assigned sites for current subcontractor via permissions helper
  const mySites = sitesFor(currentUser, sites);
  const [selectedSiteId, setSelectedSiteId] = useState<string>(mySites[0]?.id || sites[0]?.id || '');
  const activeSite = mySites.find((s) => s.id === selectedSiteId) || mySites[0] || sites[0];
  const activeProject = projects.find((p) => p.id === activeSite?.projectId);
  const siteMaterials = materials.filter((m) => m.siteId === activeSite?.id);
  const siteUpdates = dailySiteUpdates.filter((u) => u.siteId === activeSite?.id);

  // Material requests for supervisor's site
  const myRequests = materialRequests.filter((r) => r.siteId === activeSite?.id || !r.siteId);
  const awaitingDeliveryConfirm = myRequests.filter(
    (r) => r.status === 'Awaiting Delivery Confirmation' || r.status === 'Delivered'
  );

  const handleQuickStockUpdate = (matId: string) => {
    updateMaterialUsage(matId, additionalUsedQty, additionalWastageQty);
    setQuickMaterialModalOpen(null);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Mobile-Friendly Hero Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200 flex items-center gap-1">
              <HardHat className="w-3.5 h-3.5" />
              <span>Site Supervisor Operations Console</span>
            </span>
            <span className="text-xs text-slate-500">• Supervisor: {currentUser.name}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {activeSite?.name || 'Kothrud Site A1'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Project: <strong className="text-teal-700">{activeProject?.name}</strong> • Phase: <strong className="text-emerald-700">{activeSite?.phase}</strong>
          </p>
        </div>

        {/* 1-Tap Check-In / Check-Out Widget */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[10px] text-slate-500 font-medium">Shift Status</div>
            <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{isCheckedIn ? 'Checked-In • On Site' : 'Checked-Out'}</span>
            </div>
          </div>
          <button
            onClick={() => setIsCheckedIn(!isCheckedIn)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              isCheckedIn
                ? 'bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {isCheckedIn ? 'Check-Out' : 'Check-In'}
          </button>
        </div>
      </div>

      {/* Action Bar: Prominent Raise Material Request & Touch Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={onOpenMaterialRequest}
          className="p-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-sm shadow-md flex items-center justify-between group transition-all"
        >
          <div className="flex items-center gap-3">
            <Package className="w-6 h-6 stroke-[2.2]" />
            <div className="text-left">
              <div className="text-base font-extrabold">+ Raise Material Request</div>
              <div className="text-[10px] text-slate-900/80 font-medium">Identify shortage & send to Contractor</div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={onOpenDailyUpdate}
          className="p-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-xs flex items-center justify-between group transition-all"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
            <div className="text-left">
              <div>Submit Daily Site Log</div>
              <div className="text-[10px] text-teal-100 font-normal">Progress, usage, & expenses</div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={onOpenAttendanceModal}
          className="p-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-sm flex items-center justify-between group transition-all shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-teal-700" />
            <div className="text-left">
              <div>Labour Attendance</div>
              <div className="text-[10px] text-slate-500 font-normal">Overtime & worker wages</div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Materials Awaiting Delivery Confirmation */}
      {awaitingDeliveryConfirm.length > 0 && (
        <div className="bg-emerald-50 border-2 border-emerald-500/80 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-200 pb-3">
            <div className="flex items-center gap-2">
              <Truck className="w-6 h-6 text-emerald-700 animate-bounce" />
              <div>
                <h2 className="text-base font-bold text-emerald-950">Materials Delivered — Verification Required</h2>
                <p className="text-xs text-emerald-800">Contractor has dispatched procurement. Confirm physical delivery to add stock.</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white">
              {awaitingDeliveryConfirm.length} Pending Delivery
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {awaitingDeliveryConfirm.map((req) => (
              <div key={req.id} className="bg-white p-4 rounded-xl border border-emerald-300 shadow-2xs space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{req.materialName}</h3>
                    <p className="text-xs text-slate-600">
                      Approved Quantity: <strong className="text-emerald-700">{req.approvedQuantity || req.requiredQuantity} {req.unit}</strong>
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Awaiting Verification
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  Dealer: {req.dealerName || 'Supplier Dealer'} • Req By: {req.requiredByDate}
                </div>
                <button
                  onClick={() => setConfirmDeliveryReq(req)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition shadow-2xs"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>Verify Received Quantity & Update Stock</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Site Stock Inventory Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">Current Site Stock & Usage Tracking</h2>
          </div>
          <span className="text-xs text-slate-500 font-mono">Stock = Received - Used - Wastage</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {siteMaterials.map((mat) => {
            const remaining = mat.quantityReceived - mat.quantityUsed - mat.wastageQuantity;
            const isLow = mat.status === 'Low Stock' || mat.status === 'Critical';

            return (
              <div
                key={mat.id}
                className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">{mat.name}</h3>
                      <span className="text-[10px] text-slate-500 font-mono">{mat.category}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        mat.status === 'Sufficient'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : mat.status === 'Low Stock'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {mat.status}
                    </span>
                  </div>

                  {/* Quantities Table Box */}
                  <div className="grid grid-cols-4 gap-1 text-center my-3 bg-white p-2 rounded-lg border border-slate-200 text-[11px]">
                    <div>
                      <div className="text-[9px] text-slate-400">Received</div>
                      <div className="font-bold text-slate-800">{mat.quantityReceived}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400">Used</div>
                      <div className="font-bold text-teal-700">{mat.quantityUsed}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400">Wastage</div>
                      <div className="font-bold text-rose-600">{mat.wastageQuantity}</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400">Remaining</div>
                      <div className={`font-bold ${isLow ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {remaining}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Log Usage Button */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-[10px] text-slate-500">Rate: ₹{mat.currentRate}/{mat.unit}</span>
                  <button
                    onClick={() => setQuickMaterialModalOpen(mat.id)}
                    className="px-2.5 py-1 bg-white hover:bg-teal-50 text-teal-700 border border-teal-300 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5 text-teal-600" />
                    <span>Log Daily Usage</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Supervisor Submitted Material Requests Tracker */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-600" />
            <span>My Submitted Material Requests Status</span>
          </h2>
          <span className="text-xs text-slate-500">{myRequests.length} Total Requests</span>
        </div>

        {myRequests.length === 0 ? (
          <div className="p-4 text-center text-slate-500 bg-slate-50 rounded-xl text-xs">
            No material requests raised yet. Click "Raise Material Request" above when stock is running low.
          </div>
        ) : (
          <div className="space-y-2">
            {myRequests.map((req) => (
              <div key={req.id} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-slate-900 font-bold">{req.materialName} ({req.requiredQuantity} {req.unit})</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      req.status === 'Pending Review'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : req.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : req.status === 'Modified & Approved'
                        ? 'bg-teal-100 text-teal-800 border border-teal-200'
                        : req.status === 'Awaiting Delivery Confirmation'
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : req.status === 'Received & Verified'
                        ? 'bg-purple-100 text-purple-800 border border-purple-200'
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 flex justify-between">
                  <span>Priority: <strong>{req.priority}</strong> • Required By: {req.requiredByDate}</span>
                  <span>Reason: {req.reason}</span>
                </div>
                {req.modifiedReason && (
                  <div className="text-[10px] text-teal-800 bg-teal-50 p-1.5 rounded border border-teal-200">
                    Contractor Modified Qty to {req.approvedQuantity} {req.unit}: "{req.modifiedReason}"
                  </div>
                )}
                {req.deliveryConfirmation && (
                  <div className="text-[10px] text-purple-950 bg-purple-50 p-1.5 rounded border border-purple-200">
                    Confirmed Received: {req.deliveryConfirmation.receivedQuantity} {req.unit} on {req.deliveryConfirmation.receivedDate} ({req.deliveryConfirmation.shortQuantity} short). Stock updated.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inline Modal: Quick Stock Update */}
      {quickMaterialModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Log Usage: {materials.find((m) => m.id === quickMaterialModalOpen)?.name}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity Used Today</label>
                <input
                  type="number"
                  min="1"
                  value={additionalUsedQty}
                  onChange={(e) => setAdditionalUsedQty(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-rose-700 mb-1">Wastage Quantity</label>
                <input
                  type="number"
                  min="0"
                  value={additionalWastageQty}
                  onChange={(e) => setAdditionalWastageQty(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-rose-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setQuickMaterialModalOpen(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleQuickStockUpdate(quickMaterialModalOpen)}
                  className="btn-primary"
                >
                  Confirm Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delivery Modal */}
      {confirmDeliveryReq && (
        <ConfirmDeliveryModal
          request={confirmDeliveryReq}
          onClose={() => setConfirmDeliveryReq(null)}
        />
      )}

      {/* Recent Submissions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-600" />
          <span>My Recent Site Log Submissions</span>
        </h2>
        <div className="space-y-2">
          {siteUpdates.map((u) => (
            <div key={u.id} className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="font-bold text-slate-900">{u.todaysWork}</div>
                {u.voiceTranscript && (
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-teal-100/80 text-teal-900 text-[10px] font-medium border border-teal-200">
                    <Mic className="w-2.5 h-2.5 text-teal-700 shrink-0" />
                    <span className="italic truncate max-w-xs">"{u.voiceTranscript}"</span>
                  </div>
                )}
                <div className="text-[11px] text-slate-500">
                  Workers: {u.workersPresent} • Progress: {u.progressPercentage}% • Expenses: ₹{u.expenses}
                </div>
              </div>
              <span className="text-[10px] text-slate-500 font-mono shrink-0">{u.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
