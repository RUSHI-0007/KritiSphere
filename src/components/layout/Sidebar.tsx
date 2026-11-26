import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { NAV_ITEMS } from '../../lib/permissions';
import { Logo } from '../common/Logo';
import { load, save } from '../../lib/storage';
import {
  LayoutDashboard,
  Building2,
  Package,
  Users,
  TrendingUp,
  History,
  ChevronLeft,
  ChevronRight,
  Search,
  LogOut,
  ShieldCheck,
  RefreshCw,
  Download,
  Upload,
  UserCheck,
  Radio,
  X,
  Info,
  Wallet,
  FileText,
  MessageSquare,
  Home,
} from 'lucide-react';

interface SidebarProps {
  currentHash: string;
  onNavigate: (hash: string) => void;
  onOpenCommandPalette: () => void;
  onOpenAccountLinking?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentHash,
  onNavigate,
  onOpenCommandPalette,
  onOpenAccountLinking,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const {
    currentUser,
    switchUser,
    signOut,
    backendType,
    pendingOutboxCount,
    flushOutboxNow,
    materialRequests,
    alerts,
    resetToDemoData,
    exportDataJson,
    importDataJson,
  } = useApp();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    return load<boolean>('sidebar_collapsed', false);
  });

  const [showSwitchMenu, setShowSwitchMenu] = useState(false);
  const [showSyncTooltip, setShowSyncTooltip] = useState(false);

  useEffect(() => {
    save('sidebar_collapsed', isCollapsed);
  }, [isCollapsed]);

  // Handle escape on mobile
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen && onCloseMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const pendingRequestsCount = materialRequests.filter(
    (r) => r.status === 'Pending Review' || r.status === 'Requested'
  ).length;

  const criticalAlertsCount = alerts.filter((a) => a.severity === 'RED').length;

  const getNavIcon = (id: string, active: boolean) => {
    const colorClass = active ? 'text-white' : 'text-slate-500 group-hover:text-teal-700';
    switch (id) {
      case 'dashboard': return <LayoutDashboard className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'projects': return <Building2 className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'materials': return <Package className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'labour': return <Users className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'cost-engine': return <TrendingUp className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'cash-plan': return <Wallet className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'contracts': return <FileText className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'client-room': return <MessageSquare className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'client-portal': return <Home className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      case 'audit-log': return <History className={`w-5 h-5 shrink-0 ${colorClass}`} />;
      default: return <LayoutDashboard className={`w-5 h-5 shrink-0 ${colorClass}`} />;
    }
  };

  const handleExport = () => {
    try {
      const data = exportDataJson();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kritisphere_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Export failed: ' + e);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          if (content) importDataJson(content);
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const filteredNavItems = NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(currentUser.role)
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 select-none text-slate-800">
      {/* 1. Header: Logo + Collapse Button */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between min-h-[70px]">
        {!isCollapsed ? (
          <div className="flex items-center gap-2">
            <Logo variant="horizontal" size="sm" showTagline={false} />
          </div>
        ) : (
          <div className="mx-auto">
            <Logo variant="mark" size="sm" showTagline={false} />
          </div>
        )}

        {/* Desktop Collapse Toggle */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Mobile Close Button */}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Backend & Offline Outbox Status */}
      {!isCollapsed ? (
        <div className="px-3 pt-3">
          <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendType === 'supabase' ? 'bg-emerald-500 animate-pulse' : 'bg-teal-500'
                }`}
              />
              {backendType === 'supabase' ? 'Supabase Cloud' : 'Local Demo Mode'}
            </span>
            {pendingOutboxCount > 0 ? (
              <button
                onClick={flushOutboxNow}
                className="px-2 py-0.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-800 font-semibold text-[10px] flex items-center gap-1 transition"
                title="Click to sync offline actions"
              >
                <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                {pendingOutboxCount} queued
              </button>
            ) : (
              <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                Live
              </span>
            )}
          </div>
        </div>
      ) : pendingOutboxCount > 0 ? (
        <div className="p-2 flex justify-center">
          <button
            onClick={flushOutboxNow}
            title={`${pendingOutboxCount} offline actions pending. Click to sync.`}
            className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-[10px] font-bold"
          >
            {pendingOutboxCount}
          </button>
        </div>
      ) : null}

      {/* 2. Search / Command Palette Hint */}
      {!isCollapsed ? (
        <div className="p-3">
          <button
            onClick={onOpenCommandPalette}
            className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500 hover:text-slate-800 transition"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>Search pages...</span>
            </span>
            <kbd className="font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs">
              ⌘K
            </kbd>
          </button>
        </div>
      ) : (
        <div className="p-2 flex justify-center">
          <button
            onClick={onOpenCommandPalette}
            title="Search (⌘K)"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* 3. Navigation Links */}
      <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const isActive = currentHash === item.hash;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.hash);
                if (onCloseMobile) onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              title={isCollapsed ? item.label : undefined}
              className={`group w-full flex items-center rounded-xl transition-all font-medium text-xs sm:text-sm cursor-pointer ${
                isCollapsed ? 'justify-center p-3' : 'justify-between px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-teal-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:bg-teal-50 hover:text-teal-900'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {getNavIcon(item.id, isActive)}
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </div>

              {/* Badges */}
              {!isCollapsed && item.id === 'materials' && pendingRequestsCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                    isActive ? 'bg-white text-teal-800' : 'bg-teal-100 text-teal-800'
                  }`}
                >
                  {pendingRequestsCount}
                </span>
              )}

              {!isCollapsed && item.id === 'cost-engine' && criticalAlertsCount > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>

      {/* 4. Footer Section */}
      <div className="border-t border-slate-200 p-3 space-y-3 bg-slate-50/50">
        {/* User Persona Card */}
        {!isCollapsed ? (
          <div className="space-y-2">
            <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {currentUser.role === 'CONTRACTOR' ? 'Contractor' : 'Site Supervisor'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {onOpenAccountLinking && (
                  <button
                    onClick={onOpenAccountLinking}
                    title="Account Security & Identity Linking"
                    aria-label="Account Security & Identity Linking"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-teal-700 hover:bg-teal-50 transition cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                  </button>
                )}

                <button
                  onClick={() => {
                    signOut();
                    if (onCloseMobile) onCloseMobile();
                  }}
                  title="Sign Out from KritiSphere"
                  aria-label="Sign Out from KritiSphere"
                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border border-rose-200 transition-all active:scale-95 cursor-pointer flex items-center justify-center shrink-0 shadow-2xs"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Explicit Sign Out Button */}
            <button
              onClick={() => {
                signOut();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-full py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200/80 transition shadow-2xs flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={() => {
                signOut();
                if (onCloseMobile) onCloseMobile();
              }}
              title={`Sign Out (${currentUser.name})`}
              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Quick Demo Switcher & Utilities */}
        {!isCollapsed && (
          <div className="space-y-1.5 text-xs text-slate-600">
            {/* Demo: Switch User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowSwitchMenu(!showSwitchMenu)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-200/60 text-[11px] font-semibold text-slate-700 transition"
              >
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-teal-600" />
                  <span>Demo: switch user</span>
                </span>
                <span className="text-[10px] text-teal-700 bg-teal-50 px-1 rounded border border-teal-200">
                  Quick
                </span>
              </button>

              {showSwitchMenu && (
                <div className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 space-y-1 z-30">
                  <button
                    onClick={() => { switchUser('user-contractor-1'); setShowSwitchMenu(false); }}
                    className="w-full text-left px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-900">Omkar (Contractor)</span>
                    <span className="text-[10px] text-slate-400">Owner</span>
                  </button>
                  <button
                    onClick={() => { switchUser('user-sub-1'); setShowSwitchMenu(false); }}
                    className="w-full text-left px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-900">Rushi (Supervisor)</span>
                    <span className="text-[10px] text-slate-400">Kothrud A1</span>
                  </button>
                  <button
                    onClick={() => { switchUser('user-sub-2'); setShowSwitchMenu(false); }}
                    className="w-full text-left px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-900">Padmakar (Supervisor)</span>
                    <span className="text-[10px] text-slate-400">Katraj B1</span>
                  </button>
                  <div className="pt-1 border-t border-slate-100">
                    <button
                      onClick={() => {
                        signOut();
                        setShowSwitchMenu(false);
                        if (onCloseMobile) onCloseMobile();
                      }}
                      className="w-full text-left px-2 py-1.5 text-xs rounded-lg hover:bg-rose-50 text-rose-700 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-600" />
                      <span>Sign Out completely</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Reset & Export / Import */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[11px]">
              <button
                onClick={() => {
                  if (confirm('Reset all demo state to original seed data?')) {
                    resetToDemoData();
                  }
                }}
                className="text-slate-500 hover:text-rose-600 flex items-center gap-1 transition"
                title="Reset Demo Data"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset Demo</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExport}
                  className="text-slate-500 hover:text-teal-700 flex items-center gap-0.5 transition"
                  title="Export JSON"
                >
                  <Download className="w-3 h-3" />
                  <span>Export</span>
                </button>
                <span className="text-slate-300">•</span>
                <button
                  onClick={handleImport}
                  className="text-slate-500 hover:text-teal-700 flex items-center gap-0.5 transition"
                  title="Import JSON"
                >
                  <Upload className="w-3 h-3" />
                  <span>Import</span>
                </button>
              </div>
            </div>

            {/* Live Sync Indicator */}
            <div className="relative pt-2 border-t border-slate-200/60">
              <div
                className="flex items-center justify-between text-[10px] text-slate-500 cursor-help"
                onMouseEnter={() => setShowSyncTooltip(true)}
                onMouseLeave={() => setShowSyncTooltip(false)}
                onClick={() => setShowSyncTooltip(!showSyncTooltip)}
              >
                <span className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span className="font-medium text-slate-700">Live sync</span>
                  <span className="text-slate-400">(this device only)</span>
                </span>
                <Info className="w-3 h-3 text-slate-400" />
              </div>

              {showSyncTooltip && (
                <div className="absolute bottom-full left-0 right-0 mb-1 p-2.5 bg-slate-900 text-white text-[10px] rounded-xl shadow-xl z-30 leading-relaxed">
                  Real-time synchronization across browser tabs via BroadcastChannel & storage events. No server required.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 bottom-0 left-0 z-30 transition-all duration-200 ease-in-out ${
          isCollapsed ? 'w-16' : 'w-[260px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer with Backdrop */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          {/* Drawer container */}
          <div className="relative w-[280px] max-w-[85vw] h-full shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
