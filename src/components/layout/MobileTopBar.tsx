import React from 'react';
import { Logo } from '../common/Logo';
import { useApp } from '../../context/AppContext';
import { Menu, Building2, HardHat, LogOut } from 'lucide-react';

interface MobileTopBarProps {
  onOpenSidebar: () => void;
  pageTitle: string;
}

export const MobileTopBar: React.FC<MobileTopBarProps> = ({ onOpenSidebar, pageTitle }) => {
  const { currentUser, signOut } = useApp();
  const isContractor = currentUser.role === 'CONTRACTOR';

  return (
    <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-2xs">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenSidebar}
          className="p-2 -ml-2 rounded-xl text-slate-700 hover:bg-slate-100 transition shrink-0"
          aria-label="Open Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <Logo variant="mark" size="sm" showTagline={false} />
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold text-slate-900 leading-tight truncate">
              {pageTitle}
            </span>
            <span className="text-[10px] text-teal-700 font-semibold tracking-tight">
              KritiSphere
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
            isContractor
              ? 'bg-teal-100 text-teal-800 border border-teal-200'
              : 'bg-amber-100 text-amber-800 border border-amber-200'
          }`}
        >
          {isContractor ? <Building2 className="w-3 h-3" /> : <HardHat className="w-3 h-3" />}
          <span className="truncate max-w-[80px]">{currentUser.name.split(' ')[0]}</span>
        </span>

        <button
          onClick={signOut}
          title="Sign Out"
          aria-label="Sign Out"
          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
