import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import type { AdminRole } from '../../types/adminApi';

interface AdminProtectedRouteProps {
  children?: React.ReactNode;
}

/**
 * Route guard that ensures the user is an authenticated and active admin.
 */
export const AdminProtectedRoute: React.FC<AdminProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading, admin } = useAdmin();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#FAF8F5] p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-[#FFF1ED] flex items-center justify-center mb-4 shadow-sm animate-pulse">
          <Loader2 className="w-8 h-8 text-[#B83806] animate-spin" />
        </div>
        <p className="text-sm font-bold text-slate-800">Verifying Administrator Session...</p>
        <p className="text-xs text-slate-400 mt-1">Please wait a moment.</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (admin && !admin.isActive) {
    return <Navigate to="/admin/login" state={{ error: 'Account deactivated' }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};

interface AdminRoleRouteProps {
  allowedRoles: AdminRole[];
  children?: React.ReactNode;
}

/**
 * Route guard that ensures the authenticated admin has the required role (e.g. super_admin).
 */
export const AdminRoleRoute: React.FC<AdminRoleRouteProps> = ({ allowedRoles, children }) => {
  const { admin, role } = useAdmin();

  if (!admin || !role || !allowedRoles.includes(role)) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-5 shadow-xs">
          <ShieldAlert className="w-9 h-9 stroke-[1.8]" />
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight mb-2">
          Access Restricted
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
          You do not have permission to access this module. This section requires{' '}
          <strong className="text-slate-900">
            {allowedRoles.map((r) => (r === 'super_admin' ? 'Super Administrator' : 'Content Manager')).join(' or ')}
          </strong>{' '}
          privileges.
        </p>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold mb-6">
          <span>Your current role:</span>
          <span className="font-bold text-[#B83806] uppercase tracking-wide">
            {role === 'super_admin' ? 'Super Admin' : 'Content Manager'}
          </span>
        </div>

        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#B83806] text-white text-xs font-bold hover:bg-[#9A2F05] transition-colors shadow-sm shadow-[#B83806]/20 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Admin Overview</span>
          </Link>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
};
