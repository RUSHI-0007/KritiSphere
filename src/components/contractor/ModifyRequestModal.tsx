import React, { useState } from 'react';
import { MaterialRequest } from '../../types';
import { useApp } from '../../context/AppContext';
import { X, AlertTriangle, Edit3, CheckCircle2 } from 'lucide-react';

interface ModifyRequestModalProps {
  request: MaterialRequest;
  onClose: () => void;
}

export const ModifyRequestModal: React.FC<ModifyRequestModalProps> = ({ request, onClose }) => {
  const { modifyMaterialRequest } = useApp();
  const [newQuantity, setNewQuantity] = useState<number>(request.approvedQuantity || request.requiredQuantity);
  const [reason, setReason] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newQuantity <= 0) return;
    modifyMaterialRequest(request.id, newQuantity, reason);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/30 rounded-xl">
              <Edit3 className="w-5 h-5 text-amber-100" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Modify Requested Quantity</h3>
              <p className="text-xs text-amber-100/90">Contractor Decision & Budget Review</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-amber-500/30 transition text-amber-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2 text-sm text-amber-900">
            <div className="flex justify-between font-medium">
              <span>Material:</span>
              <span className="font-semibold">{request.materialName}</span>
            </div>
            <div className="flex justify-between">
              <span>Site & Project:</span>
              <span>{request.siteName} ({request.projectName})</span>
            </div>
            <div className="flex justify-between">
              <span>Requested By:</span>
              <span>{request.requestedBy}</span>
            </div>
            <div className="flex justify-between">
              <span>Original Requested Quantity:</span>
              <span className="font-semibold">{request.requiredQuantity} {request.unit}</span>
            </div>
            <div className="flex justify-between text-xs text-amber-700 pt-1 border-t border-amber-200/60">
              <span>Supervisor Reason:</span>
              <span className="italic">"{request.reason}"</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Approved Quantity ({request.unit}) *
            </label>
            <input
              type="number"
              min="1"
              max={request.requiredQuantity * 2}
              value={newQuantity}
              onChange={(e) => setNewQuantity(Number(e.target.value))}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-slate-900 text-lg font-semibold"
            />
            {newQuantity < request.requiredQuantity && (
              <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Reducing quantity by {request.requiredQuantity - newQuantity} {request.unit} based on budget/stock optimization.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Reason for Modification *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Approved 100 bags for Phase 1 slab work to optimize cash flow and storage space..."
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-slate-900 text-sm"
            />
          </div>

          <div className="pt-3 flex justify-end space-x-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition shadow-md shadow-amber-600/20 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save & Approve Modified Qty
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
