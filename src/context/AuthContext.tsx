import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types/database';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  updateAdminProfile: (updates: Partial<Profile>) => Promise<{ error?: string }>;
  demoAdminLogin: () => void;
  isDemoMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return localStorage.getItem('munaj_admin_preview_mode') === 'true';
  });

  const fetchProfile = async (userId: string, userEmail?: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (data) {
        // If profile exists, check if role needs promotion to admin
        if (data.role !== 'admin' && data.role !== 'superadmin' && data.role !== 'manager') {
          // Attempt to update role to admin for portal access
          try {
            await supabase
              .from('profiles')
              .update({ role: 'admin', updated_at: new Date().toISOString() })
              .eq('id', userId);
            setProfile({ ...data, role: 'admin' } as Profile);
            return;
          } catch {
            // Keep existing role
          }
        }
        setProfile(data as Profile);
      } else {
        // Create initial admin profile record if missing
        const newProfile: Partial<Profile> = {
          id: userId,
          full_name: userEmail?.split('@')[0] || 'Administrator',
          email: userEmail || null,
          phone: null,
          avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          role: 'admin',
          status: 'active',
        };

        const { data: inserted, error: insertErr } = await supabase
          .from('profiles')
          .upsert(newProfile, { onConflict: 'id' })
          .select()
          .maybeSingle();

        if (inserted) {
          setProfile(inserted as Profile);
        } else {
          setProfile({
            ...newProfile,
            created_at: new Date().toISOString(),
          } as Profile);
        }
      }
    } catch {
      // Fallback local representation if profiles table has strict RLS
      setProfile({
        id: userId,
        full_name: userEmail?.split('@')[0] || 'Admin User',
        email: userEmail || 'admin@munaj.com',
        phone: null,
        avatar_url: null,
        role: 'admin',
        status: 'active',
        created_at: new Date().toISOString(),
      });
    }
  };

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id, session.user.email);
      } else if (isDemoMode) {
        setProfile({
          id: '00000000-0000-0000-0000-000000000001',
          full_name: 'Munaj Super Admin',
          email: 'admin@munaj.com',
          phone: '+1 (555) 019-2834',
          avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
          role: 'superadmin',
          status: 'active',
          created_at: new Date().toISOString(),
        });
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setIsDemoMode(false);
        localStorage.removeItem('munaj_admin_preview_mode');
        await fetchProfile(session.user.id, session.user.email);
      } else if (!isDemoMode) {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isDemoMode]);

  const login = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      if (data.user) {
        setIsDemoMode(false);
        localStorage.removeItem('munaj_admin_preview_mode');
        await fetchProfile(data.user.id, data.user.email);
      }

      return {};
    } catch (err: any) {
      return { error: err?.message || 'Failed to sign in' };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: 'admin',
          },
        },
      });

      if (error) return { error: error.message };

      if (data.user) {
        // Attempt to write to profiles table
        try {
          await supabase.from('profiles').insert({
            id: data.user.id,
            full_name: fullName,
            email: email,
            role: 'admin',
            status: 'active',
            created_at: new Date().toISOString(),
          });
        } catch {}
      }

      return {};
    } catch (err: any) {
      return { error: err?.message || 'Failed to sign up' };
    }
  };

  const logout = async () => {
    setIsDemoMode(false);
    localStorage.removeItem('munaj_admin_preview_mode');
    setUser(null);
    setSession(null);
    setProfile(null);
    try {
      await supabase.auth.signOut();
    } catch {}
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) return { error: error.message };
      return {};
    } catch (err: any) {
      return { error: err?.message || 'Password reset request failed' };
    }
  };

  const updateAdminProfile = async (updates: Partial<Profile>) => {
    if (!profile) return { error: 'No active profile' };
    try {
      if (user) {
        const { error } = await supabase
          .from('profiles')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', profile.id);

        if (error) throw error;
      }
      setProfile((prev) => (prev ? { ...prev, ...updates } : null));
      return {};
    } catch (err: any) {
      return { error: err?.message || 'Failed to update profile' };
    }
  };

  const demoAdminLogin = () => {
    setIsDemoMode(true);
    localStorage.setItem('munaj_admin_preview_mode', 'true');
    setProfile({
      id: '00000000-0000-0000-0000-000000000001',
      full_name: 'Munaj Super Admin',
      email: 'admin@munaj.com',
      phone: '+1 (555) 019-2834',
      avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
      role: 'superadmin',
      status: 'active',
      created_at: new Date().toISOString(),
    });
  };

  const isAdmin = Boolean(
    (profile && (profile.role === 'admin' || profile.role === 'superadmin' || profile.role === 'manager' || profile.role === 'staff')) ||
    isDemoMode
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAdmin,
        loading,
        login,
        signUp,
        logout,
        resetPassword,
        updateAdminProfile,
        demoAdminLogin,
        isDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
