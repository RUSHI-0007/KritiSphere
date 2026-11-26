import React, { useState, useEffect } from 'react';
import { Logo } from '../common/Logo';
import {
  signInWithGoogle,
  sendPhoneOtp,
  verifyPhoneOtp,
  maskPhoneNumber,
} from '../../lib/firebase';
import {
  findOrCreateAuthUser,
  signIn as demoSignIn,
  USERS,
} from '../../lib/session';
import { User } from '../../types';
import { OnboardingScreen } from './OnboardingScreen';
import {
  Building2,
  HardHat,
  Phone,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Lock,
  Smartphone,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

import { FirebaseKeysConfigModal } from './FirebaseKeysConfigModal';
import { isFirebaseConfigured } from '../../lib/firebase';

interface LoginScreenProps {
  onSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  // Main Authentication Tabs: 'GOOGLE_PHONE' | 'DEMO_QUICK'
  const [authMode, setAuthMode] = useState<'GOOGLE_PHONE' | 'DEMO_QUICK'>('GOOGLE_PHONE');
  const [isFirebaseKeysModalOpen, setIsFirebaseKeysModalOpen] = useState<boolean>(false);

  // Phone OTP Flow State
  const [phoneStep, setPhoneStep] = useState<'INPUT_PHONE' | 'ENTER_OTP'>('INPUT_PHONE');
  const [countryCode, setCountryCode] = useState<string>('+91');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(''));
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [resendCountdown, setResendCountdown] = useState<number>(0);
  const [normalizedPhone, setNormalizedPhone] = useState<string>('');

  // UI Loading & Error States
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingText, setLoadingText] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  // Onboarding Intercept State
  const [pendingOnboardingUser, setPendingOnboardingUser] = useState<User | null>(null);

  // Demo PIN Login fallback state
  const [selectedDemoUser, setSelectedDemoUser] = useState<User>(USERS[0]);
  const [pinInput, setPinInput] = useState<string>('');

  // Countdown timer effect for OTP resend
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setInterval(() => {
      setResendCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCountdown]);

  // Handle successful login completion
  const handleAuthSuccess = (user: User) => {
    if (!user.onboardingCompleted) {
      setPendingOnboardingUser(user);
    } else {
      onSuccess();
    }
  };

  // Google OAuth Handler
  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);
    setLoadingText('Connecting to Google Authentication...');

    try {
      const result = await signInWithGoogle();
      setIsLoading(false);

      if (!result.success || !result.user) {
        setErrorMessage(result.error || 'Google Authentication failed.');
        return;
      }

      const { user, isNewUser } = findOrCreateAuthUser({
        provider: 'google',
        providerUid: result.user.uid,
        email: result.user.email,
        emailVerified: true,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      });

      setSuccessMessage('Successfully authenticated with Google!');
      setTimeout(() => {
        handleAuthSuccess(user);
      }, 400);
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err.message || 'An error occurred during Google sign in.');
    }
  };

  const [showDemoOtpFallback, setShowDemoOtpFallback] = useState<boolean>(false);

  const startDemoOtpFlow = (fullPhone: string) => {
    const mockConfirmation = {
      phoneNumber: fullPhone,
      confirm: async (otp: string) => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (!/^\d{6}$/.test(otp)) {
          throw new Error('Invalid OTP format. Enter 6 digits.');
        }
        return {
          user: {
            uid: `phone-demo-${Date.now()}`,
            phoneNumber: fullPhone,
          },
        };
      },
    };
    setConfirmationResult(mockConfirmation);
    setNormalizedPhone(fullPhone);
    setPhoneStep('ENTER_OTP');
    setResendCountdown(30);
    setErrorMessage('');
    setSuccessMessage(`Demo OTP mode activated. Enter any 6-digit code (e.g. 123456) for ${maskPhoneNumber(fullPhone)}`);
  };

  // Send Phone OTP Handler
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setShowDemoOtpFallback(false);

    const cleanNumber = phoneNumber.replace(/[^\d]/g, '');
    if (cleanNumber.length < 7) {
      setErrorMessage('Please enter a valid 10-digit mobile phone number.');
      return;
    }

    const fullNumber = `${countryCode}${cleanNumber}`;
    setIsLoading(true);
    setLoadingText('Sending 6-digit SMS OTP code...');

    try {
      const result = await sendPhoneOtp(fullNumber, 'recaptcha-container');
      setIsLoading(false);

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to send OTP code.');
        setShowDemoOtpFallback(true);
        return;
      }

      setConfirmationResult(result.confirmationResult);
      setNormalizedPhone(result.normalizedPhone || fullNumber);
      setPhoneStep('ENTER_OTP');
      setResendCountdown(30);
      setSuccessMessage(`OTP code dispatched to ${maskPhoneNumber(result.normalizedPhone || fullNumber)}`);
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err.message || 'Failed to request OTP code.');
      setShowDemoOtpFallback(true);
    }
  };

  // OTP Input Change Handler (6 digit boxes)
  const handleOtpDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];

    if (value.length > 1) {
      // Pasted full OTP code
      const pasted = value.slice(0, 6).split('');
      pasted.forEach((char, i) => {
        newDigits[i] = char;
      });
      setOtpDigits(newDigits);
      const nextInput = document.getElementById(`otp-input-5`);
      nextInput?.focus();
      return;
    }

    newDigits[index] = value;
    setOtpDigits(newDigits);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  // Verify Phone OTP Handler
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const otpCode = otpDigits.join('');
    if (otpCode.length < 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    setLoadingText('Verifying OTP code...');

    try {
      const result = await verifyPhoneOtp(confirmationResult, otpCode);
      setIsLoading(false);

      if (!result.success || !result.user) {
        setErrorMessage(result.error || 'Invalid or expired OTP code.');
        return;
      }

      const { user } = findOrCreateAuthUser({
        provider: 'phone',
        providerUid: result.user.uid,
        phone: result.user.phoneNumber || normalizedPhone,
        phoneVerified: true,
      });

      setSuccessMessage('Phone number verified successfully!');
      setTimeout(() => {
        handleAuthSuccess(user);
      }, 400);
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err.message || 'OTP Verification failed.');
    }
  };

  // Quick Demo Persona Login
  const handleDemoSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const res = demoSignIn(selectedDemoUser.id, pinInput || selectedDemoUser.pin);
    if (res.success) {
      onSuccess();
    } else {
      setErrorMessage(res.error || 'Invalid PIN entered.');
    }
  };

  // If new user needs role onboarding, render OnboardingScreen
  if (pendingOnboardingUser) {
    return (
      <OnboardingScreen
        user={pendingOnboardingUser}
        onComplete={() => onSuccess()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Invisible reCAPTCHA container for SMS Auth */}
      <div id="recaptcha-container" />

      {/* Decorative Background Elements */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Authentication Card */}
      <div className="w-full max-w-xl bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden relative z-10 animate-in fade-in zoom-in duration-200">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800">
          <Logo variant="horizontal" size="md" showTagline={true} />
          
          <div className="text-right shrink-0 space-y-1">
            <button
              type="button"
              onClick={() => setIsFirebaseKeysModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 transition cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>{isFirebaseConfigured() ? 'Firebase Live' : '🔑 Get Firebase Keys'}</span>
            </button>
          </div>
        </div>

        {/* Tab Selector: Primary Auth vs Quick Persona */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
          <button
            onClick={() => setAuthMode('GOOGLE_PHONE')}
            className={`flex-1 py-3.5 text-center flex items-center justify-center gap-2 transition-all ${
              authMode === 'GOOGLE_PHONE'
                ? 'bg-white text-teal-700 border-b-2 border-teal-600 font-extrabold shadow-2xs'
                : 'hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Lock className="w-4 h-4 text-teal-600" />
            <span>Google & Phone OTP</span>
          </button>
          
          <button
            onClick={() => setAuthMode('DEMO_QUICK')}
            className={`flex-1 py-3.5 text-center flex items-center justify-center gap-2 transition-all ${
              authMode === 'DEMO_QUICK'
                ? 'bg-white text-amber-700 border-b-2 border-amber-500 font-extrabold shadow-2xs'
                : 'hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Demo Personas (1-Click)</span>
          </button>
        </div>

        {/* Main Content Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Status Notifications */}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium space-y-2 animate-in fade-in duration-150">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-snug">{errorMessage}</div>
              </div>
              {showDemoOtpFallback && (
                <div className="pt-1.5 border-t border-rose-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-rose-700">Testing preview environment?</span>
                  <button
                    type="button"
                    onClick={() => {
                      const fullPhone = countryCode + (phoneNumber.replace(/[^\d]/g, '') || '9876543210');
                      startDemoOtpFlow(fullPhone);
                    }}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Continue with Demo OTP (123456)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-150">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-snug">{successMessage}</div>
            </div>
          )}

          {/* MODE 1: GOOGLE & PHONE OTP AUTHENTICATION */}
          {authMode === 'GOOGLE_PHONE' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Sign in to KritiSphere
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Authenticate securely using Google OAuth or Mobile SMS OTP code.
                </p>
              </div>

              {/* A. Google OAuth Button */}
              <div>
                <button
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm rounded-2xl border-2 border-slate-200 shadow-xs flex items-center justify-center gap-3 transition-all hover:border-slate-300 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
                  <span>Continue with Google</span>
                </button>
              </div>

              {/* Divider */}
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[11px] font-bold text-slate-400 uppercase tracking-widest absolute">
                  OR USE PHONE OTP
                </span>
              </div>

              {/* B. Phone OTP Form */}
              {phoneStep === 'INPUT_PHONE' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Mobile Phone Number *
                    </label>
                    
                    <div className="flex items-center gap-2">
                      {/* Country Code Selector */}
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-3 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      >
                        <option value="+91">🇮🇳 +91 (IN)</option>
                        <option value="+1">🇺🇸 +1 (US)</option>
                        <option value="+44">🇬🇧 +44 (UK)</option>
                        <option value="+971">🇦🇪 +971 (UAE)</option>
                        <option value="+65">🇸🇬 +65 (SG)</option>
                      </select>

                      {/* Phone Input */}
                      <div className="relative flex-1">
                        <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="e.g. 99234 55667"
                          required
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{loadingText || 'Sending OTP...'}</span>
                      </div>
                    ) : (
                      <>
                        <span>Send Verification OTP</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* OTP Verification Step */
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-500 font-medium block">OTP Sent to:</span>
                      <span className="text-sm font-bold text-slate-900 font-mono">
                        {maskPhoneNumber(normalizedPhone)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneStep('INPUT_PHONE');
                        setOtpDigits(Array(6).fill(''));
                        setErrorMessage('');
                      }}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Change Number
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2 text-center">
                      Enter 6-Digit Verification Code
                    </label>

                    {/* 6 Digit OTP Input Boxes */}
                    <div className="flex items-center justify-center gap-2">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          id={`otp-input-${idx}`}
                          type="text"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="w-11 h-13 text-center text-xl font-bold font-mono bg-slate-50 border-2 border-slate-300 rounded-xl focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 text-slate-900"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-500">Didn't receive code?</span>
                    {resendCountdown > 0 ? (
                      <span className="font-mono text-slate-500">Resend in {resendCountdown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="font-bold text-teal-700 hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Resend OTP</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{loadingText || 'Verifying...'}</span>
                      </div>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify OTP & Launch App</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* MODE 2: QUICK DEMO PERSONAS FOR TESTING */}
          {authMode === 'DEMO_QUICK' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Quick Demo Persona Switcher
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  1-Click login to test multi-user collaboration across separate browser tabs.
                </p>
              </div>

              {/* Persona Selector Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {USERS.map((user) => {
                  const isSelected = selectedDemoUser.id === user.id;
                  const isContractor = user.role === 'CONTRACTOR';

                  return (
                    <div
                      key={user.id}
                      onClick={() => {
                        setSelectedDemoUser(user);
                        setPinInput('');
                        setErrorMessage('');
                      }}
                      className={`cursor-pointer rounded-2xl p-4 border-2 transition-all flex flex-col justify-between text-left relative ${
                        isSelected
                          ? isContractor
                            ? 'border-teal-600 bg-teal-50/70 shadow-md ring-2 ring-teal-600/20'
                            : 'border-amber-600 bg-amber-50/70 shadow-md ring-2 ring-amber-600/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-xs"
                          />
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 ${
                              isContractor ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isContractor ? <Building2 className="w-3 h-3" /> : <HardHat className="w-3 h-3" />}
                            {isContractor ? 'Contractor' : 'Supervisor'}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-bold text-xs text-slate-900 leading-tight">
                            {user.name.split(' ')[0]}
                          </h3>
                          <p className="text-[10px] text-slate-500 mt-0.5 font-medium">
                            {isContractor ? 'Business Owner' : user.id === 'user-sub-1' ? 'Kothrud Site' : 'Katraj Site'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
                        <span className="text-slate-500 font-mono">PIN:</span>
                        <span className="font-bold font-mono text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                          {user.pin}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Demo Sign In Action */}
              <form onSubmit={handleDemoSignIn} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Signing in as: <strong className="text-teal-700">{selectedDemoUser.name}</strong>
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Launch Dashboard</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Footer Terms & Security Note */}
          <div className="text-[11px] text-slate-400 text-center border-t border-slate-100 pt-4 space-y-1">
            <button
              type="button"
              onClick={() => setIsFirebaseKeysModalOpen(true)}
              className="text-teal-700 font-bold hover:underline"
            >
              🔑 Need Firebase Keys? View step-by-step setup guide
            </button>
            <p className="text-slate-400 text-[10px]">
              Terms of Service • Privacy Policy • Site Supervisor & Contractor Portals
            </p>
          </div>
        </div>
      </div>

      <FirebaseKeysConfigModal
        isOpen={isFirebaseKeysModalOpen}
        onClose={() => setIsFirebaseKeysModalOpen(false)}
      />
    </div>
  );
};
