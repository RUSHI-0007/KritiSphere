import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, FileText } from 'lucide-react';

interface ClientRequirementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClientRequirementModal: React.FC<ClientRequirementModalProps> = ({ isOpen, onClose }) => {
  const { projects, clients, logClientChange } = useApp();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [requestedBy, setRequestedBy] = useState<string>(clients[0]?.name || 'Ramesh Chavan (Client)');
  const [description, setDescription] = useState<string>('Requested additional false ceiling design with LED strip channels in main living area.');
  const [estimatedAdditionalCost, setEstimatedAdditionalCost] = useState<number>(35000);
  const [estimatedAdditionalDays, setEstimatedAdditionalDays] = useState<number>(3);
  const [approvalStatus, setApprovalStatus] = useState<'Pending' | 'Approved' | 'Rejected'>('Approved');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      alert('Please describe the client requirement change.');
      return;
    }

    logClientChange({
      projectId: selectedProjectId,
      requestedBy,
      date: new Date().toISOString().split('T')[0],
      description,
      estimatedAdditionalCost,
      estimatedAdditionalDays,
      approvalStatus,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 bg-teal-50 border-b border-teal-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">Log Client Requirement Change</h2>
              <p className="text-xs text-slate-600">Track client scope changes & cost/timeline impacts</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Project</label>
            <select
              value={selectedProjectId}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                const proj = projects.find((p) => p.id === e.target.value);
                if (proj) setRequestedBy(`${proj.clientName} (Client)`);
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Client: {p.clientName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Requested By</label>
            <input
              type="text"
              value={requestedBy}
              onChange={(e) => setRequestedBy(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description of Change *</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Client requested extra bathroom tiles..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-3 text-slate-900"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block font-semibold text-emerald-800 mb-1">Additional Cost (₹)</label>
              <input
                type="number"
                min="0"
                value={estimatedAdditionalCost}
                onChange={(e) => setEstimatedAdditionalCost(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-bold text-emerald-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-teal-800 mb-1">Additional Time (Days)</label>
              <input
                type="number"
                min="0"
                value={estimatedAdditionalDays}
                onChange={(e) => setEstimatedAdditionalDays(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-bold text-teal-700"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Approval Status</label>
            <div className="flex gap-2">
              {(['Pending', 'Approved', 'Rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setApprovalStatus(st)}
                  className={`flex-1 py-2 rounded-lg font-bold transition-colors ${
                    approvalStatus === st
                      ? st === 'Approved'
                        ? 'bg-emerald-600 text-white'
                        : st === 'Rejected'
                        ? 'bg-rose-600 text-white'
                        : 'bg-amber-500 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
            >
              Log Change Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
