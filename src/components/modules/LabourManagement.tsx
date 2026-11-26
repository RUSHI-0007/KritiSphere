import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { workersFor, sitesFor } from '../../lib/permissions';
import { Users, Clock } from 'lucide-react';

interface LabourManagementProps {
  onOpenAttendanceModal: () => void;
}

export const LabourManagement: React.FC<LabourManagementProps> = ({ onOpenAttendanceModal }) => {
  const { labourWorkers, attendanceRecords, sites, currentUser } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'attendance' | 'directory'>('attendance');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');

  const isContractor = currentUser.role === 'CONTRACTOR';

  // Scope workers and sites
  const scopedWorkers = workersFor(currentUser, labourWorkers, sites);
  const mySites = sitesFor(currentUser, sites);
  const mySiteIds = new Set(mySites.map((s) => s.id));

  const scopedAttendance = isContractor
    ? attendanceRecords
    : attendanceRecords.filter((a) => mySiteIds.has(a.siteId));

  const filteredWorkers = scopedWorkers.filter(
    (w) => selectedCategoryFilter === 'ALL' || w.category === selectedCategoryFilter
  );

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" />
            <span>
              {isContractor
                ? 'Labour Roster, Attendance & Overtime Wages'
                : 'Site Labour Attendance & Daily Roster'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isContractor
              ? 'Category-wise worker rosters, daily check-in/out, overtime wage calculations, & bonus logs'
              : 'Record worker attendance, monitor check-in times, and track site labour strength'}
          </p>
        </div>

        <button
          onClick={onOpenAttendanceModal}
          className="btn-primary py-2 px-3 text-xs"
        >
          <Clock className="w-4 h-4" />
          <span>+ Record Attendance</span>
        </button>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('attendance')}
            className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
              activeSubTab === 'attendance'
                ? 'bg-teal-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Today's Attendance Sheet ({scopedAttendance.length})
          </button>
          <button
            onClick={() => setActiveSubTab('directory')}
            className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
              activeSubTab === 'directory'
                ? 'bg-teal-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Worker Directory ({scopedWorkers.length})
          </button>
        </div>

        <select
          value={selectedCategoryFilter}
          onChange={(e) => setSelectedCategoryFilter(e.target.value)}
          className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-teal-500"
        >
          <option value="ALL">All Categories</option>
          <option value="Mason">Masons</option>
          <option value="General Labour">General Labourers</option>
          <option value="Steel Fixer">Steel Fixers</option>
          <option value="Plumber">Plumbers</option>
          <option value="Tile Worker">Tile Workers</option>
        </select>
      </div>

      {/* Attendance Sheet */}
      {activeSubTab === 'attendance' && (
        <>
          {/* Desktop Table View */}
          <div className="hidden sm:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs table-clean">
                <thead>
                  <tr>
                    <th>Worker Name & Category</th>
                    <th>Site Location</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Check-In / Out</th>
                    <th className="text-center">Regular Hrs</th>
                    <th className="text-center text-teal-700">Overtime</th>
                    {isContractor && <th className="text-center text-emerald-700">Bonus</th>}
                    {isContractor && <th className="text-right text-teal-900 font-bold">Total Wage</th>}
                    <th className="text-right">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scopedAttendance.map((att) => {
                    const workerObj = labourWorkers.find((w) => w.id === att.workerId);
                    const siteObj = sites.find((s) => s.id === att.siteId);
                    const dailyWageRate = workerObj?.dailyWage || 800;
                    const otRate = workerObj?.overtimeRate || 150;

                    const regCost = att.status === 'Present' ? dailyWageRate : att.status === 'Half Day' ? dailyWageRate / 2 : 0;
                    const otCost = att.overtimeHours * otRate;
                    const totalPayable = Math.round(regCost + otCost + att.bonus);

                    return (
                      <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900 text-sm">{att.workerName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {att.category}
                            {isContractor && ` • Base: ₹${dailyWageRate}/day`}
                          </div>
                        </td>

                        <td className="p-3.5 text-slate-700">{siteObj?.name || 'Site'}</td>

                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              att.status === 'Present'
                                ? 'bg-emerald-100 text-emerald-800'
                                : att.status === 'Absent'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {att.status}
                          </span>
                        </td>

                        <td className="p-3.5 text-center font-mono text-[11px] text-slate-700">
                          {att.checkIn ? `${att.checkIn} - ${att.checkOut}` : '-'}
                        </td>

                        <td className="p-3.5 text-center font-mono">{att.regularHours} hrs</td>

                        <td className="p-3.5 text-center font-mono font-bold text-teal-700">
                          {att.overtimeHours > 0
                            ? isContractor
                              ? `${att.overtimeHours} hrs (+₹${otCost})`
                              : `${att.overtimeHours} hrs`
                            : '-'}
                        </td>

                        {isContractor && (
                          <td className="p-3.5 text-center font-mono text-emerald-700">
                            {att.bonus > 0 ? `+₹${att.bonus}` : '-'}
                          </td>
                        )}

                        {isContractor && (
                          <td className="p-3.5 text-right font-mono font-bold text-sm text-teal-900">
                            ₹{totalPayable}
                          </td>
                        )}

                        <td className="p-3.5 text-right text-[11px] text-slate-500">
                          <div>{att.recordedBy}</div>
                          <div className="text-[9px] text-slate-400 font-mono">{att.date}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View (<640px) */}
          <div className="sm:hidden space-y-3">
            {scopedAttendance.map((att) => {
              const workerObj = labourWorkers.find((w) => w.id === att.workerId);
              const siteObj = sites.find((s) => s.id === att.siteId);
              const dailyWageRate = workerObj?.dailyWage || 800;
              const otRate = workerObj?.overtimeRate || 150;

              const regCost = att.status === 'Present' ? dailyWageRate : att.status === 'Half Day' ? dailyWageRate / 2 : 0;
              const otCost = att.overtimeHours * otRate;
              const totalPayable = Math.round(regCost + otCost + att.bonus);

              return (
                <div key={att.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-2xs text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{att.workerName}</h3>
                      <p className="text-[10px] text-slate-500 font-mono">{att.category} • {siteObj?.name}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        att.status === 'Present'
                          ? 'bg-emerald-100 text-emerald-800'
                          : att.status === 'Absent'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {att.status}
                    </span>
                  </div>

                  <div className={`grid ${isContractor ? 'grid-cols-3' : 'grid-cols-2'} gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200 text-center`}>
                    <div>
                      <span className="text-[9px] text-slate-400 block">Reg Hrs</span>
                      <span className="font-bold text-slate-800">{att.regularHours}h</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 block">OT Hrs</span>
                      <span className="font-bold text-teal-700">{att.overtimeHours}h</span>
                    </div>
                    {isContractor && (
                      <div>
                        <span className="text-[9px] text-slate-400 block">Total Wage</span>
                        <span className="font-bold text-emerald-700">₹{totalPayable}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Timing: {att.checkIn ? `${att.checkIn}-${att.checkOut}` : 'N/A'}</span>
                    <span>By: {att.recordedBy}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Directory Tab */}
      {activeSubTab === 'directory' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkers.map((w) => {
            const siteObj = sites.find((s) => s.id === w.siteId);

            return (
              <div key={w.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{w.name}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                      {w.category}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">{w.phone}</span>
                </div>

                {isContractor ? (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Daily Wage</span>
                      <span className="font-bold text-emerald-700">₹{w.dailyWage} / day</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Overtime Rate</span>
                      <span className="font-bold text-teal-700">₹{w.overtimeRate} / hr</span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                    <span className="text-[10px] text-slate-500 block">Assigned Site Trade</span>
                    <span className="font-bold text-slate-800">{w.category} • On-site</span>
                  </div>
                )}

                <div className="text-xs text-slate-600 flex items-center justify-between pt-1">
                  <span>Site: <strong className="text-slate-800">{siteObj?.name || 'Site'}</strong></span>
                  {isContractor && (
                    <span className="font-semibold text-slate-500">{w.paymentType} Payment</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
