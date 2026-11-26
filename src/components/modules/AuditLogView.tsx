import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { logsFor } from '../../lib/permissions';
import { History, Search, HardHat, Building2, Mic } from 'lucide-react';

export const AuditLogView: React.FC = () => {
  const { activityLogs, currentUser } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const isContractor = currentUser.role === 'CONTRACTOR';
  const scopedLogs = logsFor(currentUser, activityLogs);

  const filteredLogs = scopedLogs.filter(
    (log) =>
      log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-teal-600" />
            <span>
              {isContractor ? 'Complete Audit Trail & Operations Log' : 'My Site Activity Log'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isContractor
              ? 'Complete timestamped accountability log tracking *who* submitted or updated every site record'
              : `Your personalized audit trail recording actions logged by ${currentUser.name}`}
          </p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search action or details..."
            className="w-full sm:w-auto bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden sm:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs table-clean">
            <thead>
              <tr>
                <th>User & Role</th>
                <th>Action Executed</th>
                <th>Action Details</th>
                <th>Site / Project</th>
                <th className="text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => {
                const isVoice = log.action.includes('Voice') || log.details.includes('[Voice Log:');
                return (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                            log.userRole === 'CONTRACTOR'
                              ? 'bg-teal-100 text-teal-800 border border-teal-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {log.userRole === 'CONTRACTOR' ? (
                            <Building2 className="w-3.5 h-3.5" />
                          ) : (
                            <HardHat className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{log.userName}</div>
                          <span className="text-[10px] text-slate-500 font-mono">({log.userRole})</span>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      {isVoice ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                          <Mic className="w-3 h-3 text-emerald-700" />
                          <span>{log.action}</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                          {log.action}
                        </span>
                      )}
                    </td>

                    <td className="p-3.5 text-slate-700 max-w-md">
                      <p className="leading-relaxed">{log.details}</p>
                    </td>

                    <td className="p-3.5 text-slate-500 text-[11px]">
                      {log.siteName || log.projectName || 'System wide'}
                    </td>

                    <td className="p-3.5 text-right font-mono text-slate-500 text-[11px]">
                      {log.timestamp}
                    </td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 italic">
                    No activity logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View (<640px) */}
      <div className="sm:hidden space-y-3">
        {filteredLogs.map((log) => {
          const isVoice = log.action.includes('Voice') || log.details.includes('[Voice Log:');
          return (
            <div key={log.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{log.userName}</span>
                  <span className="text-[10px] font-mono text-slate-500">({log.userRole})</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">{log.timestamp}</span>
              </div>

              {isVoice ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <Mic className="w-3 h-3 text-emerald-700" />
                  <span>{log.action}</span>
                </span>
              ) : (
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                  {log.action}
                </span>
              )}

              <p className="text-slate-700 leading-relaxed text-xs">{log.details}</p>

              {log.siteName && (
                <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                  Site: {log.siteName}
                </div>
              )}
            </div>
          );
        })}
        {filteredLogs.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-slate-400 italic text-xs">
            No activity logs found.
          </div>
        )}
      </div>
    </div>
  );
};
