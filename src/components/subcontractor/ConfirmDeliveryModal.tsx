import React, { useState } from 'react';
import { MaterialRequest, DeliveryConfirmation } from '../../types';
import { useApp } from '../../context/AppContext';
import { X, PackageCheck, AlertCircle, CheckCircle2, Building2 } from 'lucide-react';

interface ConfirmDeliveryModalProps {
  request: MaterialRequest;
  onClose: () => void;
}

export const ConfirmDeliveryModal: React.FC<ConfirmDeliveryModalProps> = ({ request, onClose }) => {
  const { confirmMaterialDelivery } = useApp();

  const expectedQty = request.approvedQuantity || request.requiredQuantity;
  const [receivedQty, setReceivedQty] = useState<number>(expectedQty);
  const [receivedDate, setReceivedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [dealer, setDealer] = useState<string>(request.dealerName || 'ABC Cement & Steel Suppliers');
  const [notes, setNotes] = useState<string>('');

  const shortQty = Math.max(0, expectedQty - receivedQty);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (receivedQty < 0) return;

    const confirmation: DeliveryConfirmation = {
      expectedQuantity: expectedQty,
      receivedQuantity: receivedQty,
      shortQuantity: shortQty,
      receivedDate,
      dealer,
      dealerName: dealer,
      verifiedBy: 'Site Supervisor',
      notes: notes || (shortQty > 0 ? `${shortQty} ${request.unit} short in delivery` : 'Full delivery verified on site.'),
    };

    confirmMaterialDelivery(request.id, confirmation);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-500/30 rounded-xl">
              <PackageCheck className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Confirm Material Delivery</h3>
              <p className="text-xs text-emerald-100/90">Site Supervisor Physical Delivery Verification</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-emerald-500/30 transition text-emerald-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-sm text-emerald-950">
            <div className="flex justify-between font-semibold">
              <span>Material:</span>
              <span>{request.materialName}</span>
            </div>
            <div className="flex justify-between text-xs text-emerald-800">
              <span>Site:</span>
              <span>{request.siteName}</span>
            </div>
            <div className="flex justify-between text-xs text-emerald-800">
              <span>Contractor Approved Quantity:</span>
              <span className="font-bold">{expectedQty} {request.unit}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Expected Qty
              </label>
              <input
                type="number"
                disabled
                value={expectedQty}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-bold text-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Actually Received Qty *
              </label>
              <input
                type="number"
                min="0"
                max={expectedQty * 2}
                value={receivedQty}
                onChange={(e) => setReceivedQty(Number(e.target.value))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-bold text-slate-900 text-base"
              />
            </div>
          </div>

          {shortQty > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>
                Shortage detected! <strong>{shortQty} {request.unit}</strong> missing from vendor shipment. Stock will be updated only by actual received quantity ({receivedQty} {request.unit}).
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Received Date *
              </label>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supplier / Dealer Name
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={dealer}
                  onChange={(e) => setDealer(e.target.value)}
                  placeholder="e.g. UltraTech Dealer"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Delivery Notes / Inspection Remarks
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bags physically counted on unloading. Packaging intact. 5 bags damaged during transit."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-sm"
            />
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              Confirming delivery will automatically add <strong>+{receivedQty} {request.unit}</strong> to current site stock and create an audit log entry.
            </span>
          </div>

          <div className="pt-3 flex justify-end space-x-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-md shadow-emerald-600/20 flex items-center gap-2"
            >
              <PackageCheck className="w-4 h-4" />
              Verify Delivery & Update Stock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
