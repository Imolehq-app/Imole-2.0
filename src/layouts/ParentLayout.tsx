import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useNavigate } from 'react-router-dom';
import { ParentProfileService } from '../services/parentProfileService';
import { ParentApiClient } from '../services/api/parentApiClient';
import { useParent } from '../hooks/useParent';
import { ParentUnlockPage } from '../pages/parent/ParentUnlockPage';

export const ParentLayout: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useParent();
  const hasToken = ParentApiClient.hasToken();

  // Strict backend token requirement for route protection
  const isAuthorized = isAuthenticated && hasToken;

  const hasPin = ParentProfileService.hasPin();
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return !hasPin || ParentProfileService.isSessionUnlocked();
  });

  // Listen for session expiration to redirect unauthenticated parent to /parent/login
  useEffect(() => {
    const handleSessionExpired = () => {
      navigate('/parent/login', {
        replace: true,
        state: { message: 'Your session has expired. Please log in again.' },
      });
    };

    window.addEventListener('imole:parent:session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('imole:parent:session-expired', handleSessionExpired);
    };
  }, [navigate]);

  // Reject access if no valid backend parent session token exists
  if (!isAuthorized) {
    return <Navigate to="/parent/login" replace />;
  }

  // Preserve PIN lock protection as an additional security layer
  if (hasPin && !isUnlocked) {
    return <ParentUnlockPage onUnlockSuccess={() => setIsUnlocked(true)} />;
  }

  return (
    <div className="min-h-screen bg-[#FFF8F6] font-sans">
      <main className="flex flex-col min-h-screen">
        <Outlet />
      </main>
    </div>
  );
};

export default ParentLayout;
