import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Package,
  Users,
  CheckCircle2,
} from 'lucide-react';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenDailyUpdate: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenDailyUpdate,
}) => {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-2 py-2 flex items-center justify-around text-slate-500 shadow-lg">
      <button
        onClick={() => setActiveTab('dashboard')}
        className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
          activeTab === 'dashboard' ? 'text-sky-600' : 'hover:text-slate-800'
        }`}
      >
        <LayoutDashboard className="w-5 h-5" />
        <span>Dashboard</span>
      </button>

      <button
        onClick={() => setActiveTab('projects')}
        className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
          activeTab === 'projects' ? 'text-sky-600' : 'hover:text-slate-800'
        }`}
      >
        <Building2 className="w-5 h-5" />
        <span>Sites</span>
      </button>

      <button
        onClick={onOpenDailyUpdate}
        className="w-12 h-12 -mt-5 bg-sky-600 rounded-full flex items-center justify-center text-white font-bold shadow-md border-2 border-white active:scale-95 transition-transform"
        title="Submit Daily Log"
      >
        <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
      </button>

      <button
        onClick={() => setActiveTab('materials')}
        className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
          activeTab === 'materials' ? 'text-sky-600' : 'hover:text-slate-800'
        }`}
      >
        <Package className="w-5 h-5" />
        <span>Stock</span>
      </button>

      <button
        onClick={() => setActiveTab('labour')}
        className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
          activeTab === 'labour' ? 'text-sky-600' : 'hover:text-slate-800'
        }`}
      >
        <Users className="w-5 h-5" />
        <span>Labour</span>
      </button>
    </div>
  );
};
