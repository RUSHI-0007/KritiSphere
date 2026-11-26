import React, { useState } from 'react';
import { getFirebaseConfig, initializeFirebaseRuntime, isFirebaseConfigured } from '../../lib/firebase';
import { X, Key, ExternalLink, CheckCircle2, Copy, Sparkles, HelpCircle } from 'lucide-react';

interface FirebaseKeysConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FirebaseKeysConfigModal: React.FC<FirebaseKeysConfigModalProps> = ({ isOpen, onClose }) => {
  const currentCfg = getFirebaseConfig();

  const [apiKey, setApiKey] = useState(currentCfg.apiKey || '');
  const [authDomain, setAuthDomain] = useState(currentCfg.authDomain || '');
  const [projectId, setProjectId] = useState(currentCfg.projectId || '');
  const [storageBucket, setStorageBucket] = useState(currentCfg.storageBucket || '');
  const [messagingSenderId, setMessagingSenderId] = useState(currentCfg.messagingSenderId || '');
  const [appId, setAppId] = useState(currentCfg.appId || '');

  const [copiedEnv, setCopiedEnv] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const envContent = `VITE_FIREBASE_API_KEY=${apiKey || 'YOUR_FIREBASE_API_KEY'}
VITE_FIREBASE_AUTH_DOMAIN=${authDomain || 'your-app-id.firebaseapp.com'}
VITE_FIREBASE_PROJECT_ID=${projectId || 'your-app-id'}
VITE_FIREBASE_STORAGE_BUCKET=${storageBucket || 'your-app-id.appspot.com'}
VITE_FIREBASE_MESSAGING_SENDER_ID=${messagingSenderId || '123456789000'}
VITE_FIREBASE_APP_ID=${appId || '1:123456789000:web:abcdef123456'}`;

  const handleSaveRuntimeConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const config = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim(),
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim(),
    };

    localStorage.setItem('kritisphere_firebase_config', JSON.stringify(config));
    initializeFirebaseRuntime();
    setSuccessMsg('Firebase keys saved and initialized successfully!');
    setTimeout(() => {
      onClose();
      window.location.reload();
    }, 800);
  };

  const handleCopyEnv = () => {
    navigator.clipboard.writeText(envContent);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-150 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-900 text-white p-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-teal-500/20 rounded-2xl border border-teal-500/30 text-teal-300">
              <Key className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Where to Find & Configure Firebase Keys</h2>
              <p className="text-xs text-slate-300">Step-by-step setup guide for Google OAuth & Phone SMS OTP</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto text-xs text-slate-800 flex-1">
          {successMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 3 Step Guide Cards */}
          <div className="space-y-4">
            <div className="bg-teal-50/70 border border-teal-200 p-4 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-teal-950 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-xs flex items-center justify-center font-bold">1</span>
                  Create a Free Firebase Project
                </span>
                <a
                  href="https://console.firebase.google.com"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-lg flex items-center gap-1.5 text-xs transition"
                >
                  <span>Firebase Console</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <ol className="list-disc list-inside text-slate-700 space-y-1 pl-1 leading-relaxed">
                <li>Go to <strong>Firebase Console</strong> and click <strong>"Add Project"</strong> (name it <code>KritiSphere</code>).</li>
                <li>In Project Overview, click the <strong>Web icon (<code>&lt;/&gt;</code>)</strong> to register a Web App.</li>
                <li>Copy the 6 values inside <code>const firebaseConfig = &#123; ... &#125;</code>.</li>
              </ol>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-2xl space-y-2">
              <span className="font-extrabold text-sm text-amber-950 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                Enable Google & Phone Auth in Firebase
              </span>
              <ul className="list-disc list-inside text-slate-700 space-y-1 pl-1 leading-relaxed">
                <li>In left sidebar: <strong>Build → Authentication → Get Started</strong>.</li>
                <li>Under <strong>Sign-in method</strong> tab:
                  <ul className="pl-5 list-circle space-y-0.5 mt-1 text-slate-600">
                    <li>Click <strong>Google</strong> → toggle <strong>Enable</strong> → Select support email → Save.</li>
                    <li>Click <strong>Phone</strong> → toggle <strong>Enable</strong> → Save.</li>
                  </ul>
                </li>
                <li>Under <strong>Settings → Authorized Domains</strong>: ensure <code>localhost</code> is added.</li>
              </ul>
            </div>
          </div>

          {/* Form to Paste / Save Keys */}
          <form onSubmit={handleSaveRuntimeConfig} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>Paste Your Firebase Keys Here</span>
              </h3>
              <span className="text-[10px] text-slate-500 font-medium">Saves to local configuration</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">API Key (apiKey)</label>
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Auth Domain (authDomain)</label>
                <input
                  type="text"
                  value={authDomain}
                  onChange={(e) => setAuthDomain(e.target.value)}
                  placeholder="kritisphere.firebaseapp.com"
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Project ID (projectId)</label>
                <input
                  type="text"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  placeholder="kritisphere-1234"
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Storage Bucket (storageBucket)</label>
                <input
                  type="text"
                  value={storageBucket}
                  onChange={(e) => setStorageBucket(e.target.value)}
                  placeholder="kritisphere.appspot.com"
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Messaging Sender ID</label>
                <input
                  type="text"
                  value={messagingSenderId}
                  onChange={(e) => setMessagingSenderId(e.target.value)}
                  placeholder="1234567890"
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">App ID (appId)</label>
                <input
                  type="text"
                  value={appId}
                  onChange={(e) => setAppId(e.target.value)}
                  placeholder="1:1234567890:web:abc..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={handleCopyEnv}
                className="w-full sm:w-auto px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedEnv ? 'Copied to Clipboard!' : 'Copy as .env Format'}</span>
              </button>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl transition shadow-md flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Keys & Enable Live Firebase</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
