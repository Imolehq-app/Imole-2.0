import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  X,
  UserCheck,
  UserX,
  KeyRound,
  Filter,
} from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import { AdminApiClient } from '../../services/api/adminApiClient';
import type { AdminUser, AdminRole, CreateAdminPayload, UpdateAdminPayload } from '../../types/adminApi';

export const AdminManagementPage: React.FC = () => {
  const { admin: currentAdmin, isSuperAdmin } = useAdmin();

  // State
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);
  const [deactivatingAdmin, setDeactivatingAdmin] = useState<AdminUser | null>(null);
  const [passwordResetAdmin, setPasswordResetAdmin] = useState<AdminUser | null>(null);

  // Form states for Add Admin
  const [addName, setAddName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addRole, setAddRole] = useState<AdminRole>('content_manager');
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addFormSubmitting, setAddFormSubmitting] = useState(false);
  const [addFormError, setAddFormError] = useState<string | null>(null);

  // Form states for Edit Admin (Role update)
  const [editRole, setEditRole] = useState<AdminRole>('content_manager');
  const [editFormSubmitting, setEditFormSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState<string | null>(null);

  // Form states for Reset Password
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Status toggle submitting state
  const [statusToggleSubmitting, setStatusToggleSubmitting] = useState(false);

  // Fetch admin list
  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await AdminApiClient.getAdmins();
      if (response.success && response.admins) {
        setAdmins(response.admins);
      } else {
        setError(response.message || 'Failed to retrieve administrator list.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error loading administrators.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  // Flash message auto-dismiss
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  // Filtered admin records
  const filteredAdmins = useMemo(() => {
    return admins.filter((a) => {
      const matchesSearch =
        a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = roleFilter === 'all' || a.role === roleFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && a.isActive) ||
        (statusFilter === 'inactive' && !a.isActive);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [admins, searchTerm, roleFilter, statusFilter]);

  // Handle Add Admin submission
  const handleAddAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddFormError(null);

    if (!addName.trim() || !addEmail.trim() || !addPassword) {
      setAddFormError('Please fill in all required fields.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addEmail.trim())) {
      setAddFormError('Please enter a valid email address.');
      return;
    }

    if (addPassword.length < 8) {
      setAddFormError('Temporary password must be at least 8 characters.');
      return;
    }

    setAddFormSubmitting(true);
    try {
      const payload: CreateAdminPayload = {
        name: addName.trim(),
        email: addEmail.trim().toLowerCase(),
        password: addPassword,
        role: addRole,
      };

      const res = await AdminApiClient.createAdmin(payload);
      if (res.success && res.admin) {
        setAdmins((prev) => [res.admin!, ...prev]);
        setSuccessMessage(`Administrator "${res.admin.name}" successfully created.`);
        setIsAddModalOpen(false);
        // Reset form
        setAddName('');
        setAddEmail('');
        setAddPassword('');
        setAddRole('content_manager');
      } else {
        setAddFormError(res.message || 'Failed to create administrator account.');
      }
    } catch (err) {
      setAddFormError(err instanceof Error ? err.message : 'Failed to create administrator.');
    } finally {
      setAddFormSubmitting(false);
    }
  };

  // Handle Edit Admin Role
  const handleEditRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;

    if (currentAdmin && editingAdmin.id === currentAdmin.id) {
      setEditFormError('You cannot modify your own role from this panel.');
      return;
    }

    setEditFormError(null);
    setEditFormSubmitting(true);
    try {
      const payload: UpdateAdminPayload = {
        role: editRole,
      };

      const res = await AdminApiClient.updateAdmin(editingAdmin.id, payload);
      if (res.success && res.admin) {
        setAdmins((prev) => prev.map((a) => (a.id === res.admin!.id ? res.admin! : a)));
        setSuccessMessage(`Role for "${res.admin.name}" updated to ${formatRole(res.admin.role)}.`);
        setEditingAdmin(null);
      } else {
        setEditFormError(res.message || 'Failed to update administrator role.');
      }
    } catch (err) {
      setEditFormError(err instanceof Error ? err.message : 'Failed to update administrator.');
    } finally {
      setEditFormSubmitting(false);
    }
  };

  // Handle Deactivation / Activation confirmation
  const handleConfirmStatusToggle = async () => {
    if (!deactivatingAdmin) return;

    if (currentAdmin && deactivatingAdmin.id === currentAdmin.id) {
      setError('You cannot deactivate your own account.');
      setDeactivatingAdmin(null);
      return;
    }

    setStatusToggleSubmitting(true);
    try {
      const targetState = !deactivatingAdmin.isActive;
      const res = await AdminApiClient.updateAdmin(deactivatingAdmin.id, {
        isActive: targetState,
      });

      if (res.success && res.admin) {
        setAdmins((prev) => prev.map((a) => (a.id === res.admin!.id ? res.admin! : a)));
        setSuccessMessage(
          `Administrator "${res.admin.name}" is now ${targetState ? 'activated' : 'deactivated'}.`
        );
        setDeactivatingAdmin(null);
      } else {
        setError(res.message || 'Failed to update account status.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error changing account status.');
    } finally {
      setStatusToggleSubmitting(false);
    }
  };

  // Handle Password Reset
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordResetAdmin) return;

    if (currentAdmin && passwordResetAdmin.id === currentAdmin.id) {
      setResetError('To change your own password, please use the Settings tab.');
      return;
    }

    if (resetNewPassword.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetError(null);
    setResetSubmitting(true);
    try {
      const res = await AdminApiClient.updateAdmin(passwordResetAdmin.id, {
        password: resetNewPassword,
      });

      if (res.success) {
        setSuccessMessage(`Password reset successfully for "${passwordResetAdmin.name}".`);
        setPasswordResetAdmin(null);
        setResetNewPassword('');
        setResetConfirmPassword('');
      } else {
        setResetError(res.message || 'Failed to reset administrator password.');
      }
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const formatRole = (role: AdminRole): string => {
    return role === 'super_admin' ? 'Super Admin' : 'Content Manager';
  };

  const formatDate = (isoString: string): string => {
    try {
      return new Date(isoString).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return isoString || 'N/A';
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="bg-white rounded-3xl p-10 border border-[#EDE8E1] text-center max-w-xl mx-auto shadow-sm">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">Access Restricted</h2>
        <p className="text-xs text-slate-500 leading-relaxed mb-6">
          Administrator management is restricted to Super Administrators. Your current role is Content Manager.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Admin Accounts</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#B83806]/10 text-[#B83806]">
              {admins.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage administrator accounts, assign access roles, and control platform governance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchAdmins}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddFormError(null);
              setIsAddModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B83806] hover:bg-[#9E3005] text-white text-xs font-bold transition-all shadow-sm shadow-[#B83806]/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Administrator</span>
          </button>
        </div>
      </div>

      {/* Global Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-2xs animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-500 hover:text-emerald-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Global Error Notification */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#EDE8E1] p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search admins by name or email address..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:bg-white focus:ring-2 focus:ring-[#B83806]/10 transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | AdminRole)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-[#B83806] cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="super_admin">Super Admins</option>
            <option value="content_manager">Content Managers</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-[#B83806] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Admins Table */}
      <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xs overflow-hidden">
        {loading && admins.length === 0 ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#B83806] animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-600">Loading administrators...</p>
          </div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800 mb-1">No administrators found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
              {searchTerm || roleFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your search query or filters.'
                : 'No other administrator accounts currently exist.'}
            </p>
            {(searchTerm || roleFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setRoleFilter('all');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Administrator</th>
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6">Account Status</th>
                  <th className="py-3.5 px-6">Created On</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAdmins.map((admin) => {
                  const isCurrent = currentAdmin?.id === admin.id;

                  return (
                    <tr
                      key={admin.id}
                      className={`hover:bg-orange-50/30 transition-colors ${
                        isCurrent ? 'bg-orange-50/20' : ''
                      }`}
                    >
                      {/* Name & Email */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full font-bold flex items-center justify-center text-xs shrink-0 ${
                              admin.role === 'super_admin'
                                ? 'bg-orange-100 text-[#B83806]'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {admin.name ? admin.name.charAt(0).toUpperCase() : 'A'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{admin.name}</span>
                              {isCurrent && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#B83806] text-white">
                                  You
                                </span>
                              )}
                            </div>
                            <span className="text-slate-400 text-[11px] font-medium">{admin.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-4 px-6">
                        {admin.role === 'super_admin' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/60">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                            <span>Super Admin</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200/60">
                            <Shield className="w-3.5 h-3.5 text-blue-600" />
                            <span>Content Manager</span>
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {admin.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>

                      {/* Created On */}
                      <td className="py-4 px-6 text-slate-500 font-medium">
                        {formatDate(admin.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        {isCurrent ? (
                          <span className="text-[11px] text-slate-400 italic">
                            Manage in Settings
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            {/* Change Role Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditFormError(null);
                                setEditRole(admin.role);
                                setEditingAdmin(admin);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition-colors cursor-pointer"
                              title="Change Role"
                            >
                              Role
                            </button>

                            {/* Reset Password Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setResetError(null);
                                setResetNewPassword('');
                                setResetConfirmPassword('');
                                setPasswordResetAdmin(admin);
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
                              title="Reset Password"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>

                            {/* Activate / Deactivate Toggle Button */}
                            <button
                              type="button"
                              onClick={() => setDeactivatingAdmin(admin)}
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                admin.isActive
                                  ? 'border-rose-200 hover:bg-rose-50 text-rose-600'
                                  : 'border-emerald-200 hover:bg-emerald-50 text-emerald-600'
                              }`}
                              title={admin.isActive ? 'Deactivate account' : 'Activate account'}
                            >
                              {admin.isActive ? (
                                <UserX className="w-3.5 h-3.5" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          MODAL: ADD ADMINISTRATOR (POST /admin/admins)
      ======================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-md overflow-hidden animate-scaleIn">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#B83806] flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Add Administrator</h3>
                  <p className="text-[11px] text-slate-400">Create a new admin user account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAdminSubmit} className="p-6 space-y-4">
              {addFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addFormError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g. Samuel Adekunle"
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="e.g. samuel@imole.ng"
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Temporary Password (min 8 chars)
                </label>
                <div className="relative">
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAddPassword(!showAddPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showAddPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Assigned Role</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddRole('content_manager')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      addRole === 'content_manager'
                        ? 'border-[#B83806] bg-orange-50/50 ring-1 ring-[#B83806]'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                      <Shield className="w-3.5 h-3.5 text-blue-600" />
                      <span>Content Manager</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Challenges &amp; Translations</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAddRole('super_admin')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      addRole === 'super_admin'
                        ? 'border-[#B83806] bg-orange-50/50 ring-1 ring-[#B83806]'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                      <span>Super Admin</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Full system governance</p>
                  </button>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addFormSubmitting}
                  className="px-5 py-2.5 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {addFormSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: EDIT ADMINISTRATOR ROLE (PATCH /admin/admins/{id})
      ======================================================== */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-md overflow-hidden animate-scaleIn">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">Change Role</h3>
                <p className="text-[11px] text-slate-400">Modify privileges for {editingAdmin.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditRoleSubmit} className="p-6 space-y-4">
              {editFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editFormError}</span>
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setEditRole('content_manager')}
                  className={`w-full p-3.5 rounded-2xl border text-left cursor-pointer transition-all flex items-start justify-between ${
                    editRole === 'content_manager'
                      ? 'border-[#B83806] bg-orange-50/50 ring-1 ring-[#B83806]'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                      <Shield className="w-4 h-4 text-blue-600" />
                      <span>Content Manager</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Can manage challenges and translations. Cannot access analytics or manage other admins.
                    </p>
                  </div>
                  {editRole === 'content_manager' && (
                    <CheckCircle2 className="w-4 h-4 text-[#B83806] shrink-0 ml-2" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setEditRole('super_admin')}
                  className={`w-full p-3.5 rounded-2xl border text-left cursor-pointer transition-all flex items-start justify-between ${
                    editRole === 'super_admin'
                      ? 'border-[#B83806] bg-orange-50/50 ring-1 ring-[#B83806]'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                      <ShieldCheck className="w-4 h-4 text-amber-600" />
                      <span>Super Admin</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Full access: challenges, translations, analytics, admin management, and password resets.
                    </p>
                  </div>
                  {editRole === 'super_admin' && (
                    <CheckCircle2 className="w-4 h-4 text-[#B83806] shrink-0 ml-2" />
                  )}
                </button>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingAdmin(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editFormSubmitting}
                  className="px-5 py-2.5 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {editFormSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Role</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: RESET PASSWORD (PATCH /admin/admins/{id})
      ======================================================== */}
      {passwordResetAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-md overflow-hidden animate-scaleIn">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Reset Password</h3>
                  <p className="text-[11px] text-slate-400">Set new password for {passwordResetAdmin.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordResetAdmin(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="p-6 space-y-4">
              {resetError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  New Password (min 8 characters)
                </label>
                <div className="relative">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword(!showResetPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#B83806] focus:ring-1 focus:ring-[#B83806]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPasswordResetAdmin(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetSubmitting}
                  className="px-5 py-2.5 text-xs font-bold bg-[#B83806] hover:bg-[#9E3005] text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {resetSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Reset Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: DEACTIVATE / ACTIVATE CONFIRMATION (PATCH /admin/admins/{id})
      ======================================================== */}
      {deactivatingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#EDE8E1] shadow-2xl w-full max-w-md overflow-hidden p-6 animate-scaleIn">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                deactivatingAdmin.isActive
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {deactivatingAdmin.isActive ? (
                <ShieldAlert className="w-6 h-6" />
              ) : (
                <UserCheck className="w-6 h-6" />
              )}
            </div>

            <h3 className="text-base font-black text-slate-900 mb-2">
              {deactivatingAdmin.isActive
                ? `Deactivate ${deactivatingAdmin.name}?`
                : `Activate ${deactivatingAdmin.name}?`}
            </h3>

            <p className="text-xs text-slate-500 leading-relaxed mb-6">
              {deactivatingAdmin.isActive
                ? `Deactivating this administrator account will revoke their active session and immediately prevent them from signing in or accessing the admin panel.`
                : `Activating this account will allow ${deactivatingAdmin.name} to sign in again with their credentials.`}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeactivatingAdmin(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStatusToggle}
                disabled={statusToggleSubmitting}
                className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2 ${
                  deactivatingAdmin.isActive
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {statusToggleSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {deactivatingAdmin.isActive ? 'Deactivate Account' : 'Activate Account'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminManagementPage;
