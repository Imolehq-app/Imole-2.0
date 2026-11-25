import type {
  ParentRegisterPayload,
  ParentRegisterResponse,
  ParentVerifyEmailPayload,
  ParentVerifyEmailResponse,
  ParentResendOtpPayload,
  ParentResendOtpResponse,
  ParentLoginPayload,
  ParentLoginResponse,
  LinkChildResponse,
  GetParentChildrenResponse,
  GetChildProgressResponse,
  GetChildShareCardResponse,
  GetChildCertificatesResponse,
  GetChildChallengeHistoryResponse,
  GetSubscriptionResponse,
  CancelSubscriptionResponse,
  PremiumCheckoutPayload,
  PremiumCheckoutResponse,
  PremiumVerificationPayload,
  PremiumVerificationResponse,
} from '../../types/parentApi';

const TOKEN_KEY = 'imole_v1_parent_token';
const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string) ||
  'https://imole-junction-backend.onrender.com/api/v1';

type SessionExpiredListener = () => void;

export class ParentApiClient {
  private static sessionExpiredListeners = new Set<SessionExpiredListener>();

  /**
   * Register a callback to be notified when an authenticated request receives a 401
   */
  static onSessionExpired(callback: SessionExpiredListener): () => void {
    this.sessionExpiredListeners.add(callback);
    return () => {
      this.sessionExpiredListeners.delete(callback);
    };
  }

