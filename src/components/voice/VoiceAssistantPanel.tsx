import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { sitesFor, materialsFor } from '../../lib/permissions';
import { parseVoiceCommand, ParsedAction } from '../../lib/voiceParser';
import { load, save } from '../../lib/storage';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Package,
  TrendingDown,
  Check,
  Languages,
  Clock,
  HardHat,
  Volume2,
  X,
  Plus,
} from 'lucide-react';

interface VoiceAssistantPanelProps {
  onCloseMobile?: () => void;
  isMobileSheet?: boolean;
}

interface UtteranceItem {
  id: string;
  transcript: string;
  timestamp: string;
  actions: ParsedAction[];
  appliedActionIds: string[];
}

export const VoiceAssistantPanel: React.FC<VoiceAssistantPanelProps> = ({
  onCloseMobile,
  isMobileSheet = false,
}) => {
  const {
    currentUser,
    sites,
    materials,
    createMaterialRequest,
    updateMaterialUsage,
    receiveMaterialStock,
    recordAttendance,
  } = useApp();

  // Assigned sites for current supervisor
  const mySites = sitesFor(currentUser, sites);
  const [selectedSiteId, setSelectedSiteId] = useState<string>(mySites[0]?.id || sites[0]?.id || '');
  const activeSite = sites.find((s) => s.id === selectedSiteId) || mySites[0] || sites[0];
  const siteMaterials = materialsFor(currentUser, materials, sites).filter((m) => m.siteId === activeSite?.id);

  // Language choice persisted
  const [language, setLanguage] = useState<string>(() => load<string>('voice_lang', 'en-IN'));
  useEffect(() => {
    save('voice_lang', language);
  }, [language]);

  // Speech Recognition state
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [micError, setMicError] = useState<string | null>(null);

  // Utterance History
  const [history, setHistory] = useState<UtteranceItem[]>(() => {
    return [
      {
        id: 'seed-utt-1',
        transcript: '20 bags cement used and 12 majdoor came today',
        timestamp: 'Today • Just now',
        actions: parseVoiceCommand('20 bags cement used and 12 majdoor came today', {
          site: activeSite,
          materials: siteMaterials,
        }),
        appliedActionIds: [],
      },
    ];
  });

  const recognitionRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Initialize SpeechRecognition if available
  useEffect(() => {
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
      recognition.lang = language;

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
          handleProcessUtterance(final);
          setInterimTranscript('');
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setMicError('Microphone permission was denied. Please allow microphone access or use text input.');
        } else if (event.error === 'no-speech') {
          setMicError('No speech detected. Please speak closer to the mic.');
        } else {
          setMicError(`Voice error: ${event.error}. You can type your command below.`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (err) {
      console.warn('[Voice] Failed to init SpeechRecognition:', err);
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
  }, [language]);

  const toggleListening = () => {
    if (!speechSupported) {
      setMicError('Speech recognition is not supported in this browser. Please type below.');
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
          recognitionRef.current.lang = language;
          recognitionRef.current.start();
        }
      } catch (err) {
        console.warn('SpeechRecognition start error:', err);
        setIsListening(false);
      }
    }
  };

  const handleProcessUtterance = (text: string) => {
    if (!text.trim()) return;

    const parsedActions = parseVoiceCommand(text, {
      site: activeSite,
      materials: siteMaterials,
      today: new Date().toISOString().split('T')[0],
    });

    const now = new Date();
    const timeStr = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;

    const newEntry: UtteranceItem = {
      id: `utt-${Date.now()}`,
      transcript: text,
      timestamp: `Today • ${timeStr}`,
      actions: parsedActions,
      appliedActionIds: [],
    };

    setHistory((prev) => [newEntry, ...prev]);
    setTextInput('');
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    handleProcessUtterance(textInput);
  };

  const handleApplyAction = (utteranceId: string, action: ParsedAction) => {
    if (!activeSite) return;

    const currentUtterance = history.find((u) => u.id === utteranceId);

    // Execute state change based on intent
    if (action.intent === 'MATERIAL_REQUEST') {
      createMaterialRequest({
        siteId: activeSite.id,
        siteName: activeSite.name,
        projectId: activeSite.projectId,
        projectName: 'Active Project',
        materialName: action.materialName || 'UltraTech Cement',
        category: action.category || 'Cement',
        unit: (action.unit as any) || 'bags',
        requiredQuantity: action.quantity || 10,
        currentStock: 50,
        requiredByDate: action.requiredByDate || new Date().toISOString().split('T')[0],
        priority: action.priority || 'Medium',
        reason: `Voice request logged by ${currentUser.name}: "${action.rawText}"`,
        requestedBy: currentUser.name,
      });
    } else if (action.intent === 'MATERIAL_USED' || action.intent === 'MATERIAL_WASTAGE') {
      const mat = siteMaterials.find(
        (m) => m.name.toLowerCase().includes((action.materialName || '').toLowerCase()) || m.id === action.matchedMaterialId
      ) || siteMaterials[0];

      if (mat) {
        const usedQty = action.intent === 'MATERIAL_USED' ? (action.quantity || 10) : 0;
        const wasteQty = action.intent === 'MATERIAL_WASTAGE' ? (action.quantity || 1) : 0;
        updateMaterialUsage(mat.id, usedQty, wasteQty, currentUtterance?.transcript || action.rawText);
      }
    } else if (action.intent === 'MATERIAL_RECEIVED') {
      const mat = siteMaterials.find(
        (m) => m.name.toLowerCase().includes((action.materialName || '').toLowerCase()) || m.id === action.matchedMaterialId
      ) || siteMaterials[0];

      if (mat) {
        const qty = action.quantity || 10;
        receiveMaterialStock(mat.id, qty, currentUtterance?.transcript || action.rawText);
      }
    } else if (action.intent === 'LABOUR_ATTENDANCE') {
      const count = action.workerCount || 1;
      const cat = action.workerCategory || 'General Labour';
      const transcriptText = currentUtterance?.transcript || action.rawText;
      // Record attendance with explicit count & transcript
      recordAttendance({
        date: new Date().toISOString().split('T')[0],
        workerId: `lab-${Date.now()}`,
        workerName: count > 1 ? `${count} ${cat} Workers` : `${cat} Worker`,
        category: cat,
        siteId: activeSite.id,
        status: action.workerStatus || 'Present',
        regularHours: 8,
        overtimeHours: 0,
        bonus: 0,
        recordedBy: currentUser.name,
        notes: `Voice attendance: ${count} workers marked ${action.workerStatus || 'Present'}`,
        workerCount: count,
        voiceTranscript: transcriptText,
      });
    }

    // Mark as applied in utterance
    setHistory((prev) =>
      prev.map((u) => {
        if (u.id === utteranceId) {
          return {
            ...u,
            appliedActionIds: [...u.appliedActionIds, action.id],
          };
        }
        return u;
      })
    );
  };

  const exampleChips = [
    '20 cement bags came',
    '20 cement bags aagaye',
    '20 goni bag ale',
    '12 majdoor ale',
    'need 20 bags sand kal tak',
    '150 bori cement chahiye urgent',
    'आज 20 गोणी सिमेंट आले',
  ];

  return (
    <div
      className={`flex flex-col bg-white border-slate-200 select-none text-slate-900 ${
        isMobileSheet
          ? 'h-full max-h-[85vh] rounded-t-3xl overflow-hidden shadow-2xl'
          : 'h-full border-l shadow-2xs'
      }`}
    >
      {/* 1. Header */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-amber-500/10 via-teal-500/10 to-transparent">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                Site Voice Assistant
              </h2>
              <p className="text-[10px] text-slate-500 font-medium">
                Supervisor Voice Input Engine
              </p>
            </div>
          </div>

          {isMobileSheet && onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Site and Language Selectors */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">
              Active Site:
            </label>
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-teal-500 truncate"
            >
              {mySites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-semibold text-slate-500 block mb-0.5 flex items-center gap-1">
              <Languages className="w-3 h-3 text-teal-600" />
              <span>Language:</span>
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-teal-500"
            >
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">Hindi (हिंदी)</option>
              <option value="mr-IN">Marathi (मराठी)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Interactive Microphone Action Center */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex flex-col items-center justify-center text-center">
        <div className="relative mb-3">
          <button
            onClick={toggleListening}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all shadow-md cursor-pointer ${
              isListening
                ? 'bg-rose-500 animate-voice-pulse scale-105 ring-4 ring-rose-200'
                : 'bg-teal-600 hover:bg-teal-700 active:scale-95'
            }`}
            title={isListening ? 'Tap to stop recording' : 'Tap to start voice command'}
            aria-label={isListening ? 'Stop recording' : 'Start recording'}
          >
            {isListening ? <Mic className="w-8 h-8" /> : <Mic className="w-7 h-7" />}
          </button>
        </div>

        <p className="text-xs font-bold text-slate-800">
          {isListening ? (
            <span className="text-rose-600 flex items-center gap-1.5 justify-center">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              Listening... Tap again to finish
            </span>
          ) : (
            'Tap microphone to speak site command'
          )}
        </p>

        {interimTranscript && (
          <div className="mt-2 p-2 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 font-medium italic w-full animate-in fade-in">
            "{interimTranscript}"
          </div>
        )}

        {micError && (
          <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-center gap-1.5 w-full text-left">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{micError}</span>
          </div>
        )}

        {/* Quick Example Chips */}
        <div className="mt-3 w-full">
          <div className="text-[10px] text-slate-400 font-semibold mb-1 uppercase tracking-wider text-left">
            Try saying or typing:
          </div>
          <div className="flex flex-wrap gap-1">
            {exampleChips.map((chip, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleProcessUtterance(chip)}
                className="text-[11px] px-2 py-1 bg-white hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 rounded-lg transition text-left cursor-pointer"
              >
                "{chip}"
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Session History & "What I Understood" Cards */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 text-xs">
        {history.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <Volume2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="font-semibold text-xs">No voice commands yet</p>
            <p className="text-[11px] mt-0.5">Speak or type a command above</p>
          </div>
        ) : (
          history.map((utt) => (
            <div
              key={utt.id}
              className="bg-white border border-slate-200 rounded-2xl p-3 shadow-2xs space-y-2.5"
            >
              {/* Supervisor Utterance Bubble */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="space-y-0.5">
                  <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{utt.timestamp}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900">
                    "{utt.transcript}"
                  </div>
                </div>
              </div>

              {/* What I Understood Cards */}
              <div className="space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-wider text-teal-800 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-teal-600" />
                  <span>Parsed Site Actions ({utt.actions.length}):</span>
                </div>

                {utt.actions.map((act) => {
                  const isApplied = utt.appliedActionIds.includes(act.id);

                  return (
                    <div
                      key={act.id}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        isApplied
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                act.intent === 'MATERIAL_REQUEST'
                                  ? 'bg-amber-100 text-amber-900'
                                  : act.intent === 'MATERIAL_USED'
                                  ? 'bg-teal-100 text-teal-900'
                                  : act.intent === 'MATERIAL_RECEIVED'
                                  ? 'bg-purple-100 text-purple-900'
                                  : 'bg-blue-100 text-blue-900'
                              }`}
                            >
                              {act.intent.replace('_', ' ')}
                            </span>

                            {act.isAssumed && (
                              <span className="text-[9px] bg-slate-200 text-slate-700 px-1 rounded font-medium">
                                Assumed: used
                              </span>
                            )}

                            {act.priority && (
                              <span className="text-[9px] bg-rose-100 text-rose-800 px-1 rounded font-bold">
                                {act.priority}
                              </span>
                            )}
                          </div>

                          <div className="font-semibold text-xs text-slate-900">
                            {act.materialName || act.workerCategory}:{' '}
                            <span className="text-teal-700 font-bold">
                              {act.quantity || act.workerCount} {act.unit || 'workers'}
                            </span>
                          </div>

                          {act.requiredByDate && (
                            <div className="text-[10px] text-slate-500">
                              Target Date: {act.requiredByDate}
                            </div>
                          )}
                        </div>

                        {/* Apply Action Button */}
                        <div>
                          {isApplied ? (
                            <span className="px-2 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Applied</span>
                            </span>
                          ) : (
                            <button
                              onClick={() => handleApplyAction(utt.id, act)}
                              className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition shadow-2xs cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Apply</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {utt.actions.length === 0 && (
                  <p className="text-[11px] text-slate-400 italic">
                    Could not identify a construction action. Try mentioning a material (cement, sand) or worker.
                  </p>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* 4. Text Fallback Input Pipeline */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/80">
        <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Or type site command here..."
            className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-500"
          />
          <button
            type="submit"
            disabled={!textInput.trim()}
            className="p-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white rounded-xl transition cursor-pointer"
            aria-label="Send command"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <p className="text-[9px] text-slate-400 mt-1.5 leading-tight text-center">
          Privacy note: Chrome/Edge send audio to vendor speech service; type instead if offline.
        </p>
      </div>
    </div>
  );
};
