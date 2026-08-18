import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthView } from './components/views/AuthView';
import { AdminLayout } from './components/layout/AdminLayout';
import { Utensils } from 'lucide-react';

const AppContent: React.FC = () => {
  const { session, loading, isDemoMode } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-4 text-white">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center animate-pulse">
            <Utensils className="w-8 h-8 text-amber-500" />
          </div>
          <div className="absolute -inset-2 rounded-3xl border border-amber-500/20 animate-ping" />
        </div>
        <div className="text-center space-y-1">
          <h2 className="text-sm font-bold tracking-wider uppercase text-zinc-300">
            MUNAJ Admin Portal
          </h2>
          <p className="text-xs text-zinc-500 font-mono">Connecting to Supabase...</p>
        </div>
      </div>
    );
  }

  // If authenticated or demo mode active, show full Admin Panel
  if (session || isDemoMode) {
    return <AdminLayout />;
  }

  // Otherwise show Login & Authentication view
  return <AuthView />;
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
