import React, { useState } from 'react';
import { useApp, USERS } from '../../context/AppContext';
import { Logo } from '../common/Logo';
import {
  Building2,
  HardHat,
  LayoutDashboard,
  Package,
  Users,
  History,
  TrendingUp,
  RefreshCw,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenDailyUpdate: () => void;
  onOpenMaterialRequest: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenDailyUpdate,
  onOpenMaterialRequest,
}) => {
  const { currentUser, setCurrentUser, materialRequests, alerts, resetToDemoData } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingRequestsCount = materialRequests.filter(
    (r) => r.status.toLowerCase() === 'requested'
  ).length;
  const criticalAlertsCount = alerts.filter((a) => a.severity === 'RED').length;

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Banner / Role Switcher Bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-3 sm:px-6 py-1.5 text-xs flex items-center justify-between gap-2 overflow-x-auto text-slate-100">
        <div className="flex items-center gap-2 font-medium shrink-0">
          <span className="inline-block w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="font-bold text-white text-[11px] sm:text-xs">KritiSphere Live Operations</span>
          <span className="text-slate-400 font-normal hidden sm:inline">• Real-Time Construction System</span>
        </div>

        {/* Role Persona Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-slate-400 text-[11px] font-medium hidden sm:inline">Active Persona:</span>
          <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
            {USERS.map((user) => {
              const isSelected = currentUser.id === user.id;
              return (
                <button
                  key={user.id}
                  onClick={() => setCurrentUser(user)}
                  className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? user.role === 'CONTRACTOR'
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-amber-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {user.role === 'CONTRACTOR' ? (
                    <Building2 className="w-3.5 h-3.5" />
                  ) : (
                    <HardHat className="w-3.5 h-3.5" />
                  )}
                  <span>{user.name.split(' ')[0]}</span>
                  <span className="text-[9px] opacity-80 font-normal">
                    ({user.role === 'CONTRACTOR' ? 'Contractor' : 'Site Supervisor'})
                  </span>
                </button>
              );
            })}
          </div>

          <button
            onClick={resetToDemoData}
            className="p-1 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded border border-transparent transition-colors"
            title="Reset Demo Data"
            aria-label="Reset Demo Data"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Official Logo */}
          <div className="cursor-pointer py-1" onClick={() => handleTabClick('dashboard')}>
            <Logo size="md" showTagline={true} />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => handleTabClick('dashboard')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                activeTab === 'dashboard'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-teal-600" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => handleTabClick('projects')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                activeTab === 'projects'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-4 h-4 text-teal-600" />
              <span>Projects & Sites</span>
            </button>

            <button
              onClick={() => handleTabClick('materials')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 relative ${
                activeTab === 'materials'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Package className="w-4 h-4 text-teal-600" />
              <span>Materials Stock</span>
              {pendingRequestsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                  {pendingRequestsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => handleTabClick('labour')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                activeTab === 'labour'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4 text-teal-600" />
              <span>Labour & Wages</span>
            </button>

            <button
              onClick={() => handleTabClick('cost-engine')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 relative ${
                activeTab === 'cost-engine'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-teal-600" />
              <span>Cost Overruns</span>
              {criticalAlertsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5 animate-ping" />
              )}
            </button>

            <button
              onClick={() => handleTabClick('audit-log')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${
                activeTab === 'audit-log'
                  ? 'bg-teal-50 text-teal-800 border border-teal-200/80 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <History className="w-4 h-4 text-teal-600" />
              <span>Audit Log</span>
            </button>
          </nav>

          {/* Action & Hamburger Button */}
          <div className="flex items-center gap-2">
            {currentUser.role === 'SUBCONTRACTOR' ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenDailyUpdate}
                  className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  <span className="hidden sm:inline">Daily Log</span>
                </button>
                <button
                  onClick={onOpenMaterialRequest}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Package className="w-4 h-4" />
                  <span className="hidden sm:inline">+ Raise Material Request</span>
                  <span className="sm:hidden">+ Request</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setActiveTab('materials')}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm rounded-xl border border-slate-200 flex items-center gap-1.5 transition-colors relative"
              >
                <Package className="w-4 h-4 text-amber-600" />
                <span className="hidden sm:inline">Review Requests</span>
                <span className="sm:hidden">Requests</span>
                {pendingRequestsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-slate-200"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1 text-xs font-semibold border-t border-slate-100 shadow-md">
          <button
            onClick={() => handleTabClick('dashboard')}
            className={`w-full px-3 py-2.5 rounded-lg text-left flex items-center gap-2.5 ${
              activeTab === 'dashboard' ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-teal-600" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => handleTabClick('projects')}
            className={`w-full px-3 py-2.5 rounded-l items-center gap-2.5 ${
              activeTab === 'projects' ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-4 h-4 text-teal-600" />
            <span>Projects & Sites</span>
          </button>

          <button
            onClick={() => handleTabClick('materials')}
            className={`w-full px-3 py-2.5 rounded-lg text-left flex items-center justify-between ${
              activeTab === 'materials' ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Package className="w-4 h-4 text-teal-600" />
              <span>Materials Stock</span>
            </div>
            {pendingRequestsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                {pendingRequestsCount} Pending
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabClick('labour')}
            className={`w-full px-3 py-2.5 rounded-lg text-left flex items-center gap-2.5 ${
              activeTab === 'labour' ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4 text-teal-600" />
            <span>Labour & Wages</span>
          </button>

          <button
            onClick={() => handleTabClick('cost-engine')}
            className={`w-full px-3 py-2.5 rounded-lg text-left flex items-center gap-2.5 ${
              activeTab === 'cost-engine' ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-teal-600" />
            <span>Cost Overruns</span>
          </button>

          <button
            onClick={() => handleTabClick('audit-log')}
            className={`w-full px-3 py-2.5 rounded-lg text-left flex items-center gap-2.5 ${
              activeTab === 'audit-log' ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <History className="w-4 h-4 text-teal-600" />
            <span>Audit Log</span>
          </button>
        </div>
      )}
    </header>
  );
};
