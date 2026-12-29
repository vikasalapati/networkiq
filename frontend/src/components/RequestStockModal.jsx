import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Send, X } from 'lucide-react';
import api from '../api';

const RequestStockModal = ({ open, onClose, initialItem = null, onSuccess }) => {
  const navigate = useNavigate();

  const assignedStoreId = localStorage.getItem('assignedStoreId') || '';
  const assignedWarehouseId = localStorage.getItem('assignedWarehouseId') || '';

  const [catalogProducts, setCatalogProducts] = useState([]);
  const [locations, setLocations] = useState({ stores: [], warehouses: [] });
  const [allInventory, setAllInventory] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedDestKey, setSelectedDestKey] = useState(''); // e.g. "store:1" or "warehouse:1"

  const [requestSources, setRequestSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);
  const [selectedSourceInvId, setSelectedSourceInvId] = useState('');
  const [requestQty, setRequestQty] = useState('');
  const [requestNote, setRequestNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load products + locations when opened in top-bar mode (no initialItem)
  useEffect(() => {
    if (!open) return;
    setError('');
    setSuccess('');
    setRequestNote('');
    setRequestSources([]);
    setSelectedSourceInvId('');

    if (initialItem) {
      setSelectedProductId(String(initialItem.productId));
      setSelectedDestKey(
        initialItem.storeId ? `store:${initialItem.storeId}` : `warehouse:${initialItem.warehouseId}`
      );
      setRequestQty(initialItem.shortage > 0 ? String(initialItem.shortage) : '');
      return;
    }

    setSelectedProductId('');
    if (assignedStoreId) {
      setSelectedDestKey(`store:${assignedStoreId}`);
    } else if (assignedWarehouseId) {
      setSelectedDestKey(`warehouse:${assignedWarehouseId}`);
    } else {
      setSelectedDestKey('');
    }
    setRequestQty('');

    let active = true;
    const loadCatalog = async () => {
      setLoadingCatalog(true);
      try {
        const [invRes, locRes] = await Promise.all([
          api.get('/api/inventory'),
          api.get('/api/locations')
        ]);
        if (!active) return;
        const rows = invRes.data || [];
        setAllInventory(rows);
        const uniqueProducts = [];
        rows.forEach((item) => {
          if (item.productId && !uniqueProducts.some((p) => p.id === item.productId)) {
            uniqueProducts.push({ id: item.productId, sku: item.productSku, name: item.productName });
          }
        });
        setCatalogProducts(uniqueProducts);
        setLocations({
          stores: locRes.data?.stores || [],
          warehouses: locRes.data?.warehouses || []
        });
        if (uniqueProducts.length > 0) {
          setSelectedProductId(String(uniqueProducts[0].id));
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load products and locations.');
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    loadCatalog();
    return () => { active = false; };
  }, [open, initialItem, assignedStoreId, assignedWarehouseId]);

  const activeProduct = useMemo(() => {
    if (initialItem) {
      return {
        id: initialItem.productId,
        sku: initialItem.productSku,
        name: initialItem.productName
      };
    }
    return catalogProducts.find((p) => String(p.id) === String(selectedProductId)) || null;
  }, [initialItem, catalogProducts, selectedProductId]);

  const destParts = useMemo(() => {
    if (!selectedDestKey) return { storeId: null, warehouseId: null };
    const [kind, idStr] = selectedDestKey.split(':');
    const id = parseInt(idStr, 10);
    return kind === 'store' ? { storeId: id, warehouseId: null } : { storeId: null, warehouseId: id };
  }, [selectedDestKey]);

  const destInventoryRow = useMemo(() => {
    if (initialItem) return initialItem;
    if (!activeProduct || (!destParts.storeId && !destParts.warehouseId)) return null;
    return allInventory.find(
      (r) =>
        r.productId === activeProduct.id &&
        ((destParts.storeId && r.storeId === destParts.storeId) ||
          (destParts.warehouseId && r.warehouseId === destParts.warehouseId))
    ) || null;
  }, [initialItem, activeProduct, destParts, allInventory]);

  // Fetch available source warehouses/stores whenever product or destination changes
  useEffect(() => {
    if (!open || !activeProduct?.sku || (!destParts.storeId && !destParts.warehouseId)) {
      setRequestSources([]);
      setSelectedSourceInvId('');
      return;
    }

    let active = true;
    const loadSources = async () => {
      setLoadingSources(true);
      setError('');
      try {
        const res = await api.get(`/api/inventory/sku/${encodeURIComponent(activeProduct.sku)}`);
        if (!active) return;
        const others = (res.data || [])
          .filter((inv) => {
            if (destParts.storeId && inv.storeId === destParts.storeId) return false;
            if (destParts.warehouseId && inv.warehouseId === destParts.warehouseId) return false;
            return true;
          })
          .sort((a, b) => {
            const aWh = a.warehouseId ? 0 : 1;
            const bWh = b.warehouseId ? 0 : 1;
            if (aWh !== bWh) return aWh - bWh;
            return b.stockQuantity - a.stockQuantity;
          });
        setRequestSources(others);
        const firstAvailable = others.find((inv) => inv.stockQuantity > 0);
        if (firstAvailable) {
          setSelectedSourceInvId(String(firstAvailable.id));
          const shortage = destInventoryRow?.shortage || 0;
          const defaultQty = shortage > 0
            ? Math.min(shortage, firstAvailable.stockQuantity)
            : Math.min(10, firstAvailable.stockQuantity);
          setRequestQty(String(Math.max(1, defaultQty)));
        } else {
          setSelectedSourceInvId('');
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load other warehouses stocking this SKU.');
      } finally {
        if (active) setLoadingSources(false);
      }
    };
    loadSources();
    return () => { active = false; };
  }, [open, activeProduct?.sku, destParts.storeId, destParts.warehouseId, destInventoryRow?.shortage]);

  if (!open) return null;

  const selectedSource = requestSources.find((s) => String(s.id) === String(selectedSourceInvId));

  const destLabel = initialItem
    ? (initialItem.storeName || initialItem.warehouseName)
    : destParts.storeId
      ? (locations.stores.find((s) => s.id === destParts.storeId)?.name || 'Selected Store')
      : destParts.warehouseId
        ? (locations.warehouses.find((w) => w.id === destParts.warehouseId)?.name || 'Selected Warehouse')
        : '—';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeProduct) {
      setError('Please select a product SKU.');
      return;
    }
    if (!destParts.storeId && !destParts.warehouseId) {
      setError('Please select a destination store or warehouse.');
      return;
    }
    if (!selectedSource) {
      setError('Please select a source warehouse or store.');
      return;
    }
    const qty = parseInt(requestQty, 10);
    if (!qty || qty < 1) {
      setError('Requested quantity must be at least 1.');
      return;
    }
    if (qty > selectedSource.stockQuantity) {
      setError(`Only ${selectedSource.stockQuantity} units are available at ${selectedSource.warehouseName || selectedSource.storeName}.`);
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await api.post('/api/recommendations/request', {
        sourceStoreId: selectedSource.storeId || null,
        sourceWarehouseId: selectedSource.warehouseId || null,
        destinationStoreId: destParts.storeId,
        destinationWarehouseId: destParts.warehouseId,
        productId: activeProduct.id,
        quantity: qty,
        note: requestNote.trim() || null
      });
      setSuccess(
        `Request sent for ${qty} units of ${activeProduct.sku} from ${selectedSource.warehouseName || selectedSource.storeName} to ${destLabel}. Awaiting manager approval.`
      );
      setRequestNote('');
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit stock request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-md glass-panel p-6 rounded-2xl glow-border-indigo">
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-base font-display font-bold text-slate-200">Request Stock Transfer</h3>
            {activeProduct && (
              <p className="text-[10px] text-cyan-400 font-mono mt-0.5">
                {activeProduct.sku} - {activeProduct.name}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start space-x-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
            <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-4">
            <div className="flex items-start space-x-2 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400">
              <Check size={16} className="flex-shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => { onClose(); navigate('/recommendations'); }}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-slate-100 font-bold rounded-xl text-xs transition-all"
              >
                View Pending Approvals
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-all"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {initialItem ? (
              <div className="p-3 bg-slate-950/50 border border-slate-800 rounded-xl text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Destination:</span>
                  <span className="text-slate-200 font-semibold">{destLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current / Safety Stock:</span>
                  <span className="text-slate-300 font-mono">
                    {initialItem.stockQuantity} / {initialItem.safetyStock}
                    {initialItem.shortage > 0 && (
                      <span className="text-red-400 ml-1.5">(-{initialItem.shortage} short)</span>
                    )}
                  </span>
                </div>
              </div>
            ) : loadingCatalog ? (
              <div className="p-4 text-center text-xs text-slate-400">Loading products and locations...</div>
            ) : (
              <>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Product SKU
                  </label>
                  <select
                    required
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-xs outline-none focus:border-cyan-500"
                  >
                    <option value="">-- Choose Product SKU --</option>
                    {catalogProducts.map((p) => (
                      <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Destination (Store / Warehouse Receiving Stock)
                  </label>
                  <select
                    required
                    value={selectedDestKey}
                    onChange={(e) => setSelectedDestKey(e.target.value)}
                    className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-xs outline-none focus:border-cyan-500"
                  >
                    <option value="">-- Choose Destination --</option>
                    <optgroup label="Retail Stores">
                      {locations.stores.map((s) => (
                        <option key={`store:${s.id}`} value={`store:${s.id}`}>{s.name} ({s.city})</option>
                      ))}
                    </optgroup>
                    <optgroup label="Warehouses">
                      {locations.warehouses.map((w) => (
                        <option key={`warehouse:${w.id}`} value={`warehouse:${w.id}`}>{w.name} ({w.city})</option>
                      ))}
                    </optgroup>
                  </select>
                  {destInventoryRow && (
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">
                      Current stock: {destInventoryRow.stockQuantity} / Safety: {destInventoryRow.safetyStock}
                      {destInventoryRow.shortage > 0 && (
                        <span className="text-red-400 ml-1">(-{destInventoryRow.shortage} short)</span>
                      )}
                    </p>
                  )}
                </div>
              </>
            )}

            {loadingSources ? (
              <div className="p-4 text-center text-xs text-slate-400">Finding warehouses and stores with stock...</div>
            ) : (!destParts.storeId && !destParts.warehouseId) ? (
              <div className="p-3 text-center text-[11px] text-slate-500 bg-slate-950/40 rounded-xl border border-slate-800">
                Select a destination above to view available source warehouses.
              </div>
            ) : requestSources.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 bg-slate-950/40 rounded-xl border border-slate-800">
                No other warehouses or stores currently stock {activeProduct?.sku}.
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Request From (Source Warehouse / Store)
                  </label>
                  <select
                    required
                    value={selectedSourceInvId}
                    onChange={(e) => {
                      setSelectedSourceInvId(e.target.value);
                      setError('');
                    }}
                    className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-xs outline-none focus:border-cyan-500"
                  >
                    <option value="">-- Choose Source Location --</option>
                    {requestSources.map((src) => {
                      const label = src.warehouseName || src.storeName;
                      const type = src.warehouseId ? 'Warehouse' : 'Store';
                      const surplus = Math.max(0, src.stockQuantity - src.safetyStock);
                      return (
                        <option key={src.id} value={src.id} disabled={src.stockQuantity <= 0}>
                          [{type}] {label} — {src.stockQuantity} in stock ({surplus} above safety)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">
                    Quantity to Request
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={selectedSource ? selectedSource.stockQuantity : undefined}
                    value={requestQty}
                    onChange={(e) => setRequestQty(e.target.value)}
                    placeholder="Enter quantity"
                    className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-xs outline-none focus:border-cyan-500"
                  />
                  {selectedSource && parseInt(requestQty, 10) > Math.max(0, selectedSource.stockQuantity - selectedSource.safetyStock) && parseInt(requestQty, 10) <= selectedSource.stockQuantity && (
                    <p className="text-[10px] text-amber-400 mt-1.5">
                      Heads up: this dips below {selectedSource.warehouseName || selectedSource.storeName}&apos;s safety stock ({selectedSource.safetyStock}). The manager can adjust quantity on approval.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                    Reason / Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="e.g. Urgent replenishment needed for weekend demand"
                    className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-xs outline-none focus:border-cyan-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedSource}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-50 text-slate-100 font-bold rounded-xl text-xs transition-all active:scale-[0.98]"
                >
                  <Send size={13} />
                  <span>{submitting ? 'Sending Request...' : 'Send Stock Request'}</span>
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

export default RequestStockModal;
