import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  CheckCircle2,
  Camera,
  Plus,
  Trash2,
  Mic,
  MicOff,
  Sparkles,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Send,
  Languages,
} from 'lucide-react';
import { sitesFor } from '../../lib/permissions';
import { parseDailyLogVoice, ParsedDailyVoiceLog } from '../../lib/voiceParser';

interface DailyUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyUpdateModal: React.FC<DailyUpdateModalProps> = ({ isOpen, onClose }) => {
  const { sites, projects, materials, currentUser, submitDailyUpdate } = useApp();

  const assignedSites = sitesFor(currentUser, sites);
  const isSupervisor = currentUser.role === 'SUBCONTRACTOR';

  const [selectedSiteId, setSelectedSiteId] = useState<string>(assignedSites[0]?.id || sites[0]?.id || '');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [workersPresent, setWorkersPresent] = useState<number>(8);
  const [workersAbsent, setWorkersAbsent] = useState<number>(1);
  const [progressPercentage, setProgressPercentage] = useState<number>(68);
  const [todaysWork, setTodaysWork] = useState<string>('');
  const [expenses, setExpenses] = useState<number>(0);
  const [issuesInput, setIssuesInput] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=600&q=80');

  // Voice State
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [micError, setMicError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [voiceLanguage, setVoiceLanguage] = useState<string>('hi-IN');
  const [showVoiceFallbackText, setShowVoiceFallbackText] = useState<boolean>(false);
  const [voiceInputManual, setVoiceInputManual] = useState<string>('');
  const [hasVoicePreview, setHasVoicePreview] = useState<boolean>(false);
  const [parsedVoiceLog, setParsedVoiceLog] = useState<ParsedDailyVoiceLog | null>(null);

  const recognitionRef = useRef<any>(null);

  const currentSite = sites.find((s) => s.id === selectedSiteId) || sites[0];
  const currentProject = projects.find((p) => p.id === currentSite?.projectId);
  const siteMaterials = materials.filter((m) => m.siteId === selectedSiteId);

  const [usedMaterials, setUsedMaterials] = useState<{ materialName: string; qty: number; unit: string }[]>([
    { materialName: siteMaterials[0]?.name || 'UltraTech 53 Grade Cement', qty: 15, unit: 'bags' },
  ]);

  // Initialize Web Speech Recognition
  useEffect(() => {
    if (!isOpen) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = voiceLanguage;

      recognition.onstart = () => {
        setIsListening(true);
        setMicError(null);
        setInterimTranscript('');
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (interim) {
          setInterimTranscript(interim);
        }
        if (final) {
          applySpokenVoiceText(final);
          setInterimTranscript('');
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setMicError('Microphone permission denied. Allow mic or use the quick text box.');
        } else if (event.error === 'no-speech') {
          setMicError('No speech detected. Please speak closer to microphone.');
        } else {
          setMicError(`Voice error: ${event.error}. You can also type or use example chips.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('SpeechRecognition init error:', err);
      setSpeechSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, [isOpen, voiceLanguage]);

  const toggleListening = () => {
    if (!speechSupported) {
      setMicError('Speech recognition is not available in this browser. Use the text box or example chips.');
      setShowVoiceFallbackText(true);
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    } else {
      setMicError(null);
      setInterimTranscript('');
      try {
        if (recognitionRef.current) {
          recognitionRef.current.lang = voiceLanguage;
          recognitionRef.current.start();
        }
      } catch (err) {
        console.warn('SpeechRecognition start error:', err);
        setIsListening(false);
      }
    }
  };

  /**
   * Process and extract structured values from voice input
   */
  const applySpokenVoiceText = (text: string) => {
    if (!text.trim()) return;

    const parsed = parseDailyLogVoice(text, {
      site: currentSite,
      materials: siteMaterials,
    });

    setVoiceTranscript(text.trim());
    setParsedVoiceLog(parsed);
    setHasVoicePreview(true);

    // Auto-populate form fields
    if (parsed.workersPresent !== undefined) {
      setWorkersPresent(parsed.workersPresent);
    }
    if (parsed.materialsUsed && parsed.materialsUsed.length > 0) {
      setUsedMaterials(parsed.materialsUsed);
    }
    if (parsed.expenses !== undefined) {
      setExpenses(parsed.expenses);
    }
    if (parsed.workSummary) {
      setTodaysWork(parsed.workSummary);
    } else {
      setTodaysWork(text.trim());
    }
  };

  const handleAddMaterialRow = () => {
    setUsedMaterials([
      ...usedMaterials,
      { materialName: siteMaterials[0]?.name || 'UltraTech Cement', qty: 10, unit: 'bags' },
    ]);
  };

  const handleRemoveMaterialRow = (index: number) => {
    setUsedMaterials(usedMaterials.filter((_, i) => i !== index));
  };

  const executeSubmit = () => {
    if (!todaysWork.trim()) {
      alert('Please describe today\'s work completed.');
      return;
    }

    const issues = issuesInput.split('\n').filter((i) => i.trim().length > 0);

    submitDailyUpdate({
      date,
      siteId: currentSite.id,
      siteName: currentSite.name,
      projectId: currentSite.projectId,
      projectName: currentProject?.name || 'Project',
      submittedBy: currentUser.name,
      workersPresent,
      workersAbsent,
      todaysWork,
      tasksCompleted: [todaysWork.substring(0, 40)],
      progressPercentage,
      materialsUsed: usedMaterials,
      expenses,
      issues,
      photoUrl,
      voiceTranscript: voiceTranscript || undefined,
    });

    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSubmit();
  };

  const voiceExampleChips = [
    'aaj 12 majdoor 20 bag cement use hua 8 ghante kam hua',
    '15 majdoor aaye 25 bori cement plastering work completed',
    'आज 12 मजूर 20 गोणी सिमेंट वापरले 8 तास काम झाले',
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 w-full max-w-2xl h-[95vh] sm:h-auto sm:max-h-[92vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Sticky Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-teal-50 via-teal-100/60 to-white border-b border-teal-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold shadow-xs">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                Daily Site Update Log
              </h2>
              <p className="text-[11px] text-slate-600">
                Record shift progress, labour headcount, stock usage, & audit trail
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs flex-1">
          {/* 1. Target Site & Date Header */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Site *</label>
              <select
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-500"
              >
                {assignedSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phase})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-medium focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* 2. SUPERVISOR VOICE INPUT SECTION */}
          {isSupervisor && (
            <div className="bg-gradient-to-br from-teal-50/90 via-emerald-50/50 to-white p-4 rounded-2xl border-2 border-teal-200/90 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-teal-600 text-white font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-xs text-teal-950 flex items-center gap-1.5">
                      <span>Speak Daily Log (Voice Fast-Fill)</span>
                      <span className="px-1.5 py-0.2 bg-teal-100 text-teal-800 text-[10px] rounded font-semibold">
                        Supervisor
                      </span>
                    </h3>
                    <p className="text-[10px] text-teal-700">
                      Tap mic and speak site updates (e.g. workers, cement used, work duration)
                    </p>
                  </div>
                </div>

                {/* Language Picker */}
                <div className="flex items-center gap-1">
                  <Languages className="w-3.5 h-3.5 text-teal-700" />
                  <select
                    value={voiceLanguage}
                    onChange={(e) => setVoiceLanguage(e.target.value)}
                    className="bg-white border border-teal-200 text-teal-900 rounded-lg px-2 py-1 text-[11px] font-semibold focus:outline-none"
                  >
                    <option value="hi-IN">Hindi (हिंदी/Hinglish)</option>
                    <option value="mr-IN">Marathi (मराठी)</option>
                    <option value="en-IN">English (India)</option>
                  </select>
                </div>
              </div>

              {/* Big Tap to Speak Mic Bar */}
              <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-3 rounded-xl border border-teal-200 shadow-2xs">
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-white shrink-0 transition-all cursor-pointer ${
                    isListening
                      ? 'bg-rose-500 animate-voice-pulse ring-4 ring-rose-200'
                      : 'bg-teal-600 hover:bg-teal-700 shadow-xs'
                  }`}
                  title={isListening ? 'Tap to stop' : 'Tap to speak'}
                >
                  {isListening ? <Mic className="w-6 h-6" /> : <Mic className="w-5 h-5" />}
                </button>

                <div className="flex-1 min-w-0 text-left w-full">
                  <div className="font-bold text-slate-800 text-xs">
                    {isListening ? (
                      <span className="text-rose-600 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                        Listening... Speak now (tap mic to stop)
                      </span>
                    ) : (
                      'Tap mic to speak: "aaj 12 majdoor 20 bag cement use hua 8 ghante kam hua"'
                    )}
                  </div>
                  {interimTranscript && (
                    <p className="text-[11px] text-teal-800 font-medium italic mt-0.5 truncate">
                      "{interimTranscript}"
                    </p>
                  )}
                  {micError && (
                    <p className="text-[10px] text-amber-700 font-medium mt-0.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{micError}</span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowVoiceFallbackText(!showVoiceFallbackText)}
                  className="text-[11px] font-semibold text-teal-700 hover:underline shrink-0"
                >
                  {showVoiceFallbackText ? 'Hide typing' : 'Type instead'}
                </button>
              </div>

              {/* Text Fallback Input */}
              {showVoiceFallbackText && (
                <div className="flex items-center gap-1.5 pt-1 animate-in fade-in duration-150">
                  <input
                    type="text"
                    value={voiceInputManual}
                    onChange={(e) => setVoiceInputManual(e.target.value)}
                    placeholder="e.g. aaj 12 majdoor 20 bag cement use hua 8 ghante kam hua"
                    className="flex-1 bg-white border border-teal-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      applySpokenVoiceText(voiceInputManual);
                      setVoiceInputManual('');
                    }}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <span>Process</span>
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Example Tap Chips */}
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-teal-800 uppercase tracking-wider block">
                  Quick Voice Examples (Tap to test):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {voiceExampleChips.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applySpokenVoiceText(chip)}
                      className="px-2.5 py-1 bg-white hover:bg-teal-100/70 border border-teal-200 text-slate-700 hover:text-teal-900 rounded-lg text-[11px] transition text-left cursor-pointer"
                    >
                      "{chip}"
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. "WHAT MESSAGE IS GOING" - VOICE CONFIRMATION REVIEW CARD */}
          {hasVoicePreview && (
            <div className="bg-teal-950 text-white p-4 sm:p-5 rounded-2xl shadow-xl border border-teal-800 space-y-3.5 animate-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between gap-2 border-b border-teal-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center justify-center font-bold">
                    <Mic className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-teal-200 flex items-center gap-1.5">
                      <span>Review Voice Message Before Sending</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    </h4>
                    <p className="text-[10px] text-teal-400">
                      Verify what Contractor will see in Daily Logs and Audit Trail
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setHasVoicePreview(false)}
                  className="text-teal-400 hover:text-white p-1 rounded-lg"
                  title="Dismiss preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Spoken Quote */}
              <div className="bg-teal-900/60 p-2.5 rounded-xl border border-teal-800/80 text-xs">
                <span className="text-[10px] text-teal-400 block font-mono uppercase tracking-wider">
                  Spoken Voice Utterance:
                </span>
                <p className="font-semibold text-white mt-0.5">
                  ❝ {voiceTranscript} ❞
                </p>
              </div>

              {/* Extracted Structured Fields Preview */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="bg-teal-900/40 p-2 rounded-xl border border-teal-800/50">
                  <span className="text-[10px] text-teal-400 block">Workers Present</span>
                  <span className="font-bold text-emerald-300 text-sm">{workersPresent} workers</span>
                </div>

                <div className="bg-teal-900/40 p-2 rounded-xl border border-teal-800/50">
                  <span className="text-[10px] text-teal-400 block">Materials Used</span>
                  <span className="font-bold text-teal-200 truncate block">
                    {usedMaterials.map((m) => `${m.qty} ${m.unit} ${m.materialName.split(' ')[0]}`).join(', ') || 'None'}
                  </span>
                </div>

                <div className="bg-teal-900/40 p-2 rounded-xl border border-teal-800/50 col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-teal-400 block">Duration / Hours</span>
                  <span className="font-bold text-amber-300">
                    {parsedVoiceLog?.workHours ? `${parsedVoiceLog.workHours} hrs shift` : 'Standard shift'}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-teal-300 bg-teal-900/30 p-2 rounded-lg border border-teal-800/40">
                <strong className="text-white">Summary for Audit Log:</strong> "{todaysWork}"
              </div>

              {/* Action Buttons to Confirm & Send or Adjust */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-teal-800/80">
                <button
                  type="button"
                  onClick={() => {
                    setHasVoicePreview(false);
                    setVoiceTranscript('');
                  }}
                  className="text-teal-400 hover:text-teal-200 text-[11px] flex items-center gap-1 transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear & re-record</span>
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setHasVoicePreview(false)}
                    className="px-3 py-1.5 bg-teal-900 hover:bg-teal-800 text-teal-200 border border-teal-700 rounded-xl text-xs font-semibold transition"
                  >
                    Edit fields below
                  </button>

                  <button
                    type="button"
                    onClick={executeSubmit}
                    className="flex-1 sm:flex-initial px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <span>✓ Confirm & Send Log</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. Headcount & Progress Breakdown */}
          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <div>
              <label className="block text-[10px] font-semibold text-emerald-800 mb-1">
                Workers Present
              </label>
              <input
                type="number"
                min="0"
                value={workersPresent}
                onChange={(e) => setWorkersPresent(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2 py-1.5 text-xs font-bold text-emerald-700 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-rose-800 mb-1">
                Workers Absent
              </label>
              <input
                type="number"
                min="0"
                value={workersAbsent}
                onChange={(e) => setWorkersAbsent(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2 py-1.5 text-xs font-bold text-rose-700 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-teal-800 mb-1">
                Progress (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={progressPercentage}
                onChange={(e) => setProgressPercentage(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2 py-1.5 text-xs font-bold text-teal-700 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* 5. Work Summary Textarea */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Today's Work Summary *
            </label>
            <textarea
              rows={3}
              value={todaysWork}
              onChange={(e) => setTodaysWork(e.target.value)}
              placeholder="e.g. 12 majdoor on site, 20 bags cement used, completed 2nd floor west wall..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-teal-500"
              required
            />
          </div>

          {/* 6. Materials Used Section */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-semibold text-teal-800">
                Materials Used Today ({usedMaterials.length})
              </label>
              <button
                type="button"
                onClick={handleAddMaterialRow}
                className="text-xs text-teal-700 hover:text-teal-800 flex items-center gap-1 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Material</span>
              </button>
            </div>
            <div className="space-y-2">
              {usedMaterials.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <select
                    value={item.materialName}
                    onChange={(e) => {
                      const selectedMat = materials.find((m) => m.name === e.target.value);
                      const updated = [...usedMaterials];
                      updated[idx].materialName = e.target.value;
                      if (selectedMat) updated[idx].unit = selectedMat.unit;
                      setUsedMaterials(updated);
                    }}
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 truncate focus:outline-none focus:border-teal-500"
                  >
                    {siteMaterials.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} ({m.quantityReceived - m.quantityUsed - m.wastageQuantity} {m.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={item.qty}
                    onChange={(e) => {
                      const updated = [...usedMaterials];
                      updated[idx].qty = Number(e.target.value);
                      setUsedMaterials(updated);
                    }}
                    className="w-16 bg-slate-50 border border-slate-300 rounded-xl px-2 py-1.5 text-xs text-slate-900 font-bold text-right focus:outline-none focus:border-teal-500"
                  />
                  <span className="text-[11px] text-slate-500 font-mono w-10 shrink-0">
                    {item.unit}
                  </span>
                  {usedMaterials.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMaterialRow(idx)}
                      className="text-slate-400 hover:text-rose-600 p-1 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 7. Expenses & Site Issues */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Today's Site Expenses (₹)
              </label>
              <input
                type="number"
                min="0"
                value={expenses}
                onChange={(e) => setExpenses(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-rose-700 mb-1">
                Site Issues / Shortages
              </label>
              <input
                type="text"
                value={issuesInput}
                onChange={(e) => setIssuesInput(e.target.value)}
                placeholder="e.g. Scaffolding clamp damaged"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* 8. Photo Evidence */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-teal-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900">Attach Site Photo Evidence</p>
                <p className="text-[10px] text-slate-500">Visual proof for contractor review</p>
              </div>
            </div>
            <select
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className="bg-white border border-slate-300 text-[11px] text-slate-800 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-teal-500"
            >
              <option value="https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=600&q=80">
                Photo 1 (Plastering)
              </option>
              <option value="https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=80">
                Photo 2 (Steel Cage)
              </option>
            </select>
          </div>

          {/* Sticky Modal Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
            >
              Submit Daily Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
