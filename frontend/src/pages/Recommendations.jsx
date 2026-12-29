import React, { useState, useEffect } from 'react';
import { 
  GitPullRequest, 
  RefreshCw, 
  ArrowRight, 
  Coins, 
  Scale, 
  Clock, 
  Brain, 
  Check, 
  X, 
  ChevronDown, 
  ChevronUp, 
  MessageSquare,
  Percent,
  Edit3,
  Send,
  User,
  Lock
} from 'lucide-react';
import api from '../api';
import RequestStockModal from '../components/RequestStockModal';

const parseReasoning = (raw) => {
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

const isManualRec = (rec) => parseReasoning(rec.reasoning).requestType === 'MANUAL';

const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusType, setStatusType] = useState('success');
  const [viewMode, setViewMode] = useState('PENDING'); // PENDING | ALL
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL | MANUAL | AI
  
  // Expand logs state
  const [expandedId, setExpandedId] = useState(null);

  // Modification / decision note inline state
  const [editingId, setEditingId] = useState(null);
  const [editQty, setEditQty] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [denyingId, setDenyingId] = useState(null);
  const [showRequestModal, setShowRequestModal] = useState(false);

  const userRole = localStorage.getItem('role') || 'ROLE_PLANNER';
  const assignedWarehouseId = localStorage.getItem('assignedWarehouseId');
  const assignedStoreId = localStorage.getItem('assignedStoreId');
  const isAssignedManager = userRole !== 'ROLE_ADMIN' && Boolean(assignedWarehouseId || assignedStoreId);

  const canDecide = (rec) => {
    if (!isAssignedManager) return true;
    if (assignedWarehouseId && rec.sourceWarehouseId && String(rec.sourceWarehouseId) === String(assignedWarehouseId)) {
      return true;
    }
    if (assignedStoreId && rec.sourceStoreId && String(rec.sourceStoreId) === String(assignedStoreId)) {
      return true;
    }
    return false;
  };

  const fetchRecommendations = async (mode = viewMode) => {
    setLoading(true);
    try {
      const endpoint = mode === 'ALL' ? '/api/recommendations' : '/api/recommendations/pending';
      const response = await api.get(endpoint);
      setRecommendations(response.data);
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
      setStatusType('error');
      setStatusMessage(err.response?.data?.message || 'Failed to load recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations(viewMode);
  }, [viewMode]);

  const handleOptimize = async () => {
    setOptimizing(true);
    setStatusMessage('');
    try {
      const res = await api.post('/api/recommendations/trigger');
      setStatusType('success');
      setStatusMessage(res.data.message || 'Optimization run completed successfully!');
      fetchRecommendations(viewMode);
    } catch (err) {
      console.error(err);
      setStatusType('error');
      setStatusMessage(err.response?.data?.message || 'Optimization sweep failed. Check backend and agent service logs.');
    } finally {
      setOptimizing(false);
    }
  };

  const handleAction = async (id, status, customQty = null, note = '') => {
    try {
      const payload = {
        status,
        quantity: customQty ? parseInt(customQty, 10) : null,
        decisionNote: note.trim() || null
      };
      
      await api.post(`/api/recommendations/${id}/approve`, payload);
      setEditingId(null);
      setDenyingId(null);
      setEditQty('');
      setDecisionNote('');
      setStatusType('success');
      setStatusMessage(
        status === 'REJECTED'
          ? 'Request denied. No inventory was moved.'
          : customQty
            ? `Approved with modified quantity (${customQty} units) and scheduled in Reports.`
            : 'Approved! Stock updated and transfer scheduled in Reports.'
      );
      fetchRecommendations(viewMode);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit decision.');
    }
  };

  const toggleLogs = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const startEdit = (rec) => {
    setDenyingId(null);
    setEditingId(rec.id);
    setEditQty(String(rec.quantity));
    setDecisionNote('');
  };

  const startDeny = (rec) => {
    setEditingId(null);
    setDenyingId(rec.id);
    setDecisionNote('');
  };

  const manualCount = recommendations.filter(isManualRec).length;
  const aiCount = recommendations.length - manualCount;
  const visibleRecommendations = recommendations.filter((rec) => {
    if (typeFilter === 'MANUAL') return isManualRec(rec);
    if (typeFilter === 'AI') return !isManualRec(rec);
    return true;
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Trigger Board */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col space-y-4 md:space-y-0 md:flex-row md:items-center md:justify-between border-l-4 border-l-indigo-500">
        <div>
          <h3 className="text-sm font-semibold text-slate-300">Approvals &amp; Multi-Agent Optimization</h3>
          <p className="text-xs text-slate-400 mt-1">
            Approve or deny manual warehouse stock requests and AI-generated transfer proposals. Manual requests are preserved when re-running AI optimization.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {statusMessage && (
            <span className={`text-xs font-semibold ${statusType === 'error' ? 'text-red-400' : 'text-emerald-400'}`}>{statusMessage}</span>
          )}
          <button
            onClick={() => setShowRequestModal(true)}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-slate-100 font-bold rounded-xl text-xs transition-all active:scale-[0.97] shadow-lg shadow-cyan-600/10"
          >
            <Send size={14} />
            <span>Request Stock</span>
          </button>
          <button
            onClick={handleOptimize}
            disabled={optimizing}
            className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-slate-100 font-bold rounded-xl text-xs transition-all active:scale-[0.97] shadow-lg shadow-indigo-600/10"
          >
            {optimizing ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Negotiating Graph Nodes...</span>
              </>
            ) : (
              <>
                <Brain size={14} />
                <span>Run Optimization</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${typeFilter === 'ALL' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            All ({recommendations.length})
          </button>
          <button
            onClick={() => setTypeFilter('MANUAL')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${typeFilter === 'MANUAL' ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300' : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            <Send size={12} />
            <span>Manual Requests ({manualCount})</span>
          </button>
          <button
            onClick={() => setTypeFilter('AI')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${typeFilter === 'AI' ? 'bg-purple-600/20 border-purple-500 text-purple-300' : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            <Brain size={12} />
            <span>AI Proposals ({aiCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('PENDING')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${viewMode === 'PENDING' ? 'bg-amber-500/15 border-amber-500/50 text-amber-300' : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            Pending Only
          </button>
          <button
            onClick={() => setViewMode('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${viewMode === 'ALL' ? 'bg-slate-700/60 border-slate-500 text-slate-100' : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            All History
          </button>
        </div>
      </div>

      {/* Grid list recommendations */}
      <div className="space-y-4">
        {loading ? (
          <div className="glass-panel p-8 text-center text-slate-500">
            Querying inventory transfer requests and recommendations...
          </div>
        ) : visibleRecommendations.length === 0 ? (
          <div className="glass-panel p-8 text-center text-slate-500">
            {typeFilter === 'MANUAL'
              ? 'No manual stock requests found. Open Inventory and click "Request" on any product row to request stock from another warehouse.'
              : 'No matching transfer proposals found. Click "Run Optimization" above or request stock from the Inventory page.'}
          </div>
        ) : (
          visibleRecommendations.map((rec) => {
            const isExpanded = expandedId === rec.id;
            const isEditing = editingId === rec.id;
            const isDenying = denyingId === rec.id;
            const isPending = rec.status === 'PENDING';

            // Parse metadata / agent reasoning logs
            const logs = parseReasoning(rec.reasoning);
            const manual = logs.requestType === 'MANUAL';

            const source = rec.sourceStoreName || rec.sourceWarehouseName;
            const destination = rec.destinationStoreName || rec.destinationWarehouseName;

            let statusPill = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
            if (rec.status === 'APPROVED') statusPill = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
            if (rec.status === 'MODIFIED') statusPill = 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30';
            if (rec.status === 'REJECTED') statusPill = 'bg-red-500/10 text-red-400 border-red-500/30';

            return (
              <div key={rec.id} className={`glass-panel rounded-2xl overflow-hidden border transition-all duration-200 ${manual ? 'border-cyan-500/40 hover:border-cyan-400/60' : 'border-slate-800/80 hover:border-slate-700/60'}`}>
                {/* Main Card Summary */}
                <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                  {/* Left: Move Info */}
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {manual ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold uppercase tracking-wider">
                          <Send size={10} />
                          <span>Manual Request</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/40 text-purple-300 text-[10px] font-bold uppercase tracking-wider">
                          <Brain size={10} />
                          <span>AI Proposal</span>
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${statusPill}`}>
                        {rec.status}
                      </span>
                      <span className="font-mono font-bold text-indigo-400">{rec.productSku}</span>
                      <span className="text-slate-500">•</span>
                      <span className="font-semibold text-slate-200">{rec.productName}</span>
                    </div>

                    <div className="flex items-center space-x-3 text-sm font-semibold">
                      <span className="text-slate-300">{source}</span>
                      <ArrowRight size={14} className="text-slate-500" />
                      <span className="text-slate-100">{destination}</span>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed font-medium">
                      {rec.businessReason}
                    </p>

                    {(logs.requestedBy || logs.decidedBy) && (
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
                        {logs.requestedBy && (
                          <span className="inline-flex items-center space-x-1">
                            <User size={11} className="text-cyan-400" />
                            <span>Requested by: <b className="text-slate-200">{logs.requestedBy}</b></span>
                          </span>
                        )}
                        {logs.decidedBy && (
                          <span className="inline-flex items-center space-x-1">
                            <User size={11} className={rec.status === 'REJECTED' ? 'text-red-400' : 'text-emerald-400'} />
                            <span>
                              {rec.status === 'REJECTED' ? 'Denied' : 'Approved'} by: <b className="text-slate-200">{logs.decidedBy}</b>
                              {logs.decisionNote ? ` — "${logs.decisionNote}"` : ''}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Center: Financial and Time Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-950/40 p-4 rounded-xl border border-slate-900/60 lg:w-[460px]">
                    <div>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Quantity</span>
                      {isEditing ? (
                        <input
                          type="number"
                          min="1"
                          max={rec.quantity}
                          value={editQty}
                          onChange={(e) => setEditQty(e.target.value)}
                          className="w-16 mt-1 px-1.5 py-0.5 bg-slate-900 border border-slate-800 rounded font-bold text-indigo-400 outline-none text-xs"
                        />
                      ) : (
                        <span className="text-sm font-bold text-slate-200 block mt-1">{rec.quantity} Units</span>
                      )}
                    </div>

                    <div>
                      <span className="flex items-center space-x-1 text-[9px] text-slate-500 font-bold uppercase tracking-wider block">
                        <Coins size={10} className="text-indigo-400" />
                        <span>Transfer Cost</span>
                      </span>
                      <span className="text-xs font-semibold text-slate-300 block mt-1">₹{Number(rec.transferCost).toLocaleString('en-IN')}</span>
                    </div>

                    <div>
                      <span className="flex items-center space-x-1 text-[9px] text-slate-500 font-bold uppercase tracking-wider block">
                        <Scale size={10} className="text-emerald-400" />
                        <span>Holding Saved</span>
                      </span>
                      <span className="text-xs font-semibold text-emerald-400 block mt-1">₹{Number(rec.holdingCostSaved).toLocaleString('en-IN')}</span>
                    </div>

                    <div>
                      <span className="flex items-center space-x-1 text-[9px] text-slate-500 font-bold uppercase tracking-wider block">
                        <Clock size={10} className="text-cyan-400" />
                        <span>Delivery Speed</span>
                      </span>
                      <span className="text-xs font-semibold text-cyan-400 block mt-1">+{rec.deliveryImprovement} Days</span>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex lg:flex-col sm:flex-row items-center gap-2 lg:w-44 justify-end">
                    {!isPending ? (
                      <span className="text-[11px] text-slate-500 italic">Decision recorded</span>
                    ) : !canDecide(rec) ? (
                      <div className="w-full p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl text-center space-y-1">
                        <Lock size={13} className="text-slate-500 mx-auto" />
                        <span className="text-[10px] text-slate-400 block leading-snug">
                          Awaiting <b className="text-slate-300">{source}</b> manager or Admin
                        </span>
                      </div>
                    ) : isEditing ? (
                      <div className="w-full space-y-2">
                        <input
                          type="text"
                          placeholder="Optional manager note..."
                          value={decisionNote}
                          onChange={(e) => setDecisionNote(e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[10px] text-slate-200 outline-none focus:border-indigo-500"
                        />
                        <div className="flex space-x-1 w-full justify-end">
                          <button
                            onClick={() => handleAction(rec.id, 'APPROVED', editQty, decisionNote)}
                            className="flex-1 p-2 bg-emerald-600 hover:bg-emerald-500 text-slate-100 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1 transition-all"
                          >
                            <Check size={14} />
                            <span>Apply</span>
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : isDenying ? (
                      <div className="w-full space-y-2">
                        <input
                          type="text"
                          placeholder="Reason for denying (optional)..."
                          value={decisionNote}
                          onChange={(e) => setDecisionNote(e.target.value)}
                          className="w-full px-2 py-1.5 bg-slate-900 border border-red-500/40 rounded-lg text-[10px] text-slate-200 outline-none focus:border-red-500"
                        />
                        <div className="flex space-x-1 w-full justify-end">
                          <button
                            onClick={() => handleAction(rec.id, 'REJECTED', null, decisionNote)}
                            className="flex-1 p-2 bg-red-600 hover:bg-red-500 text-slate-100 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1 transition-all"
                          >
                            <X size={14} />
                            <span>Confirm Deny</span>
                          </button>
                          <button
                            onClick={() => setDenyingId(null)}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleAction(rec.id, 'APPROVED')}
                          className="w-full py-2 bg-emerald-600/10 border border-emerald-500/30 hover:bg-emerald-600 text-emerald-400 hover:text-slate-100 text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 active:scale-[0.98]"
                        >
                          <Check size={14} />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => startDeny(rec)}
                          className="w-full py-2 bg-red-500/10 border border-red-500/30 hover:bg-red-600 text-red-400 hover:text-slate-100 text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 active:scale-[0.98]"
                        >
                          <X size={14} />
                          <span>Deny</span>
                        </button>
                        <button
                          onClick={() => startEdit(rec)}
                          className="w-full py-2 bg-slate-800 hover:bg-slate-700 hover:text-indigo-400 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 transition-all flex items-center justify-center space-x-1.5"
                        >
                          <Edit3 size={13} />
                          <span>Modify Qty</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Metadata / Agent Logs Toggle */}
                <div className="px-6 py-2 border-t border-slate-900/60 bg-slate-950/20 flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                  {manual ? (
                    <span className="flex items-center space-x-1.5">
                      <Send size={12} className="text-cyan-400" />
                      <span>
                        Source stock when requested: <b className="text-slate-300">{logs.sourceAvailableAtRequest ?? '—'}</b>
                        {logs.note ? ` · Note: "${logs.note}"` : ''}
                      </span>
                    </span>
                  ) : (
                    <span className="flex items-center space-x-1.5">
                      <Percent size={12} className="text-indigo-400" />
                      <span>Agent Recommendation Confidence Score: <b className="text-indigo-300">{(rec.confidenceScore * 100).toFixed(0)}%</b></span>
                    </span>
                  )}
                  
                  {!manual && (
                    <button
                      onClick={() => toggleLogs(rec.id)}
                      className="flex items-center space-x-1 hover:text-slate-300 text-indigo-400 transition-all"
                    >
                      <MessageSquare size={12} />
                      <span>{isExpanded ? "Hide Agent Explanations" : "Inspect Multi-Agent Negotiations"}</span>
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                  )}
                </div>

                {/* Expandable Agent Reasoning details */}
                {!manual && isExpanded && (
                  <div className="bg-slate-950 border-t border-slate-900 p-6 space-y-4 font-mono text-[10px] text-slate-400">
                    <h5 className="text-[11px] font-display font-bold text-slate-300 mb-2">LangGraph Negotiation Console Logs</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(logs)
                        .filter(([k]) => k.endsWith('Agent'))
                        .map(([agent, text]) => {
                          const friendlyAgentName = agent.replace('Agent', ' Agent').replace(/^[a-z]/, c => c.toUpperCase());
                          return (
                            <div key={agent} className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 space-y-1.5">
                              <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">{friendlyAgentName}</span>
                              <p className="text-slate-400 leading-relaxed text-[10px]">{text}</p>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <RequestStockModal
        open={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        onSuccess={() => fetchRecommendations(viewMode)}
      />
    </div>
  );
};

export default Recommendations;
