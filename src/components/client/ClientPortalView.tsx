import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  Shield,
  FileText,
  FileCheck2,
  Download,
  Send,
  MessageSquare,
  Bot,
  Sparkles,
  ArrowUpRight,
  Upload,
  Check,
  CheckCheck,
  AlertCircle,
  X,
  ExternalLink,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { ClientDecision, ClientSafeReport } from '../../types';

export const ClientPortalView: React.FC = () => {
  const {
    currentUser,
    projects,
    clients,
    clientChanges,
    dailySiteUpdates,
    chatMessages,
    sendChatMessage,
    clientDecisions,
    recordClientDecision,
    weeklyReports,
    generateWeeklyReport,
    recordClientPayment,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'progress' | 'payments' | 'decisions' | 'chat' | 'reports'>('progress');

  // Active project for this client (Ramesh Chavan -> Flat 402, Shanti Heights)
  const clientProject = projects.find((p) => p.id === 'proj-1') || projects[0];
  const clientInfo = clients.find((c) => c.projectId === clientProject.id) || clients[0];

  // Chat message input
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // AI Assistant drawer/state
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiConversation, setAiConversation] = useState<
    { role: 'user' | 'assistant'; text: string; isEscalated?: boolean }[]
  >([
    {
      role: 'assistant',
      text: `Hello ${currentUser.name}! I am your site progress assistant for ${clientProject.name}. You can ask me about construction progress, approved materials, tile layouts, or completion schedules!`,
    },
  ]);

  // Payment Receipt Upload Modal State
  const [showUploadReceiptModal, setShowUploadReceiptModal] = useState(false);
  const [receiptAmount, setReceiptAmount] = useState<number>(250000);
  const [receiptUtr, setReceiptUtr] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().split('T')[0]);

  // Printable Report Modal State
  const [selectedReport, setSelectedReport] = useState<ClientSafeReport | null>(null);

  // Milestone list for project
  const milestones = [
    { id: 'm-1', name: 'Initial Advance & Mobilization', percent: 10, amount: 125000, status: 'Paid', utr: 'HDFC0001827491', date: '2026-09-28' },
    { id: 'm-2', name: 'Demolition & Electrical Conduits', percent: 20, amount: 250000, status: 'Paid', utr: 'AXIS0009182312', date: '2026-10-04' },
    { id: 'm-3', name: 'Brickwork & Internal Plastering', percent: 20, amount: 250000, status: 'Paid', utr: 'HDFC000291048201', date: '2026-10-07' },
    { id: 'm-4', name: 'Flooring, Tiling & Bathroom Screed', percent: 25, amount: 312500, status: 'Due', date: '2026-10-24' },
    { id: 'm-5', name: 'Finishing, Paint & Sanitaryware', percent: 20, amount: 250000, status: 'Upcoming', date: '2026-11-05' },
    { id: 'm-6', name: '5% Defect Liability Retention Release', percent: 5, amount: 62500, status: 'Retention', date: '2026-11-20' },
  ];

  const projectMessages = chatMessages.filter((m) => m.projectId === clientProject.id);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [projectMessages.length]);

  // Handle Client Sending Chat
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    sendChatMessage({
      threadId: `thread-${clientProject.id}`,
      projectId: clientProject.id,
      senderId: currentUser.id,
      senderRole: 'CLIENT',
      senderName: currentUser.name,
      messageType: 'TEXT',
      content: chatInput.trim(),
    });

    setChatInput('');
  };

  // Handle AI Assistant Ask
  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = aiQuestion.trim();
    if (!query) return;

    setAiConversation((prev) => [...prev, { role: 'user', text: query }]);
    setAiQuestion('');

    // Guardrail pattern matching
    const FORBIDDEN_COST_OR_DISPUTE_PATTERNS = [
      /\b(cost|price|rate|margin|profit|markup|wage|salary|bill|overcharge|expensive|refund|discount|cheaper)\b/i,
      /\b(dispute|fight|delay penalty|court|lawyer|police|cheat|fraud|breach|legal)\b/i,
      /\b(how much (did|do) you pay|what is your cost|internal rate)\b/i,
      /\b(दाम|किंमत|नफा|मजुरी|वाद|तक्रार|खर्च)\b/i,
    ];

    const isSensitive = FORBIDDEN_COST_OR_DISPUTE_PATTERNS.some((p) => p.test(query));

    if (isSensitive) {
      setTimeout(() => {
        setAiConversation((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: 'I have forwarded this question to your contractor Omkar, who will reply shortly.',
            isEscalated: true,
          },
        ]);
      }, 400);
      return;
    }

    // Factual Progress Answer
    setTimeout(() => {
      const qLower = query.toLowerCase();
      let answer = '';
      if (qLower.includes('tile') || qLower.includes('flooring')) {
        answer = 'Flooring status: Kajaria 600x1200 Glazed Vitrified Tiles have been delivered on site and living room floor screeding is verified. Tiling commences this Thursday!';
      } else if (qLower.includes('paint') || qLower.includes('color')) {
        answer = 'Painting status: Primer coat is completed. Asian Paints Royale Aspire (Morning Dew shade) has been approved for the master bedroom and living room.';
      } else if (qLower.includes('when') || qLower.includes('completion') || qLower.includes('finish') || qLower.includes('handover')) {
        answer = `Your site is on track for handover by ${clientProject.expectedCompletion}. Current milestone completion is at ${clientProject.overallProgress}%.`;
      } else {
        answer = `Site status for ${clientProject.name}: Work is progressing on schedule in the Finishing & Flooring phase with full quality inspections logged.`;
      }

      setAiConversation((prev) => [...prev, { role: 'assistant', text: answer }]);
    }, 450);
  };

  // Handle Payment Receipt Upload
  const handleUploadReceiptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptUtr.trim()) {
      alert('Please enter bank reference / UTR number.');
      return;
    }

    recordClientPayment(clientProject.id, {
      amount: receiptAmount,
      paymentMode,
      referenceNumber: receiptUtr.trim(),
    });

    sendChatMessage({
      threadId: `thread-${clientProject.id}`,
      projectId: clientProject.id,
      senderId: currentUser.id,
      senderRole: 'CLIENT',
      senderName: currentUser.name,
      messageType: 'TEXT',
      content: `Uploaded payment confirmation: ₹${receiptAmount.toLocaleString('en-IN')} via ${paymentMode} (UTR: ${receiptUtr.trim()}) on ${receiptDate}.`,
    });

    setShowUploadReceiptModal(false);
    setReceiptUtr('');
  };

  const handleApproveDecision = (category: string, title: string, option: string) => {
    recordClientDecision({
      projectId: clientProject.id,
      category: category as any,
      title,
      selectedOption: option,
      status: 'Approved',
      decidedBy: currentUser.name,
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Banner: Verified Property Owner Portal */}
      <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-teal-500/10 pointer-events-none rounded-r-3xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30 mb-2">
              <Shield className="w-3.5 h-3.5 text-teal-300" /> Verified Property Owner Room
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Namaskar, {currentUser.name}
            </h1>
            <p className="text-teal-200 text-sm mt-1">
              Project: <span className="font-semibold text-white">{clientProject.name}</span> • Contractor:{' '}
              <span className="font-semibold text-white">Omkar Builders & Infra</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAiOpen(true)}
              className="px-4 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-2xl text-xs flex items-center gap-2 shadow-lg transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> Ask AI Assistant
            </button>
            <button
              onClick={() => setShowUploadReceiptModal(true)}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-2xl text-xs flex items-center gap-2 border border-white/20 transition cursor-pointer"
            >
              <Upload className="w-4 h-4 text-teal-300" /> Upload Payment Receipt
            </button>
          </div>
        </div>

        {/* Quick Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-teal-700/50">
          <div>
            <div className="text-xs text-teal-300 uppercase tracking-wider font-semibold">Overall Progress</div>
            <div className="text-2xl font-bold mt-0.5">{clientProject.overallProgress}%</div>
            <div className="w-full bg-teal-950/60 rounded-full h-1.5 mt-2 overflow-hidden">
              <div className="bg-teal-400 h-full rounded-full" style={{ width: `${clientProject.overallProgress}%` }}></div>
            </div>
          </div>
          <div>
            <div className="text-xs text-teal-300 uppercase tracking-wider font-semibold">Total Verified Paid</div>
            <div className="text-2xl font-bold mt-0.5 text-emerald-300">
              ₹{(clientInfo?.paidAmount || 850000).toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-teal-300 mt-1">Contract: ₹{clientProject.contractValue.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-xs text-teal-300 uppercase tracking-wider font-semibold">Current Phase</div>
            <div className="text-2xl font-bold mt-0.5">Finishing</div>
            <div className="text-[11px] text-teal-300 mt-1">Flooring & Tiling active</div>
          </div>
          <div>
            <div className="text-xs text-teal-300 uppercase tracking-wider font-semibold">Expected Handover</div>
            <div className="text-2xl font-bold mt-0.5">15 Nov 2026</div>
            <div className="text-[11px] text-teal-300 mt-1">On Track (0 days delay)</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-2">
        {[
          { id: 'progress', label: 'Site Progress & Photos', icon: CheckCircle2 },
          { id: 'payments', label: 'Payment Schedule & Receipts', icon: IndianRupee },
          { id: 'decisions', label: 'Decisions & Scope Changes', icon: FileCheck2 },
          { id: 'chat', label: 'Contractor Chat Room', icon: MessageSquare },
          { id: 'reports', label: 'Weekly PDF Reports', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SITE PROGRESS & PHOTOS */}
      {activeTab === 'progress' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Approved Site Execution Photos</h2>
            <p className="text-xs text-slate-600 mb-6">
              Verified daily logs submitted by Site Supervisor and approved by Contractor Omkar.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <img
                  src="https://images.unsplash.com/photo-1541888946425-d0fbb186f5f8?auto=format&fit=crop&q=80&w=600"
                  alt="Living room screeding"
                  className="w-full h-56 object-cover"
                />
                <div className="p-4 bg-white">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-teal-800">Living Room Screeding & Conduits</span>
                    <span>06 Oct 2026</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Leveling screed poured and cured. Waterproofing inspection certified by supervisor Rushi Khalate.
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <img
                  src="https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&q=80&w=600"
                  alt="Brickwork and plastering"
                  className="w-full h-56 object-cover"
                />
                <div className="p-4 bg-white">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-teal-800">Internal Brickwork & Plastering</span>
                    <span>03 Oct 2026</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Internal 6-inch AAC blocks masonry completed with smooth gypsum plaster finish in master bedroom.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAYMENT SCHEDULE & RECEIPTS */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* Financial Breakdown Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Contract Stage-Wise Payment Schedule</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500 font-semibold uppercase">Contract Value</div>
                <div className="text-xl font-bold text-slate-900 mt-1">₹{clientProject.contractValue.toLocaleString('en-IN')}</div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-xs text-emerald-700 font-semibold uppercase">Verified Paid</div>
                <div className="text-xl font-bold text-emerald-800 mt-1">₹{(clientInfo?.paidAmount || 850000).toLocaleString('en-IN')}</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-xs text-amber-700 font-semibold uppercase">Pending Due</div>
                <div className="text-xl font-bold text-amber-900 mt-1">₹{(clientProject.contractValue - (clientInfo?.paidAmount || 850000)).toLocaleString('en-IN')}</div>
              </div>
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
                <div className="text-xs text-teal-700 font-semibold uppercase">5% Defect Retention</div>
                <div className="text-xl font-bold text-teal-900 mt-1">₹{Math.round(clientProject.contractValue * 0.05).toLocaleString('en-IN')}</div>
              </div>
            </div>

            {/* Milestones List */}
            <div className="space-y-3">
              {milestones.map((ms) => (
                <div
                  key={ms.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    ms.status === 'Paid'
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : ms.status === 'Due'
                      ? 'bg-white border-teal-400 shadow-xs ring-1 ring-teal-400/30'
                      : 'bg-slate-50/70 border-slate-200 text-slate-500'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{ms.name}</span>
                      <span className="text-xs text-slate-500 font-semibold">({ms.percent}%)</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ms.status === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ms.status === 'Due'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {ms.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                      <span>Target: {ms.date}</span>
                      {ms.utr && <span className="font-mono text-emerald-800">UTR: {ms.utr}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-base font-extrabold text-slate-900">
                      ₹{ms.amount.toLocaleString('en-IN')}
                    </span>
                    {ms.status === 'Due' && (
                      <div className="flex items-center gap-2">
                        <a
                          href={`upi://pay?pa=omkar@okaxis&pn=Omkar%20Builders&am=${ms.amount}&cu=INR`}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-xs flex items-center gap-1"
                        >
                          <IndianRupee className="w-3.5 h-3.5" /> Pay via UPI
                        </a>
                        <button
                          onClick={() => {
                            setReceiptAmount(ms.amount);
                            setShowUploadReceiptModal(true);
                          }}
                          className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50"
                        >
                          Upload Receipt
                        </button>
                      </div>
                    )}
                    {ms.status === 'Paid' && (
                      <span className="text-emerald-700 text-xs font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DECISIONS & SCOPE CHANGES */}
      {activeTab === 'decisions' && (
        <div className="space-y-6">
          {/* Pending Change Orders */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Scope Change Orders & Approvals</h2>
            <p className="text-xs text-slate-600 mb-4">
              All contract scope changes are recorded here. Work begins only after written client confirmation.
            </p>

            <div className="space-y-3">
              {clientChanges.map((change) => (
                <div
                  key={change.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">{change.description}</div>
                    <div className="text-xs text-slate-500 mt-1 flex items-center gap-4">
                      <span>Date: {change.date}</span>
                      <span className="font-semibold text-slate-700">Cost Impact: +₹{change.estimatedAdditionalCost.toLocaleString('en-IN')}</span>
                      <span className="font-semibold text-slate-700">Time Impact: +{change.estimatedAdditionalDays} Days</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        change.approvalStatus === 'Approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {change.approvalStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Selections & Decisions Log */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Site Finishes & Selections Log</h2>
            <p className="text-xs text-slate-600 mb-4">
              Permanent record of tiles, wall paints, electrical, and bathroom fittings agreed with Contractor Omkar.
            </p>

            <div className="space-y-3">
              {clientDecisions.map((dec) => (
                <div
                  key={dec.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-100 text-teal-800">
                        {dec.category}
                      </span>
                      <span className="font-bold text-sm text-slate-900">{dec.title}</span>
                    </div>
                    <div className="text-xs text-slate-700 mt-1 font-medium">{dec.selectedOption}</div>
                    {dec.notes && <div className="text-[11px] text-slate-500 mt-0.5">Note: {dec.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    {dec.status === 'Approved' ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Approved
                      </span>
                    ) : (
                      <button
                        onClick={() => handleApproveDecision(dec.category, dec.title, dec.selectedOption)}
                        className="px-3 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                      >
                        Confirm Selection
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONTRACTOR CHAT ROOM */}
      {activeTab === 'chat' && (
        <div className="bg-slate-100 rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
          {/* Header */}
          <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-teal-800 text-white font-bold flex items-center justify-center">
                O
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">Omkar (Contractor)</div>
                <div className="text-xs text-slate-500">Omkar Infrastructure & Builders • Active Now</div>
              </div>
            </div>
          </div>

          {/* Messages list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {projectMessages.map((msg) => {
              const isMe = msg.senderRole === 'CLIENT';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[65%] rounded-2xl p-4 shadow-xs text-sm ${
                      isMe
                        ? 'bg-teal-700 text-white rounded-br-xs'
                        : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <span className={`text-xs font-bold ${isMe ? 'text-teal-200' : 'text-teal-800'}`}>
                        {msg.senderName}
                      </span>
                      <span className={`text-[10px] ${isMe ? 'text-teal-200' : 'text-slate-400'}`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {msg.messageType === 'TEXT' && <div className="leading-relaxed">{msg.content}</div>}

                    {msg.messageType === 'PHOTO' && (
                      <div className="space-y-2">
                        {msg.metadata?.photoUrl && (
                          <img
                            src={msg.metadata.photoUrl}
                            alt="Site update"
                            className="w-full h-44 object-cover rounded-xl border border-black/10"
                          />
                        )}
                        <p className="text-xs leading-relaxed">{msg.content}</p>
                      </div>
                    )}

                    {msg.messageType === 'PAYMENT_REQUEST' && (
                      <div className="space-y-3 bg-teal-50 border border-teal-200 p-3 rounded-xl text-slate-900">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-teal-900">Payment Request</span>
                          <span className="text-base font-extrabold text-teal-950">
                            ₹{msg.metadata?.amount?.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-xs">{msg.content}</p>
                        {msg.metadata?.qrUrl && (
                          <div className="flex items-center gap-3 bg-white p-2 rounded-lg border">
                            <img src={msg.metadata.qrUrl} alt="UPI QR" className="w-16 h-16 rounded" />
                            <div>
                              <a
                                href={`upi://pay?pa=omkar@okaxis&pn=Omkar%20Builders&am=${msg.metadata.amount}&cu=INR`}
                                className="px-3 py-1 bg-emerald-600 text-white rounded text-xs font-bold inline-block"
                              >
                                Tap to Pay UPI
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {msg.messageType === 'CHANGE_ORDER' && (
                      <div className="space-y-1 bg-slate-100 p-2.5 rounded-xl border text-xs text-slate-800">
                        <div className="font-bold text-teal-800">Change Order Proposal</div>
                        <p>{msg.content}</p>
                      </div>
                    )}

                    {isMe && (
                      <div className="text-right mt-1.5 -mb-1">
                        <CheckCheck className="w-3.5 h-3.5 text-teal-300 inline" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSendChat} className="bg-white border-t border-slate-200 p-3 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask Contractor Omkar a question or reply..."
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-sm"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white rounded-xl font-medium text-sm flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: WEEKLY PDF REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Verified Weekly Progress Reports</h2>
                <p className="text-xs text-slate-600">
                  Client-safe summary reports excluding internal worker wages and material buy rates.
                </p>
              </div>
              <button
                onClick={() => {
                  const rep = generateWeeklyReport(clientProject.id);
                  setSelectedReport(rep);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Generate Latest Week Report
              </button>
            </div>

            <div className="space-y-3">
              {weeklyReports
                .filter((r) => r.projectId === clientProject.id)
                .map((report) => (
                  <div
                    key={report.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-teal-600" />
                        Week {report.weekNumber} Site Progress Report
                        <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full">
                          Client Safe
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Period: {report.weekStartDate} to {report.weekEndDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedReport(report)}
                        className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View & Print Report
                      </button>
                      <button
                        onClick={() => {
                          window.print();
                        }}
                        className="px-3.5 py-1.5 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Download PDF
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Upload Payment Receipt */}
      {showUploadReceiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <Upload className="w-5 h-5 text-teal-600" /> Upload Payment Receipt
              </h3>
              <button onClick={() => setShowUploadReceiptModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadReceiptSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Amount Paid (₹)</label>
                <input
                  type="number"
                  required
                  value={receiptAmount}
                  onChange={(e) => setReceiptAmount(Number(e.target.value))}
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                >
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="NEFT">NEFT / RTGS</option>
                  <option value="Cheque">Bank Cheque</option>
                  <option value="Cash">Cash Receipt</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Bank Reference / UTR Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC000291048201 or UPI-12345678"
                  value={receiptUtr}
                  onChange={(e) => setReceiptUtr(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Date of Transfer</label>
                <input
                  type="date"
                  required
                  value={receiptDate}
                  onChange={(e) => setReceiptDate(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadReceiptModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                >
                  Submit Payment Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Printable Client Safe Report */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl overflow-y-auto p-8 space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">KritiSphere Client Room</span>
                <h3 className="text-xl font-bold text-slate-900">
                  Weekly Site Progress Report #{selectedReport.weekNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedReport.projectName} • {selectedReport.weekStartDate} to {selectedReport.weekEndDate}
                </p>
              </div>
              <button onClick={() => setSelectedReport(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border">
                  <div className="text-[11px] text-slate-500 font-semibold">Contract Value</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    ₹{selectedReport.financialSummary.totalContractValue.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div className="text-[11px] text-emerald-700 font-semibold">Total Verified Paid</div>
                  <div className="text-base font-bold text-emerald-800 mt-0.5">
                    ₹{selectedReport.financialSummary.totalPaid.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border">
                  <div className="text-[11px] text-slate-500 font-semibold">Pending Balance</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    ₹{selectedReport.financialSummary.pendingAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase text-slate-600 mb-2">Work Executed This Week</h4>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                  {selectedReport.workSummary.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase text-slate-600 mb-2">Milestone Progress</h4>
                <div className="space-y-2">
                  {selectedReport.milestones.map((m, idx) => (
                    <div key={idx} className="text-xs">
                      <div className="flex justify-between font-semibold mb-1">
                        <span>{m.name}</span>
                        <span>{m.percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-teal-600 h-2 rounded-full" style={{ width: `${m.percentage}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border text-[11px] text-slate-500 leading-relaxed">
                <strong>Confidential Notice:</strong> Intended solely for property owner {currentUser.name}. Reflects physical site milestones and verified stage billing. Internal dealer purchase rates and wages remain proprietary.
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER: Factual AI Assistant */}
      {isAiOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setIsAiOpen(false)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right">
            <div className="p-4 bg-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-teal-300" />
                <div>
                  <h3 className="font-bold text-sm">Site Progress Assistant</h3>
                  <p className="text-[10px] text-teal-200">Factual answers strictly for {clientProject.name}</p>
                </div>
              </div>
              <button onClick={() => setIsAiOpen(false)} className="text-teal-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conversation list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
              {aiConversation.map((msg, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed shadow-2xs ${
                      msg.role === 'user'
                        ? 'bg-teal-700 text-white rounded-br-xs'
                        : msg.isEscalated
                        ? 'bg-amber-50 text-amber-900 border border-amber-300 rounded-bl-xs'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <form onSubmit={handleAskAi} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Ask about progress, tiles, paints, dates..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Ask
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
