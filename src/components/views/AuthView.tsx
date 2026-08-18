import React, { useState } from 'react';
import { Flame, Lock, Mail, User, ShieldCheck, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const AuthView: React.FC = () => {
  const [tab, setTab] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const { login, signUp, resetPassword, demoAdminLogin } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (tab === 'login') {
      const { error } = await login(email, password);
      if (error) {
        toastError('Login Failed', error);
      } else {
        toastSuccess('Welcome to MUNAJ Admin', 'Authenticated successfully');
      }
    } else if (tab === 'signup') {
      if (!fullName.trim()) {
        toastError('Missing Name', 'Please enter your full name');
        setLoading(false);
        return;
      }
      const { error } = await signUp(email, password, fullName);
      if (error) {
        toastError('Sign Up Failed', error);
      } else {
        toastSuccess('Account Created', 'Please check your email for confirmation or log in.');
        setTab('login');
      }
    } else if (tab === 'forgot') {
      const { error } = await resetPassword(email);
      if (error) {
        toastError('Reset Failed', error);
      } else {
        setResetSent(true);
        toastSuccess('Reset Link Sent', 'Check your email inbox for password reset instructions.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col justify-center items-center p-4 relative overflow-hidden text-zinc-100">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-amber-600/5 rounded-full blur-2xl pointer-events-none" />

      {/* Main Card */}
      <div className="w-full max-w-md bg-zinc-900/90 border border-zinc-800 backdrop-blur-xl rounded-3xl p-8 shadow-2xl relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-400 text-zinc-950 shadow-xl shadow-amber-500/20 mb-3 ring-8 ring-amber-500/10">
            <Flame className="w-8 h-8 text-zinc-950" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-2">
            MUNAJ <span className="text-amber-400">ADMIN</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Food Ordering & Restaurant Operations Portal
          </p>
        </div>

        {/* Tabs */}
        <div className="flex rounded-xl bg-zinc-950/80 p-1 mb-6 border border-zinc-800/80 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setResetSent(false);
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              tab === 'login'
                ? 'bg-amber-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setResetSent(false);
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              tab === 'signup'
                ? 'bg-amber-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('forgot');
              setResetSent(false);
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              tab === 'forgot'
                ? 'bg-amber-500 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Reset
          </button>
        </div>

        {resetSent ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-white">Reset Link Dispatched</h3>
            <p className="text-xs text-zinc-400">
              We sent password reset instructions to <span className="text-zinc-200 font-semibold">{email}</span>.
            </p>
            <button
              onClick={() => {
                setTab('login');
                setResetSent(false);
              }}
              className="text-xs text-amber-400 font-semibold hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Chief Administrator"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@munaj.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                />
              </div>
            </div>

            {tab !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-zinc-300">Password</label>
                  {tab === 'login' && (
                    <button
                      type="button"
                      onClick={() => setTab('forgot')}
                      className="text-[11px] text-amber-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all active:scale-[0.99] disabled:opacity-50 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
              ) : (
                <>
                  <span>
                    {tab === 'login'
                      ? 'Sign In to Dashboard'
                      : tab === 'signup'
                      ? 'Register Admin Account'
                      : 'Send Password Reset Link'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Instant Review Access */}
        <div className="mt-6 pt-6 border-t border-zinc-800/80">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5">
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs mb-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Instant Review Mode</span>
            </div>
            <p className="text-[11px] text-zinc-400 mb-2.5 leading-relaxed">
              Explore the full administrative restaurant dashboard with live database synchronization.
            </p>
            <button
              type="button"
              onClick={() => {
                demoAdminLogin();
                toastSuccess('Logged in as Super Admin', 'Authenticated successfully.');
              }}
              className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold rounded-xl border border-zinc-700 flex items-center justify-center gap-2 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Enter Admin Dashboard</span>
            </button>
          </div>
        </div>

        {/* Footer Notice */}
        <div className="mt-6 text-center text-[10px] text-zinc-500 flex items-center justify-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>MUNAJ Operations & Restaurant Management Portal • Secure Access</span>
        </div>
      </div>
    </div>
  );
};
