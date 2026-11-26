import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, Package, HardHat, AlertCircle } from 'lucide-react';
import { MaterialCategory, MaterialUnit, MaterialRequestPriority } from '../../types';

import { sitesFor } from '../../lib/permissions';

interface MaterialRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MaterialRequestModal: React.FC<MaterialRequestModalProps> = ({ isOpen, onClose }) => {
  const { sites, projects, materials, currentUser, createMaterialRequest } = useApp();
  const assignedSites = sitesFor(currentUser, sites);

  const [selectedSiteId, setSelectedSiteId] = useState<string>(assignedSites[0]?.id || sites[0]?.id || '');
  const [materialName, setMaterialName] = useState<string>('UltraTech 53 Grade Cement');
  const [category, setCategory] = useState<MaterialCategory>('Cement');
  const [unit, setUnit] = useState<MaterialUnit>('bags');
  const [requiredQuantity, setRequiredQuantity] = useState<number>(150);
  const [requiredByDate, setRequiredByDate] = useState<string>(
    new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState<MaterialRequestPriority>('High');
  const [reason, setReason] = useState<string>('Upcoming slab casting work. Current stock sufficient for 2 days only.');

  if (!isOpen) return null;

  const currentSite = sites.find((s) => s.id === selectedSiteId) || sites[0];
  const currentProject = projects.find((p) => p.id === currentSite?.projectId);

  // Find existing site material stock if available
  const existingMat = materials.find(
    (m) => m.siteId === currentSite?.id && m.name.toLowerCase().includes(materialName.toLowerCase())
  );
  const currentStock = existingMat
    ? Math.max(0, existingMat.quantityReceived - existingMat.quantityUsed - existingMat.wastageQuantity)
    : 45;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialName.trim()) {
      alert('Please enter material name');
      return;
    }

    createMaterialRequest({
      siteId: currentSite.id,
      siteName: currentSite.name,
      projectId: currentSite.projectId,
      projectName: currentProject?.name || 'Project',
      materialName,
      category,
      unit,
      requiredQuantity,
      currentStock,
      requiredByDate,
      priority,
      reason,
      requestedBy: currentUser.name,
      requestedByRole: 'Site Supervisor',
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold leading-tight">Raise Material Request</h2>
              <p className="text-xs text-slate-900/80 font-medium">Site Supervisor → Contractor Approval Flow</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-900/70 hover:text-slate-950 hover:bg-amber-400/50 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-start gap-2 text-amber-900">
            <HardHat className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              As Site Supervisor physically present on ground, check site stock, monitor daily usage, and submit your requirement. The Contractor will review and approve.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target Construction Site *</label>
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-slate-900 font-semibold"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.phase})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Material Name *</label>
            <input
              type="text"
              value={materialName}
              onChange={(e) => setMaterialName(e.target.value)}
              placeholder="e.g. UltraTech 53 Grade Cement"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
              >
                <option value="Cement">Cement</option>
                <option value="Steel">Steel</option>
                <option value="Sand">Sand</option>
                <option value="Aggregate">Aggregate</option>
                <option value="Bricks">Bricks</option>
                <option value="Tiles">Tiles</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as MaterialUnit)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
              >
                <option value="bags">bags</option>
                <option value="tons">tons</option>
                <option value="kg">kg</option>
                <option value="pieces">pieces</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current Stock</label>
              <input
                type="number"
                disabled
                value={currentStock}
                className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-amber-800 font-bold text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Required Qty *</label>
              <input
                type="number"
                min="1"
                value={requiredQuantity}
                onChange={(e) => setRequiredQuantity(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-teal-700 font-bold text-sm"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as MaterialRequestPriority)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2 py-2 text-slate-900 font-semibold"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High Priority</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Required By Date *</label>
            <input
              type="date"
              value={requiredByDate}
              onChange={(e) => setRequiredByDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason / Upcoming Work Justification *</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Upcoming slab casting work scheduled on 12th Oct. Current stock will last only 2 days."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-md transition-colors"
            >
              Submit Request to Contractor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
