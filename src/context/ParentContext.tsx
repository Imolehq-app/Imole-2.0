import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type {
  BackendParentUser,
  LinkedChild,
  ParentLoginPayload,
  ParentLoginResponse,
  ParentRegisterPayload,
  ParentRegisterResponse,
  ParentVerifyEmailPayload,
  ParentVerifyEmailResponse,
  ParentResendOtpPayload,
  ParentResendOtpResponse,
  LinkChildResponse,
  GetChildProgressResponse,
  ShareCardData,
  BackendCertificateItem,
  ChallengeHistoryItem,
  BackendSubscriptionStatus,
  ParentEntitlements,
  CancelSubscriptionResponse,
} from '../types/parentApi';
import { ParentApiClient } from '../services/api/parentApiClient';
import { ParentContext } from './ParentContextObject';

const PARENT_USER_KEY = 'imole_v1_parent_user';
const PARENT_CHILDREN_KEY = 'imole_v1_parent_children';
const SELECTED_CHILD_KEY = 'imole_v1_parent_selected_child';
const PARENT_SUBSCRIPTION_KEY = 'imole_v1_parent_subscription';
const PARENT_FOCUS_BY_CHILD_KEY = 'imole_v1_parent_focus_by_child';

function parseJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export const ParentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [parent, setParent] = useState<BackendParentUser | null>(() => {
    try {
      const saved = localStorage.getItem(PARENT_USER_KEY);
      if (saved) return JSON.parse(saved);

      // Reconstruct parent identity from token if stored parent object was cleared
      const token = ParentApiClient.getToken();
      if (token) {
        const payload = parseJwtPayload(token);
        if (payload) {
          const recovered: BackendParentUser = {
            id: String(payload.id || payload._id || payload.sub || ''),
            name: String(payload.name || payload.UserName || 'Parent Account'),
            email: payload.email ? String(payload.email) : undefined,
            phone: payload.phone ? String(payload.phone) : undefined,
          };
          try {
            localStorage.setItem(PARENT_USER_KEY, JSON.stringify(recovered));
          } catch {
            // storage failure handled
          }
          return recovered;
        }
      }
      return null;
    } catch {
      return null;
    }
  });

  const [childrenList, setChildrenList] = useState<LinkedChild[]>(() => {
    try {
      const saved = localStorage.getItem(PARENT_CHILDREN_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedChildId, setSelectedChildIdState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SELECTED_CHILD_KEY) || null;
    } catch {
      return null;
    }
  });

  // Backend subscription state
  const [subscription, setSubscription] = useState<BackendSubscriptionStatus | null>(() => {
    try {
      const saved = localStorage.getItem(PARENT_SUBSCRIPTION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoadingSubscription, setIsLoadingSubscription] = useState<boolean>(false);

  // Focus area mapping per child ID
  const [focusAreas, setFocusAreas] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(PARENT_FOCUS_BY_CHILD_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [progressData, setProgressData] = useState<GetChildProgressResponse | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [shareCardData, setShareCardData] = useState<ShareCardData | null>(null);
  const [shareCardError, setShareCardError] = useState<string | null>(null);
  const [certificates, setCertificates] = useState<BackendCertificateItem[]>([]);
  const [certificatesError, setCertificatesError] = useState<string | null>(null);

  const [isLoadingChildren, setIsLoadingChildren] = useState<boolean>(false);
  const [isLoadingProgress, setIsLoadingProgress] = useState<boolean>(false);
  const [isLoadingShareCard, setIsLoadingShareCard] = useState<boolean>(false);
  const [isLoadingCertificates, setIsLoadingCertificates] = useState<boolean>(false);

  const [challengeHistory, setChallengeHistory] = useState<ChallengeHistoryItem[]>([]);
  const [isLoadingChallengeHistory, setIsLoadingChallengeHistory] = useState<boolean>(false);

  // Reference to track active selected child and prevent stale async race conditions
  const activeChildIdRef = useRef<string | null>(selectedChildId);

  // Authenticated state is strictly tied to backend token presence
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => ParentApiClient.hasToken());

  // Listen for session expiration events (e.g. HTTP 401 on protected requests)
  useEffect(() => {
    const unsubscribe = ParentApiClient.onSessionExpired(() => {
      setIsAuthenticated(false);
      setParent(null);
      setSubscription(null);
      setFocusAreas({});
      setChildrenList([]);
      setSelectedChildIdState(null);
      activeChildIdRef.current = null;
      setProgressData(null);
      setProgressError(null);
      setShareCardData(null);
      setShareCardError(null);
      setCertificates([]);
      setCertificatesError(null);
      setChallengeHistory([]);

      try {
        localStorage.removeItem(PARENT_SUBSCRIPTION_KEY);
        localStorage.removeItem(PARENT_FOCUS_BY_CHILD_KEY);
      } catch {
        // Storage access failure handled gracefully
      }
    });

    return unsubscribe;
  }, []);

  // Centralized subscription entitlements calculated from backend state
  const entitlements = useMemo<ParentEntitlements>(() => {
    const plan = subscription?.plan || 'freemium';
    const status = subscription?.status || 'inactive';
    const expiresAt = subscription?.currentPeriodEndsAt || null;

    // Grace period check: subscription is cancelled but the paid period has not yet expired
    const isCancelledWithGracePeriod = Boolean(
      status === 'cancelled' &&
      expiresAt &&
      new Date(expiresAt).getTime() > Date.now()
    );

    const isPeriodValid = Boolean(
      expiresAt ? new Date(expiresAt).getTime() > Date.now() : true
    );

    // Backend is the source of truth for Premium access
    const isPremium = Boolean(
      subscription?.isPremium ||
      (plan === 'premium' && (status === 'active' || isCancelledWithGracePeriod) && isPeriodValid)
    );

    const maxChildren = isPremium ? 10 : 1;
    const currentChildCount = childrenList.length;

    // A Freemium parent can link only ONE child. Premium parents can link multiple children.
    const canLinkChild = isPremium ? currentChildCount < maxChildren : currentChildCount < 1;
    const canSetFocusAreas = isPremium;

    return {
      plan,
      status,
      isPremium,
      canLinkChild,
      maxChildren,
      currentChildCount,
      canSetFocusAreas,
      isCancelledWithGracePeriod,
      expiresAt,
    };
  }, [subscription, childrenList.length]);

  const setSelectedChildId = useCallback((id: string) => {
    activeChildIdRef.current = id;
    setSelectedChildIdState((prevId) => {
      // Clear previous child's cached data immediately to prevent stale information display
      if (prevId !== id) {
        setProgressData(null);
        setProgressError(null);
        setShareCardData(null);
        setShareCardError(null);
        setCertificates([]);
        setCertificatesError(null);
        setChallengeHistory([]);
      }
      return id;
    });

    try {
      localStorage.setItem(SELECTED_CHILD_KEY, id);
    } catch {
      // Storage access failure handled gracefully
    }
  }, []);

  const selectedChild = useMemo(() => {
    if (!childrenList.length) return null;
    if (!selectedChildId) return childrenList[0];
    return childrenList.find((c) => c._id === selectedChildId) || childrenList[0];
  }, [childrenList, selectedChildId]);

  // Keep activeChildIdRef and selectedChildId in sync with available children
  useEffect(() => {
    activeChildIdRef.current = selectedChildId;
  }, [selectedChildId]);

  useEffect(() => {
    if (childrenList.length > 0) {
      if (!selectedChildId || !childrenList.some((c) => c._id === selectedChildId)) {
        setSelectedChildId(childrenList[0]._id);
      }
    } else {
      setSelectedChildIdState(null);
      activeChildIdRef.current = null;
      try {
        localStorage.removeItem(SELECTED_CHILD_KEY);
      } catch {
        // Storage access failure handled gracefully
      }
    }
  }, [childrenList, selectedChildId, setSelectedChildId]);

  // Set focus area for an individual child
  const setChildFocusArea = useCallback((childId: string, focusArea: string) => {
    setFocusAreas((prev) => {
      const updated = { ...prev, [childId]: focusArea };
      try {
        localStorage.setItem(PARENT_FOCUS_BY_CHILD_KEY, JSON.stringify(updated));
      } catch {
        // Storage access failure handled gracefully
      }
      return updated;
    });
  }, []);

  // Refresh linked children list from backend
  const refreshChildren = useCallback(async () => {
    if (!ParentApiClient.hasToken()) return;
    setIsLoadingChildren(true);
    try {
      const res = await ParentApiClient.getChildren();
      if (res.success && Array.isArray(res.children)) {
        const normalized: LinkedChild[] = res.children.map((c: any) => {
          const rawName = (c.name && typeof c.name === 'string') ? c.name.trim() : '';
          const firstName = (c.FirstName && typeof c.FirstName === 'string') ? c.FirstName.trim() : '';
          const lastName = (c.LastName && typeof c.LastName === 'string') ? c.LastName.trim() : '';
          const fullFirstLast = `${firstName} ${lastName}`.trim();
          const userName = c.UserName || c.anonymousUsername || '';
          const displayName = rawName.length > 0 ? rawName : (fullFirstLast.length > 0 ? fullFirstLast : (userName.length > 0 ? userName : 'Child'));

          return {
            _id: c._id,
            name: displayName,
            UserName: userName,
            anonymousUsername: c.anonymousUsername || userName,
            age: typeof c.age === 'number' ? c.age : 10,
            FirstName: firstName || undefined,
            LastName: lastName || undefined,
          };
        });

        setChildrenList(normalized);
        try {
          localStorage.setItem(PARENT_CHILDREN_KEY, JSON.stringify(normalized));
        } catch {
          // Storage access failure handled gracefully
        }
      }
    } catch (err) {
      console.warn('[ParentContext] Failed to fetch children:', err);
    } finally {
      setIsLoadingChildren(false);
    }
  }, []);

  // Refresh subscription status from backend
  const refreshSubscription = useCallback(async () => {
    if (!ParentApiClient.hasToken()) return;
    setIsLoadingSubscription(true);
    try {
      const res = await ParentApiClient.getSubscription();
      if (res.success && res.subscription) {
        setSubscription(res.subscription);
        try {
          localStorage.setItem(PARENT_SUBSCRIPTION_KEY, JSON.stringify(res.subscription));
        } catch {
          // Storage access failure handled gracefully
        }
      }
    } catch (err) {
      console.warn('[ParentContext] Failed to fetch subscription:', err);
    } finally {
      setIsLoadingSubscription(false);
    }
  }, []);

  // Cancel subscription with backend confirmation
  const cancelSubscription = useCallback(async (): Promise<CancelSubscriptionResponse> => {
    const res = await ParentApiClient.cancelSubscription();
    if (res.success && res.subscription) {
      setSubscription(res.subscription);
      try {
        localStorage.setItem(PARENT_SUBSCRIPTION_KEY, JSON.stringify(res.subscription));
      } catch {
        // Storage access failure handled gracefully
      }
    }
    return res;
  }, []);

  // Activate premium subscription immediately upon successful card checkout
  const activatePremium = useCallback((plan: 'yearly' | 'monthly' = 'yearly') => {
    const renewsOn = new Date();
    if (plan === 'yearly') renewsOn.setFullYear(renewsOn.getFullYear() + 1);
    else renewsOn.setMonth(renewsOn.getMonth() + 1);

    const activeSub: BackendSubscriptionStatus = {
      plan: 'premium',
      status: 'active',
      isPremium: true,
      autoRenew: true,
      currentPeriodEndsAt: renewsOn.toISOString(),
    };

    setSubscription(activeSub);
    try {
      localStorage.setItem(PARENT_SUBSCRIPTION_KEY, JSON.stringify(activeSub));
      localStorage.setItem('imole_v1_parent_premium', 'true');
    } catch {
      // Storage access failure handled gracefully
    }
  }, []);

  // Refresh progress for child
  const refreshProgress = useCallback(async (targetChildId?: string) => {
    const activeId = targetChildId || activeChildIdRef.current || selectedChild?._id;
    if (!ParentApiClient.hasToken() || !activeId) return;
    if (activeChildIdRef.current && activeId !== activeChildIdRef.current) return;

    setIsLoadingProgress(true);
    setProgressError(null);
    try {
      const res = await ParentApiClient.getChildProgress(activeId);
      // Guard against stale response if user switched child while request was inflight
      if (activeChildIdRef.current === activeId) {
        if (res.success) {
          setProgressData(res);
          setProgressError(null);
        } else {
          setProgressError(res.message || 'Failed to load child progress. Please try again.');
        }
      }
    } catch (err) {
      if (activeChildIdRef.current === activeId) {
        const msg = (err as Error)?.message || 'Failed to fetch child progress. Please check your connection.';
        console.warn('[ParentContext] Failed to fetch child progress:', msg);
        setProgressError(msg);
      }
    } finally {
      if (activeChildIdRef.current === activeId) {
        setIsLoadingProgress(false);
      }
    }
  }, [selectedChild?._id]);

  // Refresh share card for child
  const refreshShareCard = useCallback(async (targetChildId?: string) => {
    const activeId = targetChildId || activeChildIdRef.current || selectedChild?._id;
    if (!ParentApiClient.hasToken() || !activeId) return;
    if (activeChildIdRef.current && activeId !== activeChildIdRef.current) return;

    setIsLoadingShareCard(true);
    setShareCardError(null);
    try {
      const res = await ParentApiClient.getChildShareCard(activeId);
      if (activeChildIdRef.current === activeId) {
        if (res.success && res.card) {
          setShareCardData(res.card);
          setShareCardError(null);
        } else {
          setShareCardError(res.message || 'Failed to load share card.');
        }
      }
    } catch (err) {
      if (activeChildIdRef.current === activeId) {
        const msg = (err as Error)?.message || 'Failed to fetch share card.';
        console.warn('[ParentContext] Failed to fetch share card:', msg);
        setShareCardError(msg);
      }
    } finally {
      if (activeChildIdRef.current === activeId) {
        setIsLoadingShareCard(false);
      }
    }
  }, [selectedChild?._id]);

  // Refresh certificates for child
  const refreshCertificates = useCallback(async (targetChildId?: string) => {
    const activeId = targetChildId || activeChildIdRef.current || selectedChild?._id;
    if (!ParentApiClient.hasToken() || !activeId) return;
    if (activeChildIdRef.current && activeId !== activeChildIdRef.current) return;

    setIsLoadingCertificates(true);
    setCertificatesError(null);
    try {
      const res = await ParentApiClient.getChildCertificates(activeId);
      if (activeChildIdRef.current === activeId) {
        if (res.success && Array.isArray(res.certificates)) {
          setCertificates(res.certificates);
          setCertificatesError(null);
        } else {
          setCertificatesError(res.message || 'Failed to load certificates.');
        }
      }
    } catch (err) {
      if (activeChildIdRef.current === activeId) {
        const msg = (err as Error)?.message || 'Failed to fetch child certificates. Please check your connection.';
        console.warn('[ParentContext] Failed to fetch child certificates:', msg);
        setCertificatesError(msg);
      }
    } finally {
      if (activeChildIdRef.current === activeId) {
        setIsLoadingCertificates(false);
      }
    }
  }, [selectedChild?._id]);

  // Refresh challenge history for child (Backend does not provide an endpoint for child submissions under /parents)
  const refreshChallengeHistory = useCallback(async (targetChildId?: string) => {
    const activeId = targetChildId || activeChildIdRef.current || selectedChild?._id;
    if (activeChildIdRef.current && activeId !== activeChildIdRef.current) return;
    setIsLoadingChallengeHistory(true);
    // Avoid calling undocumented endpoints that generate 404s
    setChallengeHistory([]);
    setIsLoadingChallengeHistory(false);
  }, [selectedChild?._id]);

  // Load children and subscription when authenticated on mount
  useEffect(() => {
    if (isAuthenticated) {
      refreshChildren();
      refreshSubscription();
    }
  }, [isAuthenticated, refreshChildren, refreshSubscription]);

  // Whenever selected child changes, load progress, certificates, share card, and challenge history
  useEffect(() => {
    if (selectedChild?._id && isAuthenticated) {
      refreshProgress(selectedChild._id);
      refreshCertificates(selectedChild._id);
      refreshShareCard(selectedChild._id);
      refreshChallengeHistory(selectedChild._id);
    }
  }, [selectedChild?._id, isAuthenticated, refreshProgress, refreshCertificates, refreshShareCard, refreshChallengeHistory]);

  // Login handler: clears old parent data and synchronizes fresh authenticated session
  const login = useCallback(
    async (payload: ParentLoginPayload): Promise<ParentLoginResponse> => {
      const res = await ParentApiClient.login(payload);
      if (res.success && res.token && res.parent) {
        // Clear previous parent cached data to avoid cross-parent contamination
        setProgressData(null);
        setProgressError(null);
        setShareCardData(null);
        setShareCardError(null);
        setCertificates([]);
        setCertificatesError(null);
        setChallengeHistory([]);
        setChildrenList([]);
        setSelectedChildIdState(null);
        setSubscription(null);
        setFocusAreas({});

        setIsAuthenticated(true);
        setParent(res.parent);

        try {
          localStorage.setItem(PARENT_USER_KEY, JSON.stringify(res.parent));
        } catch {
          // Storage access failure handled gracefully
        }

        await Promise.all([refreshChildren(), refreshSubscription()]);
      }
      return res;
    },
    [refreshChildren, refreshSubscription]
  );

  // Register handler (public request)
  const register = useCallback(
    async (payload: ParentRegisterPayload): Promise<ParentRegisterResponse> => {
      const res = await ParentApiClient.register(payload);
      return res;
    },
    []
  );

  // Email verification handler (public request)
  const verifyEmail = useCallback(
    async (payload: ParentVerifyEmailPayload): Promise<ParentVerifyEmailResponse> => {
      const res = await ParentApiClient.verifyEmail(payload);
      return res;
    },
    []
  );

  // Resend OTP handler (public request)
  const resendOtp = useCallback(
    async (payload: ParentResendOtpPayload): Promise<ParentResendOtpResponse> => {
      const res = await ParentApiClient.resendOtp(payload);
      return res;
    },
    []
  );

  // Logout handler: clears only parent authentication & cache, preserves child session
  const logout = useCallback(() => {
    ParentApiClient.logout();
    setIsAuthenticated(false);
    setParent(null);
    setSubscription(null);
    setFocusAreas({});
    setChildrenList([]);
    setSelectedChildIdState(null);
    activeChildIdRef.current = null;
    setProgressData(null);
    setProgressError(null);
    setShareCardData(null);
    setShareCardError(null);
    setCertificates([]);
    setCertificatesError(null);
    setChallengeHistory([]);

    try {
      localStorage.removeItem(PARENT_USER_KEY);
      localStorage.removeItem(PARENT_CHILDREN_KEY);
      localStorage.removeItem(SELECTED_CHILD_KEY);
      localStorage.removeItem(PARENT_SUBSCRIPTION_KEY);
      localStorage.removeItem(PARENT_FOCUS_BY_CHILD_KEY);
      sessionStorage.removeItem('imole_parent_unlocked');
    } catch {
      // Storage access failure handled gracefully
    }
  }, []);

  // Link child handler: enforces child limit business rules before and after network request
  const linkChild = useCallback(
    async (linkCode: string): Promise<LinkChildResponse> => {
      // Rule 1 & 2: Freemium parents can link only 1 child
      if (!entitlements.canLinkChild) {
        return {
          success: false,
          message: "You've reached your free plan's child limit. Upgrade to Premium to connect and manage more children.",
        };
      }

      const res = await ParentApiClient.linkChild(linkCode);
      if (res.success && res.child) {
        try {
          localStorage.removeItem('imole_active_child_link_code');
        } catch {
          // Storage access failure handled gracefully
        }

        const rawName = (res.child.name && typeof res.child.name === 'string') ? res.child.name.trim() : '';
        const rawFirst = ((res.child as any).FirstName && typeof (res.child as any).FirstName === 'string') ? (res.child as any).FirstName.trim() : '';
        const rawLast = ((res.child as any).LastName && typeof (res.child as any).LastName === 'string') ? (res.child as any).LastName.trim() : '';
        const fullFirstLast = `${rawFirst} ${rawLast}`.trim();
        const rawUser = (res.child as any).UserName || res.child.anonymousUsername || '';
        const displayName = rawName.length > 0 ? rawName : (fullFirstLast.length > 0 ? fullFirstLast : (rawUser.length > 0 ? rawUser : 'Child'));

        const normalizedChild: LinkedChild = {
          _id: res.child._id,
          name: displayName,
          UserName: rawUser,
          anonymousUsername: res.child.anonymousUsername || rawUser,
          age: typeof res.child.age === 'number' ? res.child.age : 10,
          FirstName: rawFirst || undefined,
          LastName: rawLast || undefined,
        };

        setChildrenList((prev) => {
          const exists = prev.some((c) => c._id === normalizedChild._id);
          const updated = exists
            ? prev.map((c) => (c._id === normalizedChild._id ? normalizedChild : c))
            : [...prev, normalizedChild];
          try {
            localStorage.setItem(PARENT_CHILDREN_KEY, JSON.stringify(updated));
          } catch {
            // Storage access failure handled gracefully
          }
          return updated;
        });
        setSelectedChildId(normalizedChild._id);
        refreshProgress(normalizedChild._id);
        refreshCertificates(normalizedChild._id);
        refreshShareCard(normalizedChild._id);
        refreshChallengeHistory(normalizedChild._id);
        refreshChildren();
      }
      return res;
    },
    [entitlements.canLinkChild, setSelectedChildId, refreshProgress, refreshCertificates, refreshShareCard, refreshChallengeHistory]
  );

  return (
    <ParentContext.Provider
      value={{
        parent,
        isAuthenticated,
        subscription,
        entitlements,
        isLoadingSubscription,
        refreshSubscription,
        cancelSubscription,
        activatePremium,
        children: childrenList,
        selectedChild,
        selectedChildId,
        setSelectedChildId,
        focusAreas,
        setChildFocusArea,
        progressData,
        progressError,
        shareCardData,
        shareCardError,
        certificates,
        certificatesError,
        challengeHistory,
        isLoadingChildren,
        isLoadingProgress,
        isLoadingShareCard,
        isLoadingCertificates,
        isLoadingChallengeHistory,
        login,
        register,
        verifyEmail,
        resendOtp,
        logout,
        linkChild,
        refreshChildren,
        refreshProgress,
        refreshShareCard,
        refreshCertificates,
        refreshChallengeHistory,
      }}
    >
      {children}
    </ParentContext.Provider>
  );
};
