import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { sitesFor, projectsFor } from '../../lib/permissions';
import {
  Building2,
  MapPin,
  Plus,
  Shield,
  FileText,
  Calendar,
  AlertCircle,
  HardHat,
} from 'lucide-react';
import { SitePhase } from '../../types';

interface ProjectListProps {
  onOpenClientChange: () => void;
}

export const ProjectList: React.FC<ProjectListProps> = ({ onOpenClientChange }) => {
  const { projects, sites, clients, clientChanges, currentUser, addProject, addSite } = useApp();

  const isContractor = currentUser.role === 'CONTRACTOR';
  const scopedProjects = projectsFor(currentUser, projects, sites);
  const scopedSites = sitesFor(currentUser, sites);

  const [selectedProjectId, setSelectedProjectId] = useState<string>(scopedProjects[0]?.id || projects[0]?.id || '');
  const [activeTab, setActiveTab] = useState<'sites' | 'client' | 'changes'>('sites');

  // Modal State (Contractor only)
  const [isAddProjOpen, setIsAddProjOpen] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newBudget, setNewBudget] = useState(1500000);
  const [newAddress, setNewAddress] = useState('Kothrud, Pune');

  const [isAddSiteOpen, setIsAddSiteOpen] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSupervisor, setNewSupervisor] = useState('Rushi Khalate');

  const selectedProject = scopedProjects.find((p) => p.id === selectedProjectId) || scopedProjects[0];
  const projectSites = scopedSites.filter((s) => s.projectId === selectedProject?.id);
  const projectClient = clients.find((c) => c.projectId === selectedProject?.id);
  const projectChanges = clientChanges.filter((c) => c.projectId === selectedProject?.id);

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;

    addProject({
      name: newProjName,
      clientName: newClientName || 'Client Name',
      clientContact: '+91 98000 11223',
      projectType: 'Residential',
      address: newAddress,
      startDate: new Date().toISOString().split('T')[0],
      expectedCompletion: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
      contractValue: Math.round(newBudget * 1.15),
      budget: newBudget,
      status: 'On Track',
      assignedContractorId: currentUser.id,
      assignedSubcontractorIds: ['user-sub-1'],
      siteIds: [],
    });

    setIsAddProjOpen(false);
    setNewProjName('');
  };

  const handleCreateSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiteName.trim() || !selectedProject) return;

    addSite({
      projectId: selectedProject.id,
      name: newSiteName,
      address: selectedProject.address,
      contactName: newSupervisor,
      contactPhone: '+91 98000 00000',
      supervisorName: newSupervisor,
      supervisorId: 'user-sub-1',
      startDate: new Date().toISOString().split('T')[0],
      expectedCompletion: selectedProject.expectedCompletion,
      phase: 'Planning' as SitePhase,
    });

    setIsAddSiteOpen(false);
    setNewSiteName('');
  };

  // Supervisor Read-Only View of Assigned Sites
  if (!isContractor) {
    return (
      <div className="space-y-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-200 flex items-center gap-1">
                <HardHat className="w-3.5 h-3.5" />
                <span>Assigned Sites Directory</span>
              </span>
              <span className="text-xs text-slate-500">• Supervisor: {currentUser.name}</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-600" />
              <span>Assigned Site Locations</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Read-only directory of your assigned sites, construction phases, completion schedules & reported issues. Financial data and client details are restricted.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scopedSites.map((site) => {
            const parentProject = projects.find((p) => p.id === site.projectId);

            return (
              <div
                key={site.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200 uppercase tracking-wider">
                      {site.phase} Phase
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-1">{site.name}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{site.address}</span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-400 block font-medium">Progress</span>
                    <span className="text-lg font-bold text-teal-700">{site.currentProgress}%</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${site.currentProgress}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Project</span>
                    <span className="font-semibold text-slate-800 truncate block">
                      {parentProject?.name || 'Project'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>Expected Completion</span>
                    </span>
                    <span className="font-mono text-slate-700 font-semibold">
                      {site.expectedCompletion}
                    </span>
                  </div>
                </div>

                {site.todaysWorkSummary && (
                  <div className="text-xs text-slate-700 bg-teal-50/50 p-3 rounded-xl border border-teal-100">
                    <strong className="text-teal-900 block mb-0.5">Latest Work Summary:</strong>
                    <span>{site.todaysWorkSummary}</span>
                  </div>
                )}

                {site.currentIssues.length > 0 && (
                  <div className="text-xs text-rose-800 bg-rose-50 p-3 rounded-xl border border-rose-200 space-y-1">
                    <div className="flex items-center gap-1 font-bold text-rose-900">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Active Site Issues:</span>
                    </div>
                    <ul className="list-disc list-inside text-[11px] space-y-0.5">
                      {site.currentIssues.map((iss, i) => (
                        <li key={i}>{iss}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Full Contractor View
  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-teal-600" />
            <span>Projects & Site Locations Directory</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage multi-site hierarchy, client contracts, and site completion phases
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddProjOpen(true)}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>+ New Project</span>
          </button>
          <button
            onClick={() => setIsAddSiteOpen(true)}
            className="btn-secondary"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Site</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Project Selector */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Projects ({scopedProjects.length})
          </h2>
          {scopedProjects.map((p) => {
            const isSelected = p.id === selectedProjectId;
            const sitesCount = sites.filter((s) => s.projectId === p.id).length;

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProjectId(p.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-teal-50/80 border-teal-300 shadow-xs ring-2 ring-teal-600/10'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`text-sm font-bold ${isSelected ? 'text-teal-950' : 'text-slate-900'}`}>
                    {p.name}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      p.status === 'On Track'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{p.address}</span>
                </p>

                <div className="mt-3 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-600">
                  <span>Sites: <strong className="text-slate-900">{sitesCount}</strong></span>
                  <span>Budget: <strong className="text-emerald-700">₹{(p.budget / 100000).toFixed(1)}L</strong></span>
                  <span className="font-bold text-teal-700">{p.overallProgress}%</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Selected Project Detail */}
        <div className="lg:col-span-2 space-y-4">
          {selectedProject && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
              {/* Top Overview */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{selectedProject.name}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Client: <strong className="text-slate-800">{selectedProject.clientName}</strong> ({selectedProject.clientContact}) • {selectedProject.projectType}
                  </p>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('sites')}
                    className={`px-3 py-1.5 rounded-lg transition-colors ${
                      activeTab === 'sites' ? 'bg-teal-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sites ({projectSites.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('client')}
                    className={`px-3 py-1.5 rounded-lg transition-colors ${
                      activeTab === 'client' ? 'bg-teal-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Client Information
                  </button>
                  <button
                    onClick={() => setActiveTab('changes')}
                    className={`px-3 py-1.5 rounded-lg transition-colors ${
                      activeTab === 'changes' ? 'bg-teal-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Change Orders ({projectChanges.length})
                  </button>
                </div>
              </div>

              {/* Tab 1: Sites Breakdown */}
              {activeTab === 'sites' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Active Sites for {selectedProject.name}
                  </h3>

                  <div className="grid grid-cols-1 gap-4">
                    {projectSites.map((site) => (
                      <div
                        key={site.id}
                        className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-bold text-slate-900">{site.name}</h4>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                                Phase: {site.phase}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Supervisor: <strong className="text-slate-800">{site.supervisorName}</strong> ({site.contactPhone})
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-xs text-slate-500">Current Progress</div>
                            <div className="text-lg font-bold text-teal-700">{site.currentProgress}%</div>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-teal-600 h-full rounded-full"
                            style={{ width: `${site.currentProgress}%` }}
                          />
                        </div>

                        {/* Work Summary & Issues */}
                        {site.todaysWorkSummary && (
                          <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                            <strong className="text-teal-900">Latest Work Logged:</strong> {site.todaysWorkSummary}
                          </div>
                        )}

                        {site.currentIssues.length > 0 && (
                          <div className="text-xs text-rose-800 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                            <strong className="text-rose-700">Site Issues:</strong> {site.currentIssues.join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 2: Client Info */}
              {activeTab === 'client' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-teal-900 bg-teal-50 p-3 rounded-xl border border-teal-200">
                    <Shield className="w-4 h-4 text-teal-600" />
                    <span>Protected Client Information • Confidential Authorized View</span>
                  </div>

                  {projectClient ? (
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 block">Client Name</span>
                          <span className="font-bold text-slate-900 text-sm">{projectClient.name}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Contact Phone</span>
                          <span className="font-mono text-teal-700 font-bold">{projectClient.phone}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Email Address</span>
                          <span className="text-slate-700">{projectClient.email}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Contract Budget</span>
                          <span className="font-bold text-emerald-700 text-sm">₹{projectClient.budget.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-slate-500 block text-xs mb-1">Project Site Address</span>
                        <p className="text-xs text-slate-800">{projectClient.address}</p>
                      </div>

                      {projectClient.specialNotes && (
                        <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
                          <strong className="text-slate-800">Special Notes:</strong> {projectClient.specialNotes}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No client data attached to this project.</p>
                  )}
                </div>
              )}

              {/* Tab 3: Change Orders */}
              {activeTab === 'changes' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Logged Client Changes ({projectChanges.length})
                    </h3>
                    <button onClick={onOpenClientChange} className="btn-primary py-1.5 px-3 text-xs">
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Log Change</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {projectChanges.map((change) => (
                      <div
                        key={change.id}
                        className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-slate-900">{change.description}</div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {change.approvalStatus}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-slate-600 text-[11px]">
                          <div>Additional Cost: <strong className="text-emerald-700">₹{change.estimatedAdditionalCost.toLocaleString('en-IN')}</strong></div>
                          <div>Timeline Delay: <strong className="text-amber-700">+{change.estimatedAdditionalDays} days</strong></div>
                        </div>

                        {change.notes && (
                          <div className="text-[11px] text-slate-500 italic bg-white p-2 rounded-lg border border-slate-200">
                            {change.notes}
                          </div>
                        )}
                      </div>
                    ))}
                    {projectChanges.length === 0 && (
                      <p className="text-xs text-slate-400 italic">No scope changes logged yet.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Project Modal */}
      {isAddProjOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h2 className="text-base font-bold text-slate-900">Create New Construction Project</h2>
            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Project Name *</label>
                <input
                  type="text"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="e.g. Baner Commercial Tower"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Client Name</label>
                <input
                  type="text"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="e.g. Rajesh Sharma"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Total Budget (₹)</label>
                <input
                  type="number"
                  value={newBudget}
                  onChange={(e) => setNewBudget(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Address</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddProjOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Site Modal */}
      {isAddSiteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h2 className="text-base font-bold text-slate-900">Add Site to {selectedProject?.name}</h2>
            <form onSubmit={handleCreateSite} className="space-y-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Site Location Name *</label>
                <input
                  type="text"
                  value={newSiteName}
                  onChange={(e) => setNewSiteName(e.target.value)}
                  placeholder="e.g. Block C Interior Finishing"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Site Supervisor Name</label>
                <input
                  type="text"
                  value={newSupervisor}
                  onChange={(e) => setNewSupervisor(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddSiteOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Add Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
