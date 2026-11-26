import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { NAV_ITEMS } from '../../lib/permissions';
import {
  Search,
  LayoutDashboard,
  Building2,
  Package,
  Users,
  TrendingUp,
  History,
  RefreshCw,
  Download,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (hash: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onNavigate }) => {
  const { currentUser, switchUser, resetToDemoData, exportDataJson, importDataJson } = useApp();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // toggle if already open or open
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getIcon = (id: string) => {
    switch (id) {
      case 'dashboard': return <LayoutDashboard className="w-4 h-4 text-teal-600" />;
      case 'projects': return <Building2 className="w-4 h-4 text-teal-600" />;
      case 'materials': return <Package className="w-4 h-4 text-teal-600" />;
      case 'labour': return <Users className="w-4 h-4 text-teal-600" />;
      case 'cost-engine': return <TrendingUp className="w-4 h-4 text-rose-600" />;
      case 'audit-log': return <History className="w-4 h-4 text-teal-600" />;
      default: return <LayoutDashboard className="w-4 h-4 text-teal-600" />;
    }
  };

  const filteredNav = NAV_ITEMS.filter((item) => {
    if (!item.allowedRoles.includes(currentUser.role)) return false;
    return item.label.toLowerCase().includes(query.toLowerCase());
  });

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
      onClose();
    } catch (err) {
      alert('Failed to export data: ' + err);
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
          if (content) {
            importDataJson(content);
            onClose();
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input */}
        <div className="relative border-b border-slate-200 p-4 flex items-center gap-3">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or jump to page..."
            autoFocus
            className="w-full text-sm text-slate-900 placeholder-slate-400 bg-transparent focus:outline-none"
          />
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="p-3 max-h-96 overflow-y-auto space-y-4 text-xs">
          {/* Navigation group */}
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 py-1">
              Navigation
            </div>
            <div className="space-y-1">
              {filteredNav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.hash);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-teal-50 text-slate-700 hover:text-teal-900 transition text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    {getIcon(item.id)}
                    <span className="font-semibold text-sm">{item.label}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{item.hash}</span>
                </button>
              ))}
              {filteredNav.length === 0 && (
                <p className="px-3 py-2 text-slate-400 italic">No matching pages found.</p>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 py-1">
              Quick Actions
            </div>
            <div className="space-y-1">
              <button
                onClick={handleExport}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-700 transition cursor-pointer"
              >
                <Download className="w-4 h-4 text-teal-600" />
                <span>Export State to JSON (Backup)</span>
              </button>

              <button
                onClick={handleImport}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-700 transition cursor-pointer"
              >
                <Upload className="w-4 h-4 text-teal-600" />
                <span>Import State from JSON</span>
              </button>

              <button
                onClick={() => {
                  if (confirm('Reset all demo data back to default initial state?')) {
                    resetToDemoData();
                    onClose();
                  }
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-700 transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-rose-600" />
                <span>Reset Demo Seed Data</span>
              </button>
            </div>
          </div>

          {/* Persona Switchers */}
          <div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 px-3 py-1">
              Demo: Switch Persona
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <button
                onClick={() => {
                  switchUser('user-contractor-1');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-100 text-left cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-teal-600 shrink-0" />
                <div>
                  <div className="font-semibold text-xs">Omkar</div>
                  <div className="text-[10px] text-slate-400">Contractor</div>
                </div>
              </button>

              <button
                onClick={() => {
                  switchUser('user-sub-1');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-100 text-left cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <div className="font-semibold text-xs">Rushi Khalate</div>
                  <div className="text-[10px] text-slate-400">Site Supervisor (Kothrud)</div>
                </div>
              </button>

              <button
                onClick={() => {
                  switchUser('user-sub-2');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-100 text-left cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <div className="font-semibold text-xs">Padmakar</div>
                  <div className="text-[10px] text-slate-400">Site Supervisor (Katraj)</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Navigate with mouse or Esc to close</span>
          <span className="font-mono">⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};
