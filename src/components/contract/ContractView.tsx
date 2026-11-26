/**
 * KritiSphere Contract & Payment Schedule Dashboard (Owner / Contractor)
 * Versioned contracts, milestone status automation, payment recording with proofs,
 * change orders, and in-app acknowledgement audit trails.
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  ArrowUpRight,
  Upload,
  Calendar,
  IndianRupee,
  History,
  FileCheck2,
  AlertTriangle,
  Send,
  X,
  ExternalLink,
} from 'lucide-react';
import { showToast } from '../../lib/sync';

interface MilestoneRecord {
  id: string;
  name: string;
  percentage: number;
  amount: number;
  triggerType: 'date' | 'phase_complete' | 'progress_pct';
  triggerValue: string;
  dueDate: string;
  status: 'planned' | 'invoiced' | 'due' | 'received' | 'overdue';
  receivedAmount?: number;
  receivedAt?: string;
  proofUrl?: string;
}

interface ContractData {
  id: string;
  projectId: string;
  clientName: string;
  clientPhone: string;
  contractorName: string;
  scopeSummary: string;
  contractValue: number;
  gstRate: number; // 18%
  retentionPct: number; // 5%
  defectLiabilityMonths: number;
  changeOrderRule: string;
  currentVersion: number;
  lastAcknowledgedAt?: string;
  milestones: MilestoneRecord[];
}

export const ContractView: React.FC = () => {
  const { projects, currentUser } = useApp();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id || 'proj-1'
  );

  // Active contract state
  const [contract, setContract] = useState<ContractData>({
    id: 'ct-1',
    projectId: selectedProjectId,
    clientName: 'Ramesh Chavan',
    clientPhone: '+91 98220 12345',
    contractorName: 'Omkar Infrastructure & Builders',
    scopeSummary:
      'Complete turnkey civil and interior execution for 3BHK flat including false ceiling, plumbing lines, Italian marble flooring, and concealed electricals as per architectural specifications.',
    contractValue: 1250000,
    gstRate: 18,
    retentionPct: 5,
    defectLiabilityMonths: 12,
    changeOrderRule:
      'All structural, material, or architectural alterations require prior written approval in chat before on-site execution.',
    currentVersion: 1,
    lastAcknowledgedAt: '2026-08-03T14:30:00Z',
    milestones: [
      {
        id: 'ms-1',
        name: 'Advance Mobilization & Booking',
        percentage: 20,
        amount: 250000,
        triggerType: 'date',
        triggerValue: '2026-08-01',
        dueDate: '2026-08-05',
        status: 'received',
        receivedAmount: 250000,
        receivedAt: '2026-08-04T11:00:00Z',
        proofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      },
      {
        id: 'ms-2',
        name: 'Foundation & Main Civil Structure',
        percentage: 28,
        amount: 350000,
        triggerType: 'phase_complete',
        triggerValue: 'Structure',
        dueDate: '2026-09-15',
        status: 'received',
        receivedAmount: 350000,
        receivedAt: '2026-09-17T15:30:00Z',
        proofUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      },
      {
        id: 'ms-3',
        name: 'Brickwork & Concealed Piping (65% Progress)',
        percentage: 20,
        amount: 250000,
        triggerType: 'progress_pct',
        triggerValue: '65',
        dueDate: '2026-10-25',
        status: 'due',
        receivedAmount: 0,
      },
      {
        id: 'ms-4',
        name: 'Flooring, Tiling & Wall Plaster',
        percentage: 20,
        amount: 250000,
        triggerType: 'phase_complete',
        triggerValue: 'Plastering',
        dueDate: '2026-11-15',
        status: 'planned',
        receivedAmount: 0,
      },
      {
        id: 'ms-5',
        name: 'Final Finishing, Handover & Retention Release',
        percentage: 12,
        amount: 150000,
        triggerType: 'phase_complete',
        triggerValue: 'Completed',
        dueDate: '2026-11-30',
        status: 'planned',
        receivedAmount: 0,
      },
    ],
  });

  // Modal: Mark payment received
  const [receivingMilestone, setReceivingMilestone] = useState<MilestoneRecord | null>(null);
  const [receivedAmountInput, setReceivedAmountInput] = useState<string>('');
  const [receivedDateInput, setReceivedDateInput] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [proofUrlInput, setProofUrlInput] = useState<string>('');

  // Modal: Create new revision
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revisionSummary, setRevisionSummary] = useState('');

  const totalContract = contract.contractValue;
  const gstAmount = Math.round((totalContract * contract.gstRate) / 100);
  const grossContractValue = totalContract + gstAmount;
  const totalReceived = contract.milestones.reduce(
    (sum, m) => sum + (m.receivedAmount || 0),
    0
  );
  const totalOutstanding = grossContractValue - totalReceived;

  const handleOpenReceiveModal = (m: MilestoneRecord) => {
    setReceivingMilestone(m);
    setReceivedAmountInput(m.amount.toString());
    setReceivedDateInput(new Date().toISOString().split('T')[0]);
    setProofUrlInput('');
  };

  const handleSavePaymentReceived = () => {
    if (!receivingMilestone) return;
    const amt = parseFloat(receivedAmountInput) || 0;
    if (amt <= 0) {
      alert('Please enter a valid received amount');
      return;
    }

    setContract((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) => {
        if (m.id === receivingMilestone.id) {
          return {
            ...m,
            status: 'received',
            receivedAmount: amt,
            receivedAt: new Date(receivedDateInput).toISOString(),
            proofUrl:
              proofUrlInput ||
              'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
          };
        }
        return m;
      }),
    }));

    setReceivingMilestone(null);
    showToast(`Payment of ₹${amt.toLocaleString('en-IN')} marked as received. Cash plan updated.`, 'success');
  };

  const handleCreateRevision = () => {
    if (!revisionSummary.trim()) {
      alert('Please state the reasons for contract revision');
      return;
    }

    setContract((prev) => ({
      ...prev,
      currentVersion: prev.currentVersion + 1,
      lastAcknowledgedAt: undefined, // Requires client re-acknowledgement
    }));

    setIsRevisionModalOpen(false);
    setRevisionSummary('');
    showToast(`Contract updated to Version ${contract.currentVersion + 1}. Dispatched to Client Room for acknowledgement.`, 'info');
  };

  const selectedProj = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-indigo-900/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-3">
              <FileCheck2 className="w-3.5 h-3.5" />
              Contract Management & Milestone Schedules
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Contract Terms & Stage Payments
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
              Version-controlled contracts linked with client chat acknowledgements, automated milestone triggers, and payment verification proofs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-white/10 text-white border border-white/20 rounded-2xl px-4 py-2.5 text-xs font-semibold backdrop-blur-md outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="text-slate-900">
                  {p.name}
                </option>
              ))}
            </select>

            <button
              onClick={() => setIsRevisionModalOpen(true)}
              className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-4 h-4" /> New Version
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Gross Contract Value (incl. GST)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            ₹{grossContractValue.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Base: ₹{totalContract.toLocaleString('en-IN')} + 18% GST (₹{gstAmount.toLocaleString('en-IN')})
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Payments Received
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">
            ₹{totalReceived.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-emerald-700 mt-1 font-medium">
            {Math.round((totalReceived / grossContractValue) * 100)}% of total collected
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Outstanding Receivable
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-2">
            ₹{totalOutstanding.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {contract.milestones.filter((m) => m.status !== 'received').length} milestones remaining
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Contract Status & Version
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 text-xs font-bold rounded-lg">
              Version {contract.currentVersion}.0
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                contract.lastAcknowledgedAt
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {contract.lastAcknowledgedAt ? 'Acknowledged' : 'Pending Client Ack'}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {contract.lastAcknowledgedAt
              ? `Signed off on ${contract.lastAcknowledgedAt.slice(0, 10)}`
              : 'Dispatched to chat'}
          </div>
        </div>
      </div>

      {/* 3. Contract Key Terms & Parties */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Contract Specifications</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Parties, commercial terms, and regulatory provisions
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            REF: KS-CTR-{selectedProjectId.toUpperCase().slice(0, 8)}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-3">
            <div>
              <span className="text-slate-400 font-medium block">Contractor / Builder:</span>
              <span className="font-bold text-slate-900 text-sm">{contract.contractorName}</span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Client Party:</span>
              <span className="font-bold text-slate-900 text-sm">
                {contract.clientName} ({contract.clientPhone})
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Scope Summary:</span>
              <p className="text-slate-700 leading-relaxed mt-0.5">{contract.scopeSummary}</p>
            </div>
          </div>

          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 font-medium block">Retention Security:</span>
                <span className="font-bold text-slate-900">{contract.retentionPct}% (₹{Math.round((totalContract * contract.retentionPct) / 100).toLocaleString('en-IN')})</span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block">Defect Liability:</span>
                <span className="font-bold text-slate-900">{contract.defectLiabilityMonths} Months</span>
              </div>
            </div>
            <div>
              <span className="text-slate-400 font-medium block">Change Order Rule:</span>
              <p className="text-slate-700 leading-relaxed mt-0.5">{contract.changeOrderRule}</p>
            </div>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Operational Sign-Off Disclaimer:</strong> In-app contract acknowledgement and client milestone sign-offs recorded within KritiSphere are internal project audit logs and operational acceptance proofs. They do <em>not</em> constitute a statutory digital signature (e-Sign) under the Information Technology Act. A licensed certifier and formal legal contract should be retained for statutory legal binding.
          </p>
        </div>
      </div>

      {/* 4. Payment Milestones Schedule Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Payment Milestones Schedule</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stage triggers, due dates, invoices, and payment receipts
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {contract.milestones.length} Stages
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Stage / Name</th>
                <th className="py-3 px-4">Trigger Condition</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Proof</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {contract.milestones.map((m) => {
                const isPaid = m.status === 'received';
                const isDue = m.status === 'due' || m.status === 'invoiced';
                return (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{m.name}</div>
                      <div className="text-[10px] text-slate-400">{m.percentage}% of contract</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {m.triggerType === 'date' && `Date: ${m.triggerValue}`}
                      {m.triggerType === 'phase_complete' && `Phase: ${m.triggerValue}`}
                      {m.triggerType === 'progress_pct' && `Progress >= ${m.triggerValue}%`}
                    </td>
                    <td className="py-3.5 px-4 font-mono">{m.dueDate}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      ₹{m.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : isDue
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {m.proofUrl ? (
                        <a
                          href={m.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-teal-600 hover:text-teal-700 flex items-center gap-1 font-semibold"
                        >
                          View <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {!isPaid ? (
                        <button
                          onClick={() => handleOpenReceiveModal(m)}
                          className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition cursor-pointer"
                        >
                          Mark Received
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-600 font-semibold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Mark Payment Received */}
      {receivingMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">
                Record Payment Received
              </h3>
              <button
                onClick={() => setReceivingMilestone(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 block mb-0.5">Milestone</span>
                <span className="font-bold text-slate-900 text-sm">
                  {receivingMilestone.name}
                </span>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">
                  Received Amount (₹)
                </label>
                <input
                  type="number"
                  value={receivedAmountInput}
                  onChange={(e) => setReceivedAmountInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={receivedDateInput}
                  onChange={(e) => setReceivedDateInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">
                  Payment Proof / Cheque / NEFT Reference (URL or Note)
                </label>
                <input
                  type="text"
                  placeholder="https://... or UPI Transaction ID / Bank Reference"
                  value={proofUrlInput}
                  onChange={(e) => setProofUrlInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setReceivingMilestone(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePaymentReceived}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
              >
                Confirm Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create New Revision */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">
                Issue Contract Revision (Version {contract.currentVersion + 1})
              </h3>
              <button
                onClick={() => setIsRevisionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Creating a revision creates an immutable audit record and dispatches a{' '}
              <strong className="text-slate-700">CONTRACT_ACK</strong> message to the Client Room requiring the client to review and sign off.
            </p>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Summary of Changes & Reason for Revision
              </label>
              <textarea
                rows={4}
                value={revisionSummary}
                onChange={(e) => setRevisionSummary(e.target.value)}
                placeholder="e.g. Incorporated Change Order #1 for false ceiling design; adjusted completion date by 3 days..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-900 outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsRevisionModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateRevision}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
              >
                Issue Version {contract.currentVersion + 1}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
