import React, { createContext, useState, useEffect, useCallback } from 'react';
import type {
  AdminUser,
  AdminRole,
  AdminLoginPayload,
  AdminLoginResponse,
  ChangePasswordPayload,
  ChangePasswordResponse,
} from '../types/adminApi';
import { AdminApiClient } from '../services/api/adminApiClient';

const ADMIN_USER_KEY = 'imole_v1_admin_user';

export interface AdminContextType {
  admin: AdminUser | null;
  isAuthenticated: boolean;
  role: AdminRole | null;
  isSuperAdmin: boolean;
  isContentManager: boolean;
  isLoading: boolean;
  error: string | null;
  login: (payload: AdminLoginPayload) => Promise<AdminLoginResponse>;
  logout: () => void;
  refreshAdmin: () => Promise<void>;
  changePassword: (payload: ChangePasswordPayload) => Promise<ChangePasswordResponse>;
}

export const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    try {
      const stored = localStorage.getItem(ADMIN_USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    AdminApiClient.hasToken()
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const role: AdminRole | null = admin?.role || null;
  const isSuperAdmin = role === 'super_admin';
  const isContentManager = role === 'content_manager';

  // Logout method: clears ONLY admin auth, preserving Parent and Child authentication
  const logout = useCallback(() => {
    AdminApiClient.logout();
    setAdmin(null);
    setIsAuthenticated(false);
    setError(null);
    try {
      localStorage.removeItem(ADMIN_USER_KEY);
    } catch {
      // storage error ignored
    }
  }, []);

  // Synchronize admin session with backend GET /admin/me
  const refreshAdmin = useCallback(async () => {
    if (!AdminApiClient.hasToken()) {
      setIsLoading(false);
      setIsAuthenticated(false);
      setAdmin(null);
      return;
    }

    try {
      const res = await AdminApiClient.getMe();
      if (res.success && res.admin) {
        // Enforce account active status
        if (!res.admin.isActive) {
          logout();
          setError('Your administrator account has been deactivated. Please contact a Super Administrator.');
          return;
        }

        setAdmin(res.admin);
        setIsAuthenticated(true);
        setError(null);
        try {
          localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(res.admin));
        } catch {
          // storage error ignored
        }
      } else {
        // 401 or invalid session
        logout();
      }
    } catch (err) {
      console.warn('[AdminContext] Failed to fetch current admin:', err);
      // Keep cached session if temporary offline, otherwise logout on auth errors
      if ((err as Error)?.message?.includes('401')) {
        logout();
      }
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  // Initial session restoration on mount
  useEffect(() => {
    refreshAdmin();
  }, [refreshAdmin]);

  // Listen for admin session expiration events without affecting parent or child
  useEffect(() => {
    const unsubscribe = AdminApiClient.onSessionExpired(() => {
      logout();
      setError('Your admin session has expired. Please sign in again.');
    });
    return unsubscribe;
  }, [logout]);

  // Login handler
  const login = useCallback(
    async (payload: AdminLoginPayload): Promise<AdminLoginResponse> => {
      setError(null);
      setIsLoading(true);

      try {
        const res = await AdminApiClient.login(payload);
        if (res.success && res.token) {
          // Immediately validate and fetch full admin profile via GET /admin/me
          const meRes = await AdminApiClient.getMe();
          if (meRes.success && meRes.admin) {
            if (!meRes.admin.isActive) {
              logout();
              const inactiveMsg = 'This administrator account is deactivated. Contact a Super Administrator.';
              setError(inactiveMsg);
              return { success: false, message: inactiveMsg };
            }

            setAdmin(meRes.admin);
            setIsAuthenticated(true);
            try {
              localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(meRes.admin));
            } catch {
              // storage error ignored
            }
            return res;
          }

          // Fallback if /admin/me fails but login succeeded
          if (res.admin) {
            const partialAdmin: AdminUser = {
              id: res.admin.id,
              name: res.admin.name,
              email: payload.email,
              role: res.admin.role,
              isActive: true,
              createdAt: new Date().toISOString(),
            };
            setAdmin(partialAdmin);
            setIsAuthenticated(true);
            try {
              localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(partialAdmin));
            } catch {
              // storage error ignored
            }
          }
        } else {
          setError(res.message || 'Invalid administrator credentials.');
        }
        return res;
      } catch (err) {
        const msg = (err as Error)?.message || 'Admin authentication failed. Please try again.';
        setError(msg);
        return { success: false, message: msg };
      } finally {
        setIsLoading(false);
      }
    },
    [logout]
  );

  // Password change handler
  const changePassword = useCallback(
    async (payload: ChangePasswordPayload): Promise<ChangePasswordResponse> => {
      return AdminApiClient.changePassword(payload);
    },
    []
  );

  return (
    <AdminContext.Provider
      value={{
        admin,
        isAuthenticated,
        role,
        isSuperAdmin,
        isContentManager,
        isLoading,
        error,
        login,
        logout,
        refreshAdmin,
        changePassword,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};
