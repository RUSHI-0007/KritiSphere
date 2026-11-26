import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ChatMessage, ChatMessageType } from '../../types';
import {
  Send,
  Image as ImageIcon,
  IndianRupee,
  FileCheck2,
  AlertTriangle,
  Check,
  CheckCheck,
  Building,
  User as UserIcon,
  Phone,
  QrCode,
  Shield,
  Clock,
  Sparkles,
  ArrowRight,
  X,
  FileText,
} from 'lucide-react';

export const ClientRoomView: React.FC = () => {
  const {
    currentUser,
    projects,
    clients,
    chatMessages,
    sendChatMessage,
    updateMessageStatus,
    clientDecisions,
  } = useApp();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || 'proj-1');
  const [inputText, setInputText] = useState('');
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');

  const [showPaymentRequestModal, setShowPaymentRequestModal] = useState(false);
  const [paymentMilestoneTitle, setPaymentMilestoneTitle] = useState('Milestone 3: Brickwork & Plastering');
  const [paymentAmount, setPaymentAmount] = useState<number>(250000);

  const [showChangeOrderModal, setShowChangeOrderModal] = useState(false);
  const [changeOrderTitle, setChangeOrderTitle] = useState('Italian Marble Flooring Upgrade');
  const [changeOrderCostDelta, setChangeOrderCostDelta] = useState<number>(45000);
  const [changeOrderTimeDelta, setChangeOrderTimeDelta] = useState<number>(4);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
  const activeClient = clients.find((c) => c.projectId === selectedProjectId) || clients[0];

  const threadMessages = chatMessages.filter((m) => m.projectId === selectedProjectId);

  // Check if any message in thread has an auto-escalated dispute or price flag
  const escalatedMessages = threadMessages.filter(
    (m) => m.metadata?.isDisputeFlagged && m.senderRole === 'CLIENT'
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [threadMessages.length]);

  // Mark incoming client messages as seen when contractor opens thread
  useEffect(() => {
    threadMessages.forEach((m) => {
      if (m.senderRole === 'CLIENT' && m.status !== 'seen') {
        updateMessageStatus(m.id, 'seen');
      }
    });
  }, [selectedProjectId, threadMessages.length]);

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    sendChatMessage({
      threadId: `thread-${selectedProjectId}`,
      projectId: selectedProjectId,
      senderId: currentUser.id,
      senderRole: 'CONTRACTOR',
      senderName: currentUser.name,
      messageType: 'TEXT',
      content: inputText.trim(),
    });

    setInputText('');
  };

  const handleSendPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoUrl.trim()) return;

    sendChatMessage({
      threadId: `thread-${selectedProjectId}`,
      projectId: selectedProjectId,
      senderId: currentUser.id,
      senderRole: 'CONTRACTOR',
      senderName: currentUser.name,
      messageType: 'PHOTO',
      content: photoCaption.trim() || 'Site work execution photo update',
      metadata: {
        photoUrl: photoUrl.trim(),
        caption: photoCaption.trim(),
      },
    });

    setPhotoUrl('');
    setPhotoCaption('');
    setShowPhotoModal(false);
  };

  const handleSendPaymentRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentAmount <= 0) return;

    const upiUri = `upi://pay?pa=omkar@okaxis&pn=Omkar%20Builders&am=${paymentAmount}&cu=INR`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`;

    sendChatMessage({
      threadId: `thread-${selectedProjectId}`,
      projectId: selectedProjectId,
      senderId: currentUser.id,
      senderRole: 'CONTRACTOR',
      senderName: currentUser.name,
      messageType: 'PAYMENT_REQUEST',
      content: `Payment Request for ${paymentMilestoneTitle}: ₹${paymentAmount.toLocaleString('en-IN')}`,
      metadata: {
        amount: paymentAmount,
        milestoneTitle: paymentMilestoneTitle,
        upiId: 'omkar@okaxis',
        qrUrl,
        status: 'PENDING',
      },
    });

    setShowPaymentRequestModal(false);
  };

  const handleSendChangeOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!changeOrderTitle.trim()) return;

    sendChatMessage({
      threadId: `thread-${selectedProjectId}`,
      projectId: selectedProjectId,
      senderId: currentUser.id,
      senderRole: 'CONTRACTOR',
      senderName: currentUser.name,
      messageType: 'CHANGE_ORDER',
      content: `Change Order Proposal: ${changeOrderTitle} (+₹${changeOrderCostDelta.toLocaleString('en-IN')}, +${changeOrderTimeDelta} days)`,
      metadata: {
        costDelta: changeOrderCostDelta,
        timeDeltaDays: changeOrderTimeDelta,
        status: 'PENDING',
      },
    });

    setShowChangeOrderModal(false);
  };

  const renderStatusTicks = (status: ChatMessage['status']) => {
    switch (status) {
      case 'sent':
        return <Check className="w-3.5 h-3.5 text-slate-400 inline" />;
      case 'delivered':
        return <CheckCheck className="w-3.5 h-3.5 text-slate-400 inline" />;
      case 'seen':
        return <CheckCheck className="w-3.5 h-3.5 text-teal-400 inline" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Project Selector */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1">
              <Shield className="w-3 h-3" /> Client Room • WhatsApp-Style Stream
            </span>
            <span className="text-xs text-slate-500">End-to-End Logged & Realtime</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Client Communications & Decision Hub
          </h1>
          <p className="text-sm text-slate-600">
            Direct authenticated stream with property owner. Payment requests, change order sign-offs, and live ticks.
          </p>
        </div>

        {/* Project Selector dropdown */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600 uppercase">Select Site:</label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 font-medium"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.clientName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Auto-escalation Warning Banner if any client dispute flag exists */}
      {escalatedMessages.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-3 animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs text-amber-900">
            <strong className="font-semibold block text-sm text-amber-950">
              ⚠️ Attention Needed: Client Pricing / Scope Query Escalated
            </strong>
            The client asked questions flagged by the system regarding cost, rates, or timeline disputes. Review the highlighted message below to provide direct clarification.
          </div>
        </div>
      )}

      {/* Chat Container Layout */}
      <div className="bg-slate-100 rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[650px]">
        {/* WhatsApp-Style Chat Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center border border-teal-200">
              <UserIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-2">
                {activeClient?.name || 'Client Property Owner'}
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>{activeProject.name}</span> •
                <span className="flex items-center gap-1 text-slate-600">
                  <Phone className="w-3 h-3" /> {activeClient?.phone || '+91 98220 12345'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowPaymentRequestModal(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
            >
              <IndianRupee className="w-3.5 h-3.5" /> Request Payment
            </button>
            <button
              onClick={() => setShowChangeOrderModal(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileCheck2 className="w-3.5 h-3.5" /> Propose Change Order
            </button>
            <button
              onClick={() => setShowPhotoModal(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" /> Send Photo
            </button>
          </div>
        </div>

        {/* Message Stream Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-slate-50">
          <div className="text-center my-2">
            <span className="px-3 py-1 bg-slate-200/80 text-slate-600 text-xs font-medium rounded-full shadow-2xs">
              Chat started for {activeProject.name} • End-to-end recorded
            </span>
          </div>

          {threadMessages.map((msg) => {
            const isMe = msg.senderRole === 'CONTRACTOR';
            const isFlagged = msg.metadata?.isDisputeFlagged;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] md:max-w-[65%] rounded-2xl p-4 shadow-xs relative text-sm ${
                    isMe
                      ? 'bg-teal-700 text-white rounded-br-xs'
                      : isFlagged
                      ? 'bg-amber-50 border-2 border-amber-400 text-slate-900 rounded-bl-xs'
                      : 'bg-white border border-slate-200 text-slate-900 rounded-bl-xs'
                  }`}
                >
                  {/* Sender Header */}
                  <div className="flex items-center justify-between gap-4 mb-1">
                    <span
                      className={`text-xs font-bold ${
                        isMe ? 'text-teal-200' : isFlagged ? 'text-amber-800' : 'text-teal-800'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span className={`text-[10px] ${isMe ? 'text-teal-200' : 'text-slate-400'}`}>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {/* Flag alert badge if flagged */}
                  {isFlagged && (
                    <div className="mb-2 px-2 py-0.5 bg-amber-200 text-amber-900 rounded text-[11px] font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-amber-800" /> Query flagged for contractor follow-up
                    </div>
                  )}

                  {/* Message Body by Type */}
                  {msg.messageType === 'TEXT' && (
                    <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                  )}

                  {msg.messageType === 'PHOTO' && (
                    <div className="space-y-2">
                      {msg.metadata?.photoUrl && (
                        <img
                          src={msg.metadata.photoUrl}
                          alt="Site update"
                          className="w-full h-48 object-cover rounded-xl border border-black/10"
                        />
                      )}
                      <p className="text-xs leading-relaxed">{msg.content}</p>
                    </div>
                  )}

                  {msg.messageType === 'PAYMENT_REQUEST' && (
                    <div className="space-y-3 bg-black/10 p-3 rounded-xl border border-white/20">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-teal-200">
                          Payment Request
                        </span>
                        <span className="text-base font-extrabold text-white">
                          ₹{msg.metadata?.amount?.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs">{msg.content}</p>
                      {msg.metadata?.qrUrl && (
                        <div className="flex items-center gap-3 bg-white p-2 rounded-lg text-slate-900">
                          <img
                            src={msg.metadata.qrUrl}
                            alt="UPI QR Code"
                            className="w-16 h-16 rounded border"
                          />
                          <div className="text-xs">
                            <div className="font-bold">Scan to Pay via UPI</div>
                            <div className="text-slate-500 font-mono text-[10px]">
                              {msg.metadata.upiId || 'omkar@okaxis'}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {msg.messageType === 'CHANGE_ORDER' && (
                    <div className="space-y-2 bg-slate-900/10 p-3 rounded-xl border border-black/10 text-xs">
                      <div className="font-bold flex items-center gap-1.5 text-teal-900">
                        <FileCheck2 className="w-4 h-4" /> Change Order Proposed
                      </div>
                      <p className="leading-relaxed">{msg.content}</p>
                      <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-700">
                        <span>Cost: +₹{msg.metadata?.costDelta?.toLocaleString('en-IN')}</span>
                        <span>Timeline: +{msg.metadata?.timeDeltaDays} Days</span>
                      </div>
                    </div>
                  )}

                  {msg.messageType === 'CONTRACT_ACK' && (
                    <div className="space-y-1 bg-emerald-500/20 p-2.5 rounded-xl border border-emerald-500/30 text-xs">
                      <div className="font-bold text-emerald-800 flex items-center gap-1">
                        <Check className="w-4 h-4 text-emerald-600" /> Client Signed Scope & Terms
                      </div>
                      <p>{msg.content}</p>
                    </div>
                  )}

                  {/* Delivery ticks for Contractor messages */}
                  {isMe && (
                    <div className="text-right mt-1.5 -mb-1">
                      {renderStatusTicks(msg.status)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Bottom Bar */}
        <form onSubmit={handleSendText} className="bg-white border-t border-slate-200 p-3 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${activeClient?.name || 'Client'} directly...`}
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-sm"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white rounded-xl font-medium text-sm flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>

      {/* Modal: Send Photo Update */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-teal-600" /> Send Site Photo Update
              </h3>
              <button onClick={() => setShowPhotoModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendPhoto} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Photo URL (Supabase Storage / Unsplash)</label>
                <input
                  type="url"
                  required
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Caption / Notes for Client</label>
                <input
                  type="text"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="e.g. Master bedroom tiling screeding completed."
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700"
                >
                  Send Photo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Send Payment Request */}
      {showPaymentRequestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-emerald-600" /> Raise Milestone Payment Request
              </h3>
              <button onClick={() => setShowPaymentRequestModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendPaymentRequest} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Milestone Stage Title</label>
                <input
                  type="text"
                  required
                  value={paymentMilestoneTitle}
                  onChange={(e) => setPaymentMilestoneTitle(e.target.value)}
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={5000}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                Will generate an embedded UPI intent link (VPA: <span className="font-mono">omkar@okaxis</span>) and high-resolution QR code inside the client room.
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentRequestModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
                >
                  Post Payment Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Propose Change Order */}
      {showChangeOrderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-teal-600" /> Propose Scope Change Order
              </h3>
              <button onClick={() => setShowChangeOrderModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendChangeOrder} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Change Description</label>
                <input
                  type="text"
                  required
                  value={changeOrderTitle}
                  onChange={(e) => setChangeOrderTitle(e.target.value)}
                  placeholder="e.g. Upgrade to premium Italian marble finish"
                  className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Cost Delta (+₹)</label>
                  <input
                    type="number"
                    required
                    value={changeOrderCostDelta}
                    onChange={(e) => setChangeOrderCostDelta(Number(e.target.value))}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Timeline Delta (+Days)</label>
                  <input
                    type="number"
                    required
                    value={changeOrderTimeDelta}
                    onChange={(e) => setChangeOrderTimeDelta(Number(e.target.value))}
                    className="w-full mt-1 px-3.5 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChangeOrderModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700"
                >
                  Post Proposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
