import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Shield, 
  Database, 
  RefreshCw,
  Server
} from 'lucide-react';
import api from '../api';

const Settings = () => {
  const username = localStorage.getItem('username') || 'Planner';
  const email = localStorage.getItem('email') || 'planner@networkiq.com';
  const role = localStorage.getItem('role') || 'ROLE_PLANNER';
  const assignedLocation = localStorage.getItem('assignedWarehouseName') || localStorage.getItem('assignedStoreName') || 'All Locations (Global)';
  const friendlyRole = role.replace('ROLE_', '');
  const apiOrigin = api.defaults.baseURL || window.location.origin;

  const [health, setHealth] = useState({ status: 'CHECKING', database: 'CHECKING', error: null });

  const checkHealth = async () => {
    setHealth({ status: 'CHECKING', database: 'CHECKING', error: null });
    try {
      const res = await api.get('/api/health');
      setHealth({
        status: res.data?.status || 'UP',
        database: res.data?.database || 'UP',
        error: null
      });
    } catch (err) {
      setHealth({
        status: 'DOWN',
        database: err.response?.data?.database || 'DOWN',
        error: err.response?.data?.error || err.response?.data?.message || err.message
      });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const isHealthy = health.status === 'UP' && health.database === 'UP';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {/* Profile Section */}
      <div className="glass-panel p-6 rounded-2xl space-y-4">
        <h3 className="text-sm font-semibold text-slate-300 flex items-center space-x-2">
          <User size={16} className="text-indigo-400" />
          <span>User Profile</span>
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="flex items-center space-x-3 p-4 bg-slate-950/40 rounded-xl border border-slate-800/40">
            <User size={18} className="text-slate-500" />
            <div>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Username</span>
              <span className="text-xs font-semibold text-slate-200 block mt-0.5">{username}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-4 bg-slate-950/40 rounded-xl border border-slate-800/40">
            <Mail size={18} className="text-slate-500" />
            <div>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Email Address</span>
              <span className="text-xs font-semibold text-slate-200 block mt-0.5">{email}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-4 bg-slate-950/40 rounded-xl border border-slate-800/40 border-l-4 border-l-indigo-500">
            <Shield size={18} className="text-indigo-400" />
            <div>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Granted Authority</span>
              <span className="text-xs font-bold text-indigo-400 block mt-0.5">{friendlyRole}</span>
              <span className="text-[10px] text-cyan-400 block mt-0.5">{assignedLocation}</span>
            </div>
          </div>
        </div>
      </div>

      {/* System Configurations */}
      <div className="glass-panel p-6 rounded-2xl space-y-4">
        <h3 className="text-sm font-semibold text-slate-300 flex items-center space-x-2">
          <Server size={16} className="text-cyan-400" />
          <span>Optimization Service Parameters</span>
        </h3>

        <div className="space-y-4 divide-y divide-slate-800/40 text-xs">
          <div className="flex items-center justify-between py-3">
            <div>
              <span className="font-semibold text-slate-200 block">Spring Boot API Gateway</span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Core orchestrator endpoint used by this frontend.</span>
            </div>
            <span className="font-mono text-[10px] px-2.5 py-1 bg-slate-950 text-slate-400 rounded-lg border border-slate-800">
              {apiOrigin}/api
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <span className="font-semibold text-slate-200 block">FastAPI XGBoost Forecast Microservice</span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">XGBoost prediction engine bound privately to the backend.</span>
            </div>
            <span className="font-mono text-[10px] px-2.5 py-1 bg-slate-950 text-slate-400 rounded-lg border border-slate-800">
              Internal Service Binding
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <span className="font-semibold text-slate-200 block">FastAPI LangGraph Cooperating Agent Service</span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Multi-agent LangGraph workflow bound privately to the backend.</span>
            </div>
            <span className="font-mono text-[10px] px-2.5 py-1 bg-slate-950 text-slate-400 rounded-lg border border-slate-800">
              Internal Service Binding
            </span>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <span className="font-semibold text-slate-200 block">Safety Stock Threshold multiplier</span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Baseline safety margin buffer added above forecasts.</span>
            </div>
            <span className="font-bold text-indigo-400 font-mono">1.25x Buffer</span>
          </div>
        </div>
      </div>

      {/* Live Database status */}
      <div className={`glass-panel p-6 rounded-2xl flex items-center justify-between border-l-4 ${isHealthy ? 'border-l-emerald-500' : health.status === 'CHECKING' ? 'border-l-indigo-500' : 'border-l-red-500'}`}>
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-xl ${isHealthy ? 'bg-emerald-500/10 text-emerald-400' : health.status === 'CHECKING' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-red-500/10 text-red-400'}`}>
            <Database size={18} />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-slate-200">
              {health.status === 'CHECKING'
                ? 'Checking PostgreSQL & Backend Health...'
                : isHealthy
                  ? 'PostgreSQL Relational DB Connected'
                  : `Backend / Database Unavailable (${health.status})`}
            </h4>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {health.error || 'Storing user credentials, physical inventory, sales history, and forecasts.'}
            </p>
          </div>
        </div>
        <button
          onClick={checkHealth}
          className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-all"
          title="Recheck health"
        >
          <RefreshCw size={14} className={health.status === 'CHECKING' ? 'animate-spin' : ''} />
        </button>
      </div>
    </div>
  );
};

export default Settings;
