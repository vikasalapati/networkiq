import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit, ShieldAlert, ArrowRight, Lock, User, Mail, UserPlus, CheckCircle } from 'lucide-react';
import api from '../api';

const Login = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ROLE_PLANNER');
  const [assignedLocationKey, setAssignedLocationKey] = useState('');
  const [locations, setLocations] = useState({ stores: [], warehouses: [] });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowWarning, setSlowWarning] = useState(false);
  const [healthStatus, setHealthStatus] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('token')) {
      navigate('/');
    }
  }, [navigate]);

  useEffect(() => {
    if (!isRegistering) return;
    api.get('/api/locations')
      .then((res) => setLocations({
        stores: res.data?.stores || [],
        warehouses: res.data?.warehouses || []
      }))
      .catch(() => {});
  }, [isRegistering]);

  useEffect(() => {
    if (!loading) {
      setSlowWarning(false);
      return;
    }
    const timer = setTimeout(() => setSlowWarning(true), 4000);
    return () => clearTimeout(timer);
  }, [loading]);

  const formatAuthError = (err, action) => {
    if (err.code === 'ECONNABORTED') {
      return 'The server took too long to respond (it may be waking up from idle). Please try again in a few seconds.';
    }
    if (!err.response) {
      return 'Cannot reach the backend API. Please verify your deployment routing and that the backend service is running.';
    }
    const status = err.response.status;
    const serverMessage = err.response.data?.message;
    if (status === 404 || status === 502 || status === 504) {
      return `Backend API is unavailable (HTTP ${status}). Check the Vercel backend service deployment and logs.`;
    }
    if (status === 503) {
      return serverMessage || 'Database or backend service is temporarily unavailable (HTTP 503).';
    }
    if (serverMessage) {
      return serverMessage;
    }
    if (status === 401 && action === 'login') {
      return 'Invalid username/email or password.';
    }
    if (status >= 500) {
      return `Backend server failed to respond (HTTP ${status}). Click "Check Backend Status" below or check Vercel Runtime Logs for the backend service.`;
    }
    return action === 'login'
      ? `Login failed (HTTP ${status}). Please verify your credentials.`
      : `Registration failed (HTTP ${status}). Please check your details and try again.`;
  };

  const checkBackendHealth = async () => {
    setCheckingHealth(true);
    setHealthStatus(null);
    try {
      const res = await api.get('/api/health');
      setHealthStatus({
        ok: res.data?.status === 'UP',
        message: `Backend ${res.data?.status || 'UP'} · Database ${res.data?.database || 'UP'}`
      });
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.error || err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'Request timed out' : err.message);
      setHealthStatus({
        ok: false,
        message: status ? `Health check failed (HTTP ${status}): ${detail}` : `Cannot reach backend: ${detail}`
      });
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await api.post('/api/auth/login', {
        username: username.trim(),
        password,
      });
      const { token, role: userRole, email: userEmail } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('username', response.data.username);
      localStorage.setItem('email', userEmail);
      localStorage.setItem('role', userRole);
      if (response.data.assignedStoreId) {
        localStorage.setItem('assignedStoreId', String(response.data.assignedStoreId));
        localStorage.setItem('assignedStoreName', response.data.assignedStoreName || '');
      } else {
        localStorage.removeItem('assignedStoreId');
        localStorage.removeItem('assignedStoreName');
      }
      if (response.data.assignedWarehouseId) {
        localStorage.setItem('assignedWarehouseId', String(response.data.assignedWarehouseId));
        localStorage.setItem('assignedWarehouseName', response.data.assignedWarehouseName || '');
      } else {
        localStorage.removeItem('assignedWarehouseId');
        localStorage.removeItem('assignedWarehouseName');
      }

      navigate('/');
    } catch (err) {
      console.error(err);
      setError(formatAuthError(err, 'login'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim().toLowerCase();

    try {
      const [locType, locId] = assignedLocationKey ? assignedLocationKey.split(':') : ['', ''];
      await api.post('/api/auth/register', {
        username: trimmedUsername,
        email: trimmedEmail,
        password,
        role,
        assignedStoreId: locType === 'store' ? parseInt(locId, 10) : null,
        assignedWarehouseId: locType === 'warehouse' ? parseInt(locId, 10) : null
      });
      setSuccess('Account registered successfully! You can now sign in with your username or email.');
      setUsername(trimmedUsername);
      setEmail(trimmedEmail);
      setIsRegistering(false);
      setPassword('');
      setAssignedLocationKey('');
    } catch (err) {
      console.error(err);
      setError(formatAuthError(err, 'register'));
    } finally {
      setLoading(false);
    }
  };

  const prefillCredentials = (userType) => {
    setError('');
    setSuccess('');
    if (userType === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else if (userType === 'west_mgr') {
      setUsername('west_mgr');
      setPassword('west123');
    } else if (userType === 'north_mgr') {
      setUsername('north_mgr');
      setPassword('north123');
    } else {
      setUsername('planner');
      setPassword('planner123');
    }
    setIsRegistering(false);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#020617] overflow-hidden px-4">
      {/* Background Decorative Glow Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none"></div>
      
      <div className="w-full max-w-md glass-panel p-8 rounded-2xl glow-border-indigo relative z-10">
        {/* Brand */}
        <div className="flex flex-col items-center mb-6">
          <div className="p-3.5 bg-indigo-600/20 border border-indigo-500/40 rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.25)] mb-3">
            <BrainCircuit className="text-indigo-400 animate-pulse" size={32} />
          </div>
          <h2 className="font-display font-bold text-2xl text-slate-100 tracking-wider">
            NETWORKIQ
          </h2>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest text-center">
            {isRegistering ? 'Create Account' : 'AI Inventory Optimization Portal'}
          </p>
        </div>

        {/* Error panel */}
        {error && (
          <div className="mb-4 flex items-start space-x-2.5 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
            <ShieldAlert size={16} className="flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Success panel */}
        {success && (
          <div className="mb-4 flex items-start space-x-2.5 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400">
            <CheckCircle size={16} className="flex-shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {slowWarning && (
          <div className="mb-4 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-[11px] text-indigo-300 text-center">
            Waking up the backend server — first request after idle may take a few seconds...
          </div>
        )}

        {isRegistering ? (
          /* Sign Up Form */
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-2.5 text-slate-500" size={16} />
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={50}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose username (3-50 chars)"
                  className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-2.5 text-slate-500" size={16} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 text-slate-500" size={16} />
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={100}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password (min 6 chars)"
                  className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Role Permission
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 text-xs"
              >
                <option value="ROLE_PLANNER">Retail / Warehouse Manager</option>
                <option value="ROLE_ADMIN">System Administrator</option>
              </select>
            </div>

            {role !== 'ROLE_ADMIN' && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Assigned Warehouse / Store (Optional)
                </label>
                <select
                  value={assignedLocationKey}
                  onChange={(e) => setAssignedLocationKey(e.target.value)}
                  className="w-full p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 text-xs"
                >
                  <option value="">All Locations (Global Planner)</option>
                  {locations.warehouses.length > 0 && (
                    <optgroup label="Warehouses">
                      {locations.warehouses.map((w) => (
                        <option key={`warehouse:${w.id}`} value={`warehouse:${w.id}`}>{w.name} ({w.city})</option>
                      ))}
                    </optgroup>
                  )}
                  {locations.stores.length > 0 && (
                    <optgroup label="Retail Stores">
                      {locations.stores.map((s) => (
                        <option key={`store:${s.id}`} value={`store:${s.id}`}>{s.name} ({s.city})</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-slate-100 font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-600/20 active:scale-[0.98] disabled:opacity-50 text-xs"
            >
              <UserPlus size={16} />
              <span>{loading ? 'Registering Account...' : 'Register Account'}</span>
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => { setIsRegistering(false); setError(''); setSuccess(''); }}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-all"
              >
                Already have an account? Sign In
              </button>
            </div>
          </form>
        ) : (
          /* Sign In Form */
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-2.5 text-slate-500" size={16} />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username or email"
                  className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 text-slate-500" size={16} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-slate-100 font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-indigo-600/20 active:scale-[0.98] disabled:opacity-50 text-xs"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              {!loading && <ArrowRight size={16} />}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => { setIsRegistering(true); setError(''); setSuccess(''); }}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-all"
              >
                New to the platform? Register Account
              </button>
            </div>
          </form>
        )}

        {/* Seed helper prefill links */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider text-center mb-2.5">
            Quick-fill seed credentials
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => prefillCredentials('admin')}
              className="py-1.5 bg-slate-900/60 hover:bg-indigo-600/10 border border-slate-800 hover:border-indigo-500/40 text-slate-400 hover:text-indigo-400 rounded-lg text-[10px] font-medium transition-all"
            >
              System Admin
            </button>
            <button
              onClick={() => prefillCredentials('planner')}
              className="py-1.5 bg-slate-900/60 hover:bg-purple-600/10 border border-slate-800 hover:border-purple-500/40 text-slate-400 hover:text-purple-400 rounded-lg text-[10px] font-medium transition-all"
            >
              Global Planner
            </button>
            <button
              onClick={() => prefillCredentials('west_mgr')}
              className="py-1.5 bg-slate-900/60 hover:bg-cyan-600/10 border border-slate-800 hover:border-cyan-500/40 text-slate-400 hover:text-cyan-400 rounded-lg text-[10px] font-medium transition-all"
            >
              West Hub Manager
            </button>
            <button
              onClick={() => prefillCredentials('north_mgr')}
              className="py-1.5 bg-slate-900/60 hover:bg-emerald-600/10 border border-slate-800 hover:border-emerald-500/40 text-slate-400 hover:text-emerald-400 rounded-lg text-[10px] font-medium transition-all"
            >
              North Hub Manager
            </button>
          </div>
          <div className="mt-4 text-center space-y-2">
            <button
              type="button"
              onClick={checkBackendHealth}
              disabled={checkingHealth}
              className="text-[10px] text-slate-400 hover:text-indigo-400 underline underline-offset-2 disabled:opacity-50"
            >
              {checkingHealth ? 'Checking backend & database...' : 'Check Backend Status (/api/health)'}
            </button>
            {healthStatus && (
              <div className={`text-[10px] px-3 py-1.5 rounded-lg border ${healthStatus.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
                {healthStatus.message}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
