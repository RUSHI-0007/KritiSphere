import React, { useState, useEffect, useCallback } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { getSession, onSessionChange } from './lib/session';
import { onToast } from './lib/sync';
import { NAV_ITEMS } from './lib/permissions';

// Layout Components
import { Sidebar } from './components/layout/Sidebar';
import { MobileTopBar } from './components/layout/MobileTopBar';
import { CommandPalette } from './components/layout/CommandPalette';
import { LoginScreen } from './components/auth/LoginScreen';
import { VoiceAssistantPanel } from './components/voice/VoiceAssistantPanel';

// Main Views
import { ContractorDashboard } from './components/contractor/ContractorDashboard';
import { SubcontractorDashboard } from './components/subcontractor/SubcontractorDashboard';
import { ProjectList } from './components/modules/ProjectList';
import { MaterialManagement } from './components/modules/MaterialManagement';
import { LabourManagement } from './components/modules/LabourManagement';
import { CostOverrunEngine } from './components/modules/CostOverrunEngine';
import { AuditLogView } from './components/modules/AuditLogView';
import { CashPlanView } from './components/cashflow/CashPlanView';
import { ContractView } from './components/contract/ContractView';
import { ClientRoomView } from './components/client/ClientRoomView';
import { ClientPortalView } from './components/client/ClientPortalView';

// Modals
import { DailyUpdateModal } from './components/subcontractor/DailyUpdateModal';
import { MaterialRequestModal } from './components/subcontractor/MaterialRequestModal';
import { AttendanceModal } from './components/subcontractor/AttendanceModal';
import { ClientRequirementModal } from './components/modules/ClientRequirementModal';
import { AccountLinkingModal } from './components/auth/AccountLinkingModal';

