import React, { useState } from 'react';
import { User, ShieldCheck, Mail, Phone, Lock, Save, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ImageUploader } from '../ui/ImageUploader';
import { useToast } from '../../context/ToastContext';

export const AdminProfileView: React.FC = () => {
  const { profile, updateAdminProfile, resetPassword } = useAuth();
  const { success, error } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || 'Chief Administrator');
  const [phone, setPhone] = useState(profile?.phone || '+234 801 234 5678');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [saving, setSaving] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      error('Name required', 'Please enter your administrator name');
      return;
    }

    setSaving(true);
    try {
      const res = await updateAdminProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        avatar_url: avatarUrl || null,
      });

      if (res?.error) {
        error('Update Failed', res.error);
      } else {
        success(
          'Profile Updated',
          'Your administrator profile and greeting have been updated across the dashboard.'
        );
      }
    } catch (err: any) {
      error('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!profile?.email) {
      error('No Email', 'No email address linked to this profile.');
      return;
    }
    const { error: resetErr } = await resetPassword(profile.email);
    if (resetErr) {
      error('Reset Error', resetErr);
    } else {
      setResetRequested(true);
      success('Reset Email Sent', `Password reset instructions sent to ${profile.email}`);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <User className="w-5 h-5 text-amber-500" />
            <span>Administrator Account Profile</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Personalize your identity, staff contact numbers, profile photo, and password security
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Summary Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs flex flex-col items-center text-center">
          <div className="relative mb-4">
            <img
              src={
                avatarUrl ||
                profile?.avatar_url ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'
              }
              alt="Admin Profile"
              className="w-24 h-24 rounded-3xl object-cover border-4 border-amber-500/20 shadow-xl"
            />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-900 flex items-center justify-center text-white" />
          </div>

          <h3 className="text-base font-bold text-zinc-900 dark:text-white">
            {fullName || profile?.full_name || 'Admin'}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">{profile?.email || 'admin@munaj.com'}</p>

          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{profile?.role || 'Super Admin'}</span>
          </div>

          <div className="w-full mt-6 pt-6 border-t border-zinc-100 dark:border-zinc-800 text-left space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
            <div className="flex justify-between">
              <span>Account Status:</span>
              <span className="font-semibold text-emerald-500">Active & Verified</span>
            </div>
            <div className="flex justify-between">
              <span>Access Tier:</span>
              <span className="font-semibold text-amber-500">Full Operations Access</span>
            </div>
          </div>
        </div>

        {/* Right Column: Edit Profile Form */}
        <div className="md:col-span-2 space-y-6">
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-5"
          >
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Profile Details</h3>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Full Display Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Chief Operations Officer"
                  className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    disabled
                    value={profile?.email || 'admin@munaj.com'}
                    className="w-full pl-9 pr-3 py-2 bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-400 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Contact Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 801 234 5678"
                    className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            <ImageUploader
              value={avatarUrl}
              onChange={(url) => setAvatarUrl(url)}
              bucket="avatars"
              label="Profile Photo / Staff Avatar"
              aspectRatio="square"
            />

            <div className="flex justify-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-md shadow-amber-500/20 disabled:opacity-50 transition-transform active:scale-95"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Save Profile Changes</span>
              </button>
            </div>
          </form>

          {/* Security & Password Reset */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-500" />
              <span>Password & Security Management</span>
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Click below to dispatch a secure password reset link to your registered administrator email address.
            </p>

            {resetRequested ? (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Password reset dispatch sent to your inbox. Please check your email.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePasswordReset}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 transition-colors"
              >
                Send Password Reset Email
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
