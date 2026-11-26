import React, { useState } from 'react';
import { User } from '../../types';
import { linkGoogleToCurrentUser, sendPhoneOtp, verifyPhoneOtp, maskPhoneNumber } from '../../lib/firebase';
import { linkProviderToAccount } from '../../lib/session';
import { X, ShieldCheck, Phone, CheckCircle2, AlertCircle, RefreshCw, Smartphone } from 'lucide-react';

interface AccountLinkingModalProps {
  user: User;
  isOpen: boolean;
  onClose: () => void;
  onUserUpdated: (user: User) => void;
}

export const AccountLinkingModal: React.FC<AccountLinkingModalProps> = ({
  user,
  isOpen,
  onClose,
  onUserUpdated,
}) => {
  const [activeStep, setActiveStep] = useState<'IDLE' | 'PHONE_INPUT' | 'OTP_INPUT'>('IDLE');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [countryCode, setCountryCode] = useState<string>('+91');
  const [otpInput, setOtpInput] = useState<string>('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const linkedProviders = user.linkedProviders || [];
  const isGoogleLinked = linkedProviders.includes('google') || !!user.email;
  const isPhoneLinked = linkedProviders.includes('phone') || !!user.phone;

  const handleLinkGoogle = async () => {
    setIsLoading(true);
    setMessage(null);
    const result = await linkGoogleToCurrentUser();
    setIsLoading(false);
    if (result.success) {
      const updated = linkProviderToAccount(user.id, 'google', { email: result.email });
      onUserUpdated(updated);
      setMessage({ type: 'success', text: `Google account (${result.email}) linked successfully!` });
    } else {
      setMessage({ type: 'error', text: result.error || 'Failed to link Google account.' });
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) {
      setMessage({ type: 'error', text: 'Please enter a valid phone number.' });
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const fullPhone = `${countryCode}${phoneNumber.replace(/[^\d]/g, '')}`;
    const result = await sendPhoneOtp(fullPhone, 'recaptcha-linking-container');
    setIsLoading(false);
    if (result.success) {
      setConfirmationResult(result.confirmationResult);
      setActiveStep('OTP_INPUT');
      setMessage({ type: 'success', text: `OTP sent to ${maskPhoneNumber(fullPhone)}` });
    } else {
      setMessage({ type: 'error', text: result.error || 'Failed to send OTP.' });
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.length < 6) {
      setMessage({ type: 'error', text: 'Enter 6-digit OTP code.' });
      return;
    }
    setIsLoading(true);
    setMessage(null);
    const result = await verifyPhoneOtp(confirmationResult, otpInput);
    setIsLoading(false);
    if (result.success && result.user) {
      const fullPhone = result.user.phoneNumber || `${countryCode}${phoneNumber}`;
      const updated = linkProviderToAccount(user.id, 'phone', { phone: fullPhone });
      onUserUpdated(updated);
      setActiveStep('IDLE');
      setMessage({ type: 'success', text: `Phone number (${fullPhone}) verified and linked!` });
    } else {
      setMessage({ type: 'error', text: result.error || 'Invalid OTP code.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-150">
        <div id="recaptcha-linking-container" />
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-500/20 rounded-xl border border-teal-500/30 text-teal-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Account Security & Linking</h2>
              <p className="text-xs text-slate-300">Link Google & Phone OTP for dual sign-in access</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-slate-900 text-xs">
          {message && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200 font-medium'
                  : 'bg-rose-50 text-rose-900 border-rose-200 font-medium'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Current User Overview */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=250'}
              alt={user.name}
              className="w-10 h-10 rounded-full object-cover border border-slate-300"
            />
            <div>
              <div className="font-bold text-slate-900 text-sm">{user.name}</div>
              <div className="text-[11px] text-slate-500">
                Role: <strong className="text-teal-700">{user.role === 'CONTRACTOR' ? 'Contractor' : 'Site Supervisor'}</strong>
              </div>
            </div>
          </div>

          {/* Provider Linking Status Cards */}
          <div className="space-y-3">
            {/* Google Provider Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="font-bold text-slate-900">Google OAuth Identity</div>
                  <div className="text-[11px] text-slate-500">
                    {user.email ? user.email : 'Not connected'}
                  </div>
                </div>
              </div>

              {isGoogleLinked ? (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Linked</span>
                </span>
              ) : (
                <button
                  onClick={handleLinkGoogle}
                  disabled={isLoading}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs transition"
                >
                  {isLoading ? 'Linking...' : 'Link Google'}
                </button>
              )}
            </div>

            {/* Phone OTP Provider Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center font-bold">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Phone Number SMS OTP</div>
                    <div className="text-[11px] text-slate-500">
                      {user.phone ? maskPhoneNumber(user.phone) : 'Not verified'}
                    </div>
                  </div>
                </div>

                {isPhoneLinked ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified</span>
                  </span>
                ) : (
                  activeStep === 'IDLE' && (
                    <button
                      onClick={() => setActiveStep('PHONE_INPUT')}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-xs transition"
                    >
                      + Link Phone
                    </button>
                  )
                )}
              </div>

              {/* Step: Phone Input */}
              {activeStep === 'PHONE_INPUT' && (
                <form onSubmit={handleSendOtp} className="pt-2 border-t border-slate-100 space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Enter Mobile Phone Number to Verify via SMS OTP
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="bg-slate-50 border border-slate-300 rounded-lg px-2 py-2 text-xs font-semibold"
                    >
                      <option value="+91">🇮🇳 +91</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+971">🇦🇪 +971</option>
                    </select>

                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="e.g. 99234 55667"
                      required
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono font-bold text-slate-900"
                    />

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-xs transition shrink-0"
                    >
                      {isLoading ? 'Sending...' : 'Send OTP'}
                    </button>
                  </div>
                </form>
              )}

              {/* Step: OTP Input */}
              {activeStep === 'OTP_INPUT' && (
                <form onSubmit={handleVerifyOtp} className="pt-2 border-t border-slate-100 space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Enter 6-digit OTP code sent to phone
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="e.g. 123456"
                      required
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-center tracking-widest text-slate-900"
                    />

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition shrink-0"
                    >
                      {isLoading ? 'Verifying...' : 'Verify OTP'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