// Icons
import { Mic, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

interface ToastItem {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'warning';
}

const AppContent: React.FC = () => {
  const { currentUser } = useApp();

  // Session check
  const [hasSession, setHasSession] = useState<boolean>(() => {
    return !!getSession();
  });

  // Keep session state reactively synced
  useEffect(() => {
    return onSessionChange((user) => {
      setHasSession(!!user);
    });
  }, []);

  // Hash Routing
  const getInitialHash = () => {
    const hash = window.location.hash;
    return hash && hash.startsWith('#/') ? hash : '#/dashboard';
  };

  const [currentHash, setCurrentHash] = useState<string>(getInitialHash);

  // Sync hash with browser location
  useEffect(() => {
    const handleHashChange = () => {
      const newHash = window.location.hash || '#/dashboard';
      // Role enforcement check: redirect forbidden routes
      if (currentUser.role === 'CLIENT') {
        if (newHash !== '#/client-portal') {
          window.location.hash = '#/client-portal';
          setCurrentHash('#/client-portal');
          return;
        }
      } else if (currentUser.role === 'SUBCONTRACTOR') {
        if (newHash === '#/cost-engine' || newHash === '#/cash-plan' || newHash === '#/contracts' || newHash === '#/client-room') {
          window.location.hash = '#/dashboard';
          setCurrentHash('#/dashboard');
          return;
        }
      }
      setCurrentHash(newHash);
    };

    window.addEventListener('hashchange', handleHashChange);
    // Initial verification
    if (currentUser.role === 'CLIENT' && currentHash !== '#/client-portal') {
      window.location.hash = '#/client-portal';
      setCurrentHash('#/client-portal');
    } else if (currentUser.role === 'SUBCONTRACTOR' && (currentHash === '#/cost-engine' || currentHash === '#/cash-plan' || currentHash === '#/contracts' || currentHash === '#/client-room')) {
      window.location.hash = '#/dashboard';
      setCurrentHash('#/dashboard');
    }

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentUser, currentHash]);

  const navigateTo = useCallback((hash: string) => {
    // Check permission
    if (currentUser.role === 'CLIENT') {
      window.location.hash = '#/client-portal';
      setCurrentHash('#/client-portal');
      return;
    }
    if (currentUser.role === 'SUBCONTRACTOR' && (hash === '#/cost-engine' || hash === '#/cash-plan' || hash === '#/contracts' || hash === '#/client-room')) {
      window.location.hash = '#/dashboard';
      setCurrentHash('#/dashboard');
      return;
    }
    window.location.hash = hash;
    setCurrentHash(hash);
  }, [currentUser]);

  // Mobile and Command Palette UI States
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMobileVoiceOpen, setIsMobileVoiceOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Modals
  const [isDailyUpdateOpen, setIsDailyUpdateOpen] = useState(false);
  const [isMaterialRequestOpen, setIsMaterialRequestOpen] = useState(false);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isClientChangeOpen, setIsClientChangeOpen] = useState(false);
  const [isAccountLinkingOpen, setIsAccountLinkingOpen] = useState(false);

  // Live Toast Notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return onToast((newToast) => {
      setToasts((prev) => [newToast, ...prev]);
      // Auto-dismiss after 4 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 4000);
    });
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Resolve page title for mobile top bar
  const activeNavItem = NAV_ITEMS.find((item) => item.hash === currentHash);
  const pageTitle = activeNavItem ? activeNavItem.label : 'Dashboard';

  if (!hasSession) {
    return <LoginScreen onSuccess={() => setHasSession(true)} />;
  }

  const isSupervisor = currentUser.role === 'SUBCONTRACTOR';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased">
      {/* Toast Notification Container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-2xl shadow-xl border flex items-start gap-3 animate-in slide-in-from-top-2 duration-200 text-xs ${
              toast.type === 'success'
                ? 'bg-emerald-900 text-white border-emerald-700'
                : toast.type === 'warning'
                ? 'bg-amber-900 text-white border-amber-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : toast.type === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 font-medium leading-relaxed">{toast.message}</div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Mobile Top Bar (<1024px) */}
      <MobileTopBar
        onOpenSidebar={() => setIsMobileSidebarOpen(true)}
        pageTitle={pageTitle}
      />

      {/* Desktop 3-Column Shell (>=1024px) */}
      <div className="flex-1 flex w-full">
        {/* Column 1: Left Navigation Sidebar */}
        <Sidebar
          currentHash={currentHash}
          onNavigate={navigateTo}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenAccountLinking={() => setIsAccountLinkingOpen(true)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Center Content Column (Scrollable) */}
        <main
          className={`flex-1 transition-all duration-200 lg:pl-[260px] ${
            isSupervisor ? 'lg:pr-[340px]' : ''
          }`}
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {/* 1. Dashboard */}
            {currentHash === '#/dashboard' && (
              currentUser.role === 'CONTRACTOR' ? (
                <ContractorDashboard
                  onOpenDailyUpdate={() => setIsDailyUpdateOpen(true)}
                  onOpenMaterialRequest={() => setIsMaterialRequestOpen(true)}
                  onOpenClientChange={() => setIsClientChangeOpen(true)}
                  onNavigateToProjects={() => navigateTo('#/projects')}
                  onNavigateToMaterials={() => navigateTo('#/materials')}
                  onNavigateToCostEngine={() => navigateTo('#/cost-engine')}
                />
              ) : (
                <SubcontractorDashboard
                  onOpenDailyUpdate={() => setIsDailyUpdateOpen(true)}
                  onOpenMaterialRequest={() => setIsMaterialRequestOpen(true)}
                  onOpenAttendanceModal={() => setIsAttendanceOpen(true)}
                />
              )
            )}

            {/* 2. Projects & Sites */}
            {currentHash === '#/projects' && (
              <ProjectList onOpenClientChange={() => setIsClientChangeOpen(true)} />
            )}

            {/* 3. Materials Stock */}
            {currentHash === '#/materials' && (
              <MaterialManagement onOpenMaterialRequest={() => setIsMaterialRequestOpen(true)} />
            )}

            {/* 4. Labour & Wages */}
            {currentHash === '#/labour' && (
              <LabourManagement onOpenAttendanceModal={() => setIsAttendanceOpen(true)} />
            )}

            {/* 5. Cost Overrun Engine (Contractor Only) */}
            {currentHash === '#/cost-engine' && currentUser.role === 'CONTRACTOR' && (
              <CostOverrunEngine onOpenClientChange={() => setIsClientChangeOpen(true)} />
            )}

            {/* 5b. Cash Plan (Contractor Only) */}
            {currentHash === '#/cash-plan' && currentUser.role === 'CONTRACTOR' && (
              <CashPlanView />
            )}

            {/* 5c. Contracts & Milestones (Contractor Only) */}
            {currentHash === '#/contracts' && currentUser.role === 'CONTRACTOR' && (
              <ContractView />
            )}

            {/* 5d. Client Room (Contractor Only) */}
            {currentHash === '#/client-room' && currentUser.role === 'CONTRACTOR' && (
              <ClientRoomView />
            )}

            {/* 5e. Client Portal (Client Role) */}
            {(currentHash === '#/client-portal' || currentUser.role === 'CLIENT') && (
              <ClientPortalView />
            )}

            {/* 6. Audit Log */}
            {currentHash === '#/audit-log' && currentUser.role !== 'CLIENT' && <AuditLogView />}
          </div>
        </main>

        {/* Column 3: Voice Assistant Panel (Supervisor Only on Desktop) */}
        {isSupervisor && (
          <aside className="hidden lg:block fixed top-0 bottom-0 right-0 w-[340px] z-20">
            <VoiceAssistantPanel />
          </aside>
        )}
      </div>

      {/* Mobile Floating Mic Action Button (Supervisor Only) */}
      {isSupervisor && (
        <div className="lg:hidden fixed bottom-6 right-6 z-40">
          <button
            onClick={() => setIsMobileVoiceOpen(true)}
            className="w-14 h-14 bg-teal-600 hover:bg-teal-700 text-white rounded-full flex items-center justify-center shadow-2xl active:scale-95 transition cursor-pointer"
            title="Open Site Voice Assistant"
            aria-label="Open Site Voice Assistant"
          >
            <Mic className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Mobile Voice Bottom Sheet Modal (Supervisor Only) */}
      {isSupervisor && isMobileVoiceOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileVoiceOpen(false)}
          />
          <div className="relative w-full z-10 animate-in slide-in-from-bottom duration-200">
            <VoiceAssistantPanel
              isMobileSheet
              onCloseMobile={() => setIsMobileVoiceOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Command Palette Modal */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={navigateTo}
      />

      {/* Operational Modals */}
      <DailyUpdateModal
        isOpen={isDailyUpdateOpen}
        onClose={() => setIsDailyUpdateOpen(false)}
      />

      <MaterialRequestModal
        isOpen={isMaterialRequestOpen}
        onClose={() => setIsMaterialRequestOpen(false)}
      />

      <AttendanceModal
        isOpen={isAttendanceOpen}
        onClose={() => setIsAttendanceOpen(false)}
      />

      <ClientRequirementModal
        isOpen={isClientChangeOpen}
        onClose={() => setIsClientChangeOpen(false)}
      />

      <AccountLinkingModal
        user={currentUser}
        isOpen={isAccountLinkingOpen}
        onClose={() => setIsAccountLinkingOpen(false)}
        onUserUpdated={() => setIsAccountLinkingOpen(false)}
      />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
