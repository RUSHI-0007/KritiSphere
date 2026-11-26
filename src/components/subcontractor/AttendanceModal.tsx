import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { workersFor, sitesFor } from '../../lib/permissions';
import { X, Clock, Plus } from 'lucide-react';
import { AttendanceStatus } from '../../types';

interface AttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AttendanceModal: React.FC<AttendanceModalProps> = ({ isOpen, onClose }) => {
  const { labourWorkers, sites, currentUser, recordAttendance, addLabourWorker } = useApp();

  const isContractor = currentUser.role === 'CONTRACTOR';
  const scopedWorkers = workersFor(currentUser, labourWorkers, sites);
  const mySites = sitesFor(currentUser, sites);

  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(scopedWorkers[0]?.id || labourWorkers[0]?.id || '');
  const [status, setStatus] = useState<AttendanceStatus>('Present');
  const [checkIn] = useState<string>('08:30 AM');
  const [checkOut] = useState<string>('07:30 PM');
  const [overtimeHours, setOvertimeHours] = useState<number>(2);
  const [bonus, setBonus] = useState<number>(0);
  const [notes, setNotes] = useState<string>('On-site work completed');

  const [isAddingNewWorker, setIsAddingNewWorker] = useState<boolean>(false);
  const [newWorkerName, setNewWorkerName] = useState<string>('');
  const [newWorkerCategory, setNewWorkerCategory] = useState<any>('Mason');
  const [newWorkerDailyWage, setNewWorkerDailyWage] = useState<number>(850);
  const [newWorkerOTRate, setNewWorkerOTRate] = useState<number>(160);

  if (!isOpen) return null;

  const selectedWorker = labourWorkers.find((w) => w.id === selectedWorkerId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let workerIdToRecord = selectedWorkerId;

    if (isAddingNewWorker) {
      if (!newWorkerName.trim()) {
        alert('Please enter worker name');
        return;
      }
      addLabourWorker({
        name: newWorkerName,
        category: newWorkerCategory,
        phone: '+91 98000 00000',
        siteId: mySites[0]?.id || sites[0]?.id || 'site-101',
        dailyWage: newWorkerDailyWage,
        overtimeRate: newWorkerOTRate,
        paymentType: 'Daily',
      });
      workerIdToRecord = `lab-${Date.now()}`;
    }

    const workerObj = isAddingNewWorker
      ? { name: newWorkerName, category: newWorkerCategory, siteId: mySites[0]?.id || sites[0]?.id || 'site-101' }
      : selectedWorker;

    if (!workerObj) return;

    recordAttendance({
      date: new Date().toISOString().split('T')[0],
      workerId: workerIdToRecord,
      workerName: workerObj.name,
      category: workerObj.category,
      siteId: workerObj.siteId,
      status,
      checkIn: status === 'Present' || status === 'Half Day' ? checkIn : undefined,
      checkOut: status === 'Present' || status === 'Half Day' ? checkOut : undefined,
      regularHours: status === 'Present' ? 8 : status === 'Half Day' ? 4 : 0,
      overtimeHours: status === 'Present' ? overtimeHours : 0,
      bonus: isContractor ? bonus : 0,
      notes,
      recordedBy: currentUser.name,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-teal-50 border-b border-teal-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">Labour Attendance & Overtime</h2>
              <p className="text-xs text-slate-600">
                {isContractor
                  ? 'Record check-in, overtime, & bonus for wage calculations'
                  : 'Record daily shift attendance for assigned site workers'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700">
              {isAddingNewWorker ? 'Register New Worker' : 'Select Worker'}
            </span>
            <button
              type="button"
              onClick={() => setIsAddingNewWorker(!isAddingNewWorker)}
              className="text-teal-700 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingNewWorker ? 'Choose Existing' : '+ Register New Worker'}</span>
            </button>
          </div>

          {!isAddingNewWorker ? (
            <div>
              <select
                value={selectedWorkerId}
                onChange={(e) => setSelectedWorkerId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium focus:outline-none focus:border-teal-500"
              >
                {scopedWorkers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.category}) {isContractor && `• ₹${w.dailyWage}/day`}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Worker Full Name *</label>
                <input
                  type="text"
                  value={newWorkerName}
                  onChange={(e) => setNewWorkerName(e.target.value)}
                  placeholder="e.g. Subhash More"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-slate-900 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className={`grid ${isContractor ? 'grid-cols-3' : 'grid-cols-1'} gap-2`}>
                <div>
                  <label className="block text-slate-500 mb-0.5">Category</label>
                  <select
                    value={newWorkerCategory}
                    onChange={(e) => setNewWorkerCategory(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl py-1.5 px-2 text-slate-900"
                  >
                    <option value="Mason">Mason</option>
                    <option value="Carpenter">Carpenter</option>
                    <option value="General Labour">General Labour</option>
                    <option value="Steel Fixer">Steel Fixer</option>
                    <option value="Plumber">Plumber</option>
                  </select>
                </div>
                {isContractor && (
                  <div>
                    <label className="block text-slate-500 mb-0.5">Daily Wage (₹)</label>
                    <input
                      type="number"
                      value={newWorkerDailyWage}
                      onChange={(e) => setNewWorkerDailyWage(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-xl py-1.5 px-2 text-slate-900"
                    />
                  </div>
                )}
                {isContractor && (
                  <div>
                    <label className="block text-slate-500 mb-0.5">OT Rate (₹/hr)</label>
                    <input
                      type="number"
                      value={newWorkerOTRate}
                      onChange={(e) => setNewWorkerOTRate(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-xl py-1.5 px-2 text-slate-900"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Attendance Status</label>
            <div className="grid grid-cols-4 gap-2">
              {(['Present', 'Absent', 'Half Day', 'Leave'] as AttendanceStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    status === st
                      ? st === 'Present'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : st === 'Absent'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-amber-500 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {status !== 'Absent' && (
            <div className={`grid ${isContractor ? 'grid-cols-2' : 'grid-cols-1'} gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200`}>
              <div>
                <label className="block font-semibold text-teal-800 mb-1">Overtime (Hours)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value))}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-teal-700 focus:outline-none focus:border-teal-500"
                />
              </div>
              {isContractor && (
                <div>
                  <label className="block font-semibold text-emerald-800 mb-1">Bonus Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={bonus}
                    onChange={(e) => setBonus(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-emerald-700 focus:outline-none focus:border-teal-500"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Shift Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Worked overtime on plastering"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
            >
              Save Attendance Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
