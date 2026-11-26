import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MaterialRequest, MaterialCategory, MaterialUnit } from '../../types';
import { sitesFor, materialsFor, requestsFor } from '../../lib/permissions';
import { ModifyRequestModal } from '../contractor/ModifyRequestModal';
import { ConfirmDeliveryModal } from '../subcontractor/ConfirmDeliveryModal';
import {
  Package,
  Plus,
  TrendingUp,
  TrendingDown,
  Phone,
  Search,
  CheckCircle2,
  XCircle,
  Edit3,
  Truck,
  PackageCheck,
  ShieldAlert,
} from 'lucide-react';

interface MaterialManagementProps {
  onOpenMaterialRequest: () => void;
}

export const MaterialManagement: React.FC<MaterialManagementProps> = ({ onOpenMaterialRequest }) => {
  const {
    materials,
    dealers,
    materialRequests,
    sites,
    currentUser,
    updateMaterialRate,
    approveMaterialRequest,
    rejectMaterialRequest,
    advanceRequestToProcurement,
    addMaterial,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'inventory' | 'requests' | 'rates' | 'dealers'>('inventory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSiteFilter, setSelectedSiteFilter] = useState('ALL');

  const isContractor = currentUser.role === 'CONTRACTOR';
  const scopedSites = sitesFor(currentUser, sites);
  const scopedMaterials = materialsFor(currentUser, materials, sites);
  const scopedRequests = requestsFor(currentUser, materialRequests, sites);

  // Modals
  const [modifyModalReq, setModifyModalReq] = useState<MaterialRequest | null>(null);
  const [confirmDeliveryReq, setConfirmDeliveryReq] = useState<MaterialRequest | null>(null);

  // Rate Update Modal
  const [rateModalMatId, setRateModalMatId] = useState<string | null>(null);
  const [newRateInput, setNewRateInput] = useState<number>(450);
  const [rateReasonInput, setRateReasonInput] = useState<string>('Market price adjustment by dealer');

  // Add Material Modal
  const [isAddMatOpen, setIsAddMatOpen] = useState(false);
  const [newMatName, setNewMatName] = useState('Kajaria 2x2 Vitrified Tiles');
  const [newMatCategory, setNewMatCategory] = useState<MaterialCategory>('Tiles');
  const [newMatUnit, setNewMatUnit] = useState<MaterialUnit>('boxes');
  const [newMatPlanned, setNewMatPlanned] = useState(100);
  const [newMatReceived, setNewMatReceived] = useState(60);
  const [newMatUsed, setNewMatUsed] = useState(15);
  const [newMatRate, setNewMatRate] = useState(850);
  const [newMatSiteId, setNewMatSiteId] = useState(scopedSites[0]?.id || sites[0]?.id || '');

  const filteredMaterials = scopedMaterials.filter((m) => {
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSite = selectedSiteFilter === 'ALL' || m.siteId === selectedSiteFilter;
    return matchesSearch && matchesSite;
  });

  const pendingCount = scopedRequests.filter(
    (r) => r.status === 'Pending Review' || r.status === 'Requested'
  ).length;

  const handleSaveRateUpdate = () => {
    if (!rateModalMatId) return;
    updateMaterialRate(rateModalMatId, newRateInput, undefined, rateReasonInput);
    setRateModalMatId(null);
  };

  const handleSaveNewMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    const siteObj = sites.find((s) => s.id === newMatSiteId) || sites[0];
    addMaterial({
      projectId: siteObj.projectId,
      siteId: siteObj.id,
      name: newMatName,
      category: newMatCategory,
      unit: newMatUnit,
      quantityPlanned: newMatPlanned,
      quantityOrdered: newMatReceived,
      quantityReceived: newMatReceived,
      quantityUsed: newMatUsed,
      wastageQuantity: 0,
      currentRate: newMatRate,
      purchaseRate: newMatRate,
      dealerName: dealers[0]?.name || 'Local Supplier',
    });
    setIsAddMatOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-teal-700" />
            <span>Material Stock & Requisition Hub</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Site Supervisors check site stock & raise requirements. Contractors review, modify & approve requests. Stock increases only when physical delivery is confirmed on site.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.role === 'CONTRACTOR' ? (
            <button
              onClick={() => setIsAddMatOpen(true)}
              className="btn-secondary py-2 px-3 text-xs"
            >
              <Plus className="w-4 h-4 text-teal-700" />
              <span>+ Add Material Stock Item</span>
            </button>
          ) : (
            <button
              onClick={onOpenMaterialRequest}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>+ Raise Material Request</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
              activeTab === 'inventory' ? 'bg-teal-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stock Inventory ({materials.length})
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'requests' ? 'bg-teal-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Material Requests</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-white font-bold">
                {pendingCount}
              </span>
            )}
          </button>
          {isContractor && (
            <button
              onClick={() => setActiveTab('rates')}
              className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                activeTab === 'rates' ? 'bg-teal-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Market Rate Tracker
            </button>
          )}
          {isContractor && (
            <button
              onClick={() => setActiveTab('dealers')}
              className={`px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                activeTab === 'dealers' ? 'bg-teal-700 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dealers ({dealers.length})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search material..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-500"
            />
          </div>

          <select
            value={selectedSiteFilter}
            onChange={(e) => setSelectedSiteFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium"
          >
            <option value="ALL">All Assigned Sites</option>
            {scopedSites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tab 1: Stock Inventory */}
      {activeTab === 'inventory' && (
        <>
          {/* Desktop Table View */}
          <div className="hidden sm:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs table-clean">
                <thead>
                  <tr>
                    <th>Material & Category</th>
                    <th>Site Location</th>
                    <th className="text-center">Planned</th>
                    <th className="text-center">Received</th>
                    <th className="text-center text-teal-700">Used</th>
                    <th className="text-center text-rose-700">Wastage</th>
                    <th className="text-center text-emerald-700 font-bold">Remaining Stock</th>
                    <th className="text-right">Market Rate</th>
                    <th className="text-center">Stock Status</th>
                    <th className="text-right">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMaterials.map((mat) => {
                    const remaining = mat.quantityReceived - mat.quantityUsed - mat.wastageQuantity;
                    const siteObj = sites.find((s) => s.id === mat.siteId);

                    return (
                      <tr key={mat.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900 text-sm">{mat.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {mat.category} • Dealer: {mat.dealerName || 'Local Supplier'}
                          </div>
                        </td>

                        <td className="p-3.5 text-slate-700 font-medium">{siteObj?.name || 'Site'}</td>

                        <td className="p-3.5 text-center font-mono">{mat.quantityPlanned} {mat.unit}</td>
                        <td className="p-3.5 text-center font-mono font-semibold text-slate-800">{mat.quantityReceived} {mat.unit}</td>
                        <td className="p-3.5 text-center font-mono font-bold text-teal-700">{mat.quantityUsed} {mat.unit}</td>
                        <td className="p-3.5 text-center font-mono text-rose-600">{mat.wastageQuantity} {mat.unit}</td>

                        <td className="p-3.5 text-center font-mono font-bold text-sm text-emerald-700">
                          {remaining} {mat.unit}
                        </td>

                        <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                          ₹{mat.currentRate}/{mat.unit}
                        </td>

                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              mat.status === 'Sufficient'
                                ? 'bg-emerald-100 text-emerald-800'
                                : mat.status === 'Low Stock'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {mat.status}
                          </span>
                        </td>

                        <td className="p-3.5 text-right text-[11px] text-slate-500">
                          <div>{mat.lastUpdatedDate}</div>
                          <div className="text-[9px] text-slate-400">by {mat.lastUpdatedBy}</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="sm:hidden space-y-3">
            {filteredMaterials.map((mat) => {
              const remaining = mat.quantityReceived - mat.quantityUsed - mat.wastageQuantity;
              const siteObj = sites.find((s) => s.id === mat.siteId);

              return (
                <div key={mat.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-2xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{mat.name}</h3>
                      <p className="text-[10px] text-slate-500 font-mono">{mat.category} • {siteObj?.name}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        mat.status === 'Sufficient'
                          ? 'bg-emerald-100 text-emerald-800'
                          : mat.status === 'Low Stock'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {mat.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1 text-center bg-slate-50 p-2 rounded-lg border border-slate-200 text-xs">
                    <div>
                      <span className="text-[9px] text-slate-500 block">Recv</span>
                      <span className="font-bold text-slate-800">{mat.quantityReceived}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">Used</span>
                      <span className="font-bold text-teal-700">{mat.quantityUsed}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">Wastage</span>
                      <span className="font-bold text-rose-600">{mat.wastageQuantity}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">Remaining</span>
                      <span className="font-bold text-emerald-700">{remaining}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="font-bold text-slate-900">₹{mat.currentRate}/{mat.unit}</span>
                    <span className="text-[10px] text-slate-500">Updated by {mat.lastUpdatedBy}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Tab 2: Material Requests */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Site Material Requisitions Workflow (Supervisor → Contractor → Delivery)
            </h2>
            {currentUser.role === 'SUBCONTRACTOR' && (
              <button
                onClick={onOpenMaterialRequest}
                className="text-xs bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Raise Material Request</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {materialRequests.map((req) => {
              const isPending = req.status === 'Pending Review' || req.status === 'Requested';
              const isApproved = req.status === 'Approved' || req.status === 'Modified & Approved';
              const isAwaitingDelivery = req.status === 'Awaiting Delivery Confirmation' || req.status === 'Delivered';

              return (
                <div
                  key={req.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{req.materialName}</h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                          {req.priority} Priority
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Requested Qty: <strong className="text-slate-900">{req.requiredQuantity} {req.unit}</strong> • Site: {req.siteName}
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded text-xs font-bold ${
                        isPending
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : isApproved
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : isAwaitingDelivery
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : req.status === 'Received & Verified'
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="text-slate-700">
                      <strong className="text-slate-900">Reason:</strong> "{req.reason}"
                    </div>
                    <div className="text-[11px] text-slate-500 pt-1 flex justify-between">
                      <span>Requested by: {req.requestedBy} ({req.requestedByRole || 'Site Supervisor'})</span>
                      <span>Required by: {req.requiredByDate}</span>
                    </div>
                  </div>

                  {req.modifiedReason && (
                    <div className="text-[11px] text-teal-800 bg-teal-50 p-2 rounded-lg border border-teal-200 font-medium">
                      Modified by Contractor ({req.approvedQuantity} {req.unit}): "{req.modifiedReason}"
                    </div>
                  )}

                  {req.deliveryConfirmation && (
                    <div className="text-[11px] text-purple-950 bg-purple-50 p-2 rounded-lg border border-purple-200">
                      Confirmed Delivery: <strong>{req.deliveryConfirmation.receivedQuantity} {req.unit}</strong> (Short: {req.deliveryConfirmation.shortQuantity}) on {req.deliveryConfirmation.receivedDate}. Dealer: {req.deliveryConfirmation.dealer || req.deliveryConfirmation.dealerName || 'Direct'}.
                    </div>
                  )}

                  {/* Actions according to Role */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-[11px] text-slate-400 font-mono">ID: {req.id}</span>
                    <div className="flex items-center gap-1.5">
                      {currentUser.role === 'CONTRACTOR' && isPending && (
                        <>
                          <button
                            onClick={() => approveMaterialRequest(req.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => setModifyModalReq(req)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Modify</span>
                          </button>
                          <button
                            onClick={() => rejectMaterialRequest(req.id, 'Budget constraint')}
                            className="px-2 py-1 bg-white hover:bg-rose-50 text-rose-700 border border-slate-300 font-semibold rounded flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}

                      {currentUser.role === 'CONTRACTOR' && isApproved && (
                        <button
                          onClick={() => advanceRequestToProcurement(req.id)}
                          className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded flex items-center gap-1"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Place Order with Dealer</span>
                        </button>
                      )}

                      {currentUser.role === 'SUBCONTRACTOR' && isAwaitingDelivery && (
                        <button
                          onClick={() => setConfirmDeliveryReq(req)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded flex items-center gap-1 shadow-2xs"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Confirm Physical Delivery</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Rates */}
      {activeTab === 'rates' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Material Market Rates & Price History</h2>
              <p className="text-xs text-slate-500">
                Rates explicitly tagged as <span className="text-teal-700 font-semibold">"Last updated rate"</span>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {materials.map((mat) => {
              const latestHistory = mat.rateHistory[0];
              const prevRate = latestHistory?.previousRate || mat.currentRate;
              const rateDiff = mat.currentRate - prevRate;

              return (
                <div key={mat.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{mat.name}</h3>
                      <p className="text-xs text-slate-500 font-mono">{mat.category}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                      Last updated rate
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Previous Rate</span>
                      <span className="text-xs font-bold text-slate-400 line-through">₹{prevRate}</span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">Current Quoted</span>
                      <div className="flex items-center gap-1">
                        <span className="text-base font-bold text-teal-700">₹{mat.currentRate}</span>
                        <span className="text-xs text-slate-500 font-mono">/{mat.unit}</span>
                      </div>
                    </div>

                    {rateDiff !== 0 && (
                      <div className={`text-xs font-bold flex items-center ${rateDiff > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {rateDiff > 0 ? <TrendingUp className="w-4 h-4 mr-0.5" /> : <TrendingDown className="w-4 h-4 mr-0.5" />}
                        <span>{rateDiff > 0 ? `+₹${rateDiff}` : `-₹${Math.abs(rateDiff)}`}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setRateModalMatId(mat.id);
                      setNewRateInput(mat.currentRate);
                    }}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-teal-800 text-xs font-bold rounded-xl transition-colors border border-slate-200"
                  >
                    Update Market Rate
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Dealers */}
      {activeTab === 'dealers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {dealers.map((dealer) => (
            <div key={dealer.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">{dealer.name}</h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    dealer.paymentStatus === 'Paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  Payment: {dealer.paymentStatus}
                </span>
              </div>

              <div className="text-xs space-y-1 text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-teal-700" />
                  <span>{dealer.contactPerson} ({dealer.phone})</span>
                </div>
                <div className="text-slate-500 text-[11px]">{dealer.address}</div>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-500 block text-[10px]">Supplied Materials:</span>
                <span className="font-semibold text-teal-800">{dealer.materialsSupplied.join(', ')}</span>
              </div>

              {dealer.notes && (
                <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2 rounded border border-slate-200">
                  "{dealer.notes}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modify Request Modal */}
      {modifyModalReq && (
        <ModifyRequestModal
          request={modifyModalReq}
          onClose={() => setModifyModalReq(null)}
        />
      )}

      {/* Confirm Delivery Modal */}
      {confirmDeliveryReq && (
        <ConfirmDeliveryModal
          request={confirmDeliveryReq}
          onClose={() => setConfirmDeliveryReq(null)}
        />
      )}

      {/* Modal: Update Rate */}
      {rateModalMatId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Update Rate: {materials.find((m) => m.id === rateModalMatId)?.name}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">New Market Rate (₹ per unit)</label>
                <input
                  type="number"
                  value={newRateInput}
                  onChange={(e) => setNewRateInput(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-sm font-bold text-teal-700"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Reason for Revision</label>
                <input
                  type="text"
                  value={rateReasonInput}
                  onChange={(e) => setRateReasonInput(e.target.value)}
                  placeholder="e.g. Price hike by UltraTech dealer"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setRateModalMatId(null)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveRateUpdate}
                  className="btn-primary"
                >
                  Save Rate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Material */}
      {isAddMatOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add New Material Stock Item</h3>

            <form onSubmit={handleSaveNewMaterial} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Material Name *</label>
                <input
                  type="text"
                  value={newMatName}
                  onChange={(e) => setNewMatName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <select
                    value={newMatCategory}
                    onChange={(e) => setNewMatCategory(e.target.value as MaterialCategory)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                  >
                    <option value="Cement">Cement</option>
                    <option value="Steel">Steel</option>
                    <option value="Sand">Sand</option>
                    <option value="Tiles">Tiles</option>
                    <option value="Bricks">Bricks</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Unit</label>
                  <select
                    value={newMatUnit}
                    onChange={(e) => setNewMatUnit(e.target.value as MaterialUnit)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                  >
                    <option value="bags">bags</option>
                    <option value="tons">tons</option>
                    <option value="boxes">boxes</option>
                    <option value="pieces">pieces</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Planned</label>
                  <input
                    type="number"
                    value={newMatPlanned}
                    onChange={(e) => setNewMatPlanned(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Received</label>
                  <input
                    type="number"
                    value={newMatReceived}
                    onChange={(e) => setNewMatReceived(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Rate (₹)</label>
                  <input
                    type="number"
                    value={newMatRate}
                    onChange={(e) => setNewMatRate(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-teal-700 font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddMatOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Add Material Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
