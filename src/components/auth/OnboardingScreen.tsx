import React, { useState } from 'react';
import { User, UserRole } from '../../types';
import { completeOnboarding } from '../../lib/session';
import { Logo } from '../common/Logo';
import {
  Building2,
  HardHat,
  CheckCircle2,
  ArrowRight,
  Shield,
  Briefcase,
  UserCheck,
  Phone,
  Mail,
  Building,
} from 'lucide-react';

interface OnboardingScreenProps {
  user: User;
  onComplete: (updatedUser: User) => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ user, onComplete }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('CONTRACTOR');
  const [fullName, setFullName] = useState<string>(user.fullName || user.name || '');
  const [companyName, setCompanyName] = useState<string>(user.companyName || '');
  const [email, setEmail] = useState<string>(user.email || '');
  const [phone, setPhone] = useState<string>(user.phone || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updatedUser = completeOnboarding(user.id, {
        fullName: fullName.trim(),
        role: selectedRole,
        companyName: companyName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      onComplete(updatedUser);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to complete account setup.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-3xl bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in duration-200">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800">
          <Logo variant="horizontal" size="md" showTagline={true} />
          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30">
              Account Onboarding
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          <div className="text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              How will you use KritiSphere?
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Select your primary operational role to customize your workspace and dashboard features.
            </p>
          </div>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Contractor Role Card */}
            <div
              onClick={() => setSelectedRole('CONTRACTOR')}
              className={`cursor-pointer rounded-2xl p-5 border-2 transition-all flex flex-col justify-between relative text-left ${
                selectedRole === 'CONTRACTOR'
                  ? 'border-teal-600 bg-teal-50/70 shadow-lg ring-2 ring-teal-600/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-md">
                    <Building2 className="w-6 h-6" />
                  </div>
                  {selectedRole === 'CONTRACTOR' && (
                    <span className="p-1 rounded-full bg-teal-600 text-white">
                      <CheckCircle2 className="w-5 h-5" />
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">Contractor / Business Owner</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Manage construction projects, monitor multiple sites, control costs, and approve material requirements.
                  </p>
                </div>

                <div className="pt-2 space-y-1.5 text-xs text-slate-700 font-medium border-t border-teal-200/60">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>Multi-project budget & overrun monitoring</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>Review, approve, or modify material requests</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>Procurement & dealer decision management</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Site Supervisor Role Card */}
            <div
              onClick={() => setSelectedRole('SUBCONTRACTOR')}
              className={`cursor-pointer rounded-2xl p-5 border-2 transition-all flex flex-col justify-between relative text-left ${
                selectedRole === 'SUBCONTRACTOR'
                  ? 'border-amber-600 bg-amber-50/70 shadow-lg ring-2 ring-amber-600/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md">
                    <HardHat className="w-6 h-6" />
                  </div>
                  {selectedRole === 'SUBCONTRACTOR' && (
                    <span className="p-1 rounded-full bg-amber-500 text-slate-950">
                      <CheckCircle2 className="w-5 h-5" />
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">Site Supervisor</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Manage assigned sites, update material stock, track labour, report progress, and request materials.
                  </p>
                </div>

                <div className="pt-2 space-y-1.5 text-xs text-slate-700 font-medium border-t border-amber-200/60">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Daily site progress & wastage reporting</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Identify shortages & raise material requests</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Verify physical delivery & update site stock</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details Form */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
              <UserCheck className="w-4 h-4 text-teal-600" />
              <span>Complete Profile Information</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Omkar Deshmukh"
                    required
                    className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company / Firm Name (Optional)
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Pune Builders Ltd"
                    className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. omkar@krtisphere.com"
                    className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 99234 55667"
                    className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-slate-900 font-medium"
                  />
                </div>
              </div>
            </div>

            {errorMessage && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                {errorMessage}
              </p>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>Complete Setup & Launch Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