  /**
   * Safely notify all listeners and emit a window event when the parent session expires
   */
  static notifySessionExpired(): void {
    this.clearToken();

    try {
      localStorage.removeItem('imole_v1_parent_user');
      localStorage.removeItem('imole_v1_parent_children');
      localStorage.removeItem('imole_v1_parent_selected_child');
      sessionStorage.removeItem('imole_parent_unlocked');
    } catch {
      // Storage errors handled gracefully
    }

    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('imole:parent:session-expired'));
      } catch {
        // Fallback for non-standard environments
      }
    }

    for (const listener of this.sessionExpiredListeners) {
      try {
        listener();
      } catch (err) {
        console.error('[ParentApiClient] Error executing session-expired listener');
      }
    }
  }

  /**
   * Safely retrieve the parent session token
   */
  static getToken(): string | null {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      return typeof token === 'string' && token.trim().length > 0 ? token.trim() : null;
    } catch {
      return null;
    }
  }

  /**
   * Safely persist the parent token. Returns true if write was verified, false otherwise.
   * Does NOT log tokens or passwords.
   */
  static setToken(token: string): boolean {
    if (!token || typeof token !== 'string') {
      return false;
    }
    try {
      localStorage.setItem(TOKEN_KEY, token);
      const verified = localStorage.getItem(TOKEN_KEY) === token;
      return verified;
    } catch (err) {
      console.error('[ParentApiClient] Failed to persist session token to storage');
      return false;
    }
  }

  /**
   * Safely clear only the parent authentication token
   */
  static clearToken(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Storage access failure handled gracefully
    }
  }

  /**
   * Check if a valid non-empty parent token exists
   */
  static hasToken(): boolean {
    return Boolean(this.getToken());
  }

  /**
   * Base HTTP request handler.
   * Separates public requests from protected requests.
   * Public requests (requiresAuth = false) never attach Authorization headers and never trigger session expiration on 401.
   * Protected requests (requiresAuth = true) attach the parent JWT and trigger session expiration if 401 is encountered.
   */
  private static async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requiresAuth: boolean = true,
    timeoutMs: number = 25000
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getToken();

    // Guard: protected requests require an active token
    if (requiresAuth && !token) {
      return {
        success: false,
        message: 'Authentication required. No active parent session.',
      } as unknown as T;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    // Attach JWT only if this is an authenticated/protected request
    if (requiresAuth && token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Handle 401 on protected requests: token expired or revoked
      if (response.status === 401 && requiresAuth) {
        console.warn('[ParentApiClient] Session expired or invalid (HTTP 401). Clearing parent session.');
        this.notifySessionExpired();
      }

      const data = await response.json().catch(() => ({
        success: false,
        message: `HTTP ${response.status}: Failed to parse server response.`,
      }));

      return data as T;
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      const isAbort = (err as Error)?.name === 'AbortError';
      const message = isAbort
        ? 'Request timed out while connecting to server. The backend server may be waking up, please retry.'
        : (err as Error)?.message || 'Network error occurred';

      console.error(`[ParentApiClient] Error requesting ${endpoint}:`, message);

      return {
        success: false,
        message,
      } as unknown as T;
    }
  }

  // ── Public Authentication Endpoints (requiresAuth = false) ──

  static async register(payload: ParentRegisterPayload): Promise<ParentRegisterResponse> {
    return this.request<ParentRegisterResponse>(
      '/parents/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false // public request: do not attach token
    );
  }

  static async verifyEmail(payload: ParentVerifyEmailPayload): Promise<ParentVerifyEmailResponse> {
    return this.request<ParentVerifyEmailResponse>(
      '/parents/verify-email',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false // public request: do not attach token
    );
  }

  static async resendOtp(payload: ParentResendOtpPayload): Promise<ParentResendOtpResponse> {
    return this.request<ParentResendOtpResponse>(
      '/parents/resend-otp',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false // public request: do not attach token
    );
  }

  static async login(payload: ParentLoginPayload): Promise<ParentLoginResponse> {
    const res = await this.request<ParentLoginResponse>(
      '/parents/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false // public request: do not attach token, 401 does not clear existing session
    );

    if (res.success) {
      if (res.token) {
        const persisted = this.setToken(res.token);
        if (!persisted) {
          return {
            success: false,
            message: 'Unable to securely persist session token to browser storage.',
          };
        }
      } else {
        return {
          success: false,
          message: 'Server returned success without an authentication token.',
        };
      }
    }

    return res;
  }

  static logout(): void {
    this.clearToken();
  }

  // ── Protected Child Management & Progress Endpoints (requiresAuth = true) ──

  static async linkChild(linkCode: string): Promise<LinkChildResponse> {
    return this.request<LinkChildResponse>(
      '/parents/link-child',
      {
        method: 'POST',
        body: JSON.stringify({ linkCode: linkCode.trim().toUpperCase() }),
      },
      true // protected request
    );
  }

  static async getChildren(): Promise<GetParentChildrenResponse> {
    return this.request<GetParentChildrenResponse>(
      '/parents/children',
      {
        method: 'GET',
      },
      true // protected request
    );
  }

  static async getChildProgress(childId: string): Promise<GetChildProgressResponse> {
    const encodedId = encodeURIComponent(childId.trim());
    return this.request<GetChildProgressResponse>(
      `/parents/children/${encodedId}/progress`,
      {
        method: 'GET',
      },
      true // protected request
    );
  }

  static async getChildShareCard(childId: string): Promise<GetChildShareCardResponse> {
    const encodedId = encodeURIComponent(childId.trim());
    return this.request<GetChildShareCardResponse>(
      `/parents/children/${encodedId}/share-card`,
      {
        method: 'GET',
      },
      true // protected request
    );
  }

  static async getChildCertificates(childId: string): Promise<GetChildCertificatesResponse> {
    const encodedId = encodeURIComponent(childId.trim());
    return this.request<GetChildCertificatesResponse>(
      `/parents/children/${encodedId}/certificates`,
      {
        method: 'GET',
      },
      true // protected request
    );
  }

  /**
   * Note on challenge history:
   * The backend Swagger specification does not define an endpoint for child challenge history under /parents.
   * Handled gracefully here to prevent crashing and safely encode childId.
   */
  static async getChildChallengeHistory(childId: string): Promise<GetChildChallengeHistoryResponse> {
    const encodedId = encodeURIComponent(childId.trim());
    return this.request<GetChildChallengeHistoryResponse>(
      `/parents/children/${encodedId}/challenges`,
      {
        method: 'GET',
      },
      true // protected request
    );
  }

  // ── Parent Subscription Endpoints (requiresAuth = true) ──

  /**
   * Retrieve current subscription status, active plan, renewal state, and expiry date
   */
  static async getSubscription(): Promise<GetSubscriptionResponse> {
    return this.request<GetSubscriptionResponse>(
      '/parents/subscription',
      {
        method: 'GET',
      },
      true // protected request
    );
  }

  /**
   * Start Flutterwave checkout flow for monthly or yearly Premium plan
   */
  static async startCheckout(payload?: PremiumCheckoutPayload): Promise<PremiumCheckoutResponse> {
    return this.request<PremiumCheckoutResponse>(
      '/parents/subscription/checkout',
      {
        method: 'POST',
        body: JSON.stringify(payload || { billingInterval: 'monthly' }),
      },
      true // protected request
    );
  }

  /**
   * Verify completed payment with Flutterwave before unlocking Premium access
   */
  static async verifySubscription(payload: PremiumVerificationPayload): Promise<PremiumVerificationResponse> {
    return this.request<PremiumVerificationResponse>(
      '/parents/subscription/verify',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true // protected request
    );
  }

  /**
   * Cancel auto-renewal while keeping Premium access until the paid period ends
   */
  static async cancelSubscription(): Promise<CancelSubscriptionResponse> {
    return this.request<CancelSubscriptionResponse>(
      '/parents/subscription/cancel',
      {
        method: 'POST',
      },
      true // protected request
    );
  }

  /**
   * Clear all parent-related storage for a full reset without touching child session data
   */
  static resetAll(): void {
    this.clearToken();
    try {
      localStorage.removeItem('imole_v1_parent_user');
      localStorage.removeItem('imole_v1_parent_children');
      localStorage.removeItem('imole_v1_parent_selected_child');
      sessionStorage.removeItem('imole_parent_unlocked');
    } catch {
      // Storage access failure handled gracefully
    }
  }
}
