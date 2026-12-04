import type {
  AdminLoginPayload,
  AdminLoginResponse,
  GetAdminMeResponse,
  ChangePasswordPayload,
  ChangePasswordResponse,
  GetAdminsResponse,
  CreateAdminPayload,
  CreateAdminResponse,
  UpdateAdminPayload,
  UpdateAdminResponse,
} from '../../types/adminApi';
import type {
  GetChallengesParams,
  GetChallengesResponse,
  CreateChallengePayload,
  CreateChallengeResponse,
  GetChallengeResponse,
  UpdateChallengePayload,
  UpdateChallengeResponse,
  DeleteChallengeResponse,
  GetSkillsResponse,
  GetTranslationsResponse,
  AddTranslationPayload,
  AddTranslationResponse,
  BackendLanguage,
  UpdateTranslationPayload,
  UpdateTranslationResponse,
} from '../../types/adminChallengeApi';
import type {
  GetMetricsResponse,
  StartExportResponse,
  ExportJobResult,
} from '../../types/adminAnalyticsApi';

const TOKEN_KEY = 'imole_v1_admin_token';
const ADMIN_USER_KEY = 'imole_v1_admin_user';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string) ||
  'https://imole-junction-backend.onrender.com/api/v1';

type AdminSessionExpiredListener = () => void;

export class AdminApiClient {
  private static sessionExpiredListeners = new Set<AdminSessionExpiredListener>();
  private static cachedToken: string | null = null;

  /**
   * Listen for session expiration events (e.g. 401 on protected requests)
   */
  static onSessionExpired(callback: AdminSessionExpiredListener): () => void {
    this.sessionExpiredListeners.add(callback);
    return () => {
      this.sessionExpiredListeners.delete(callback);
    };
  }

  /**
   * Safely notify all listeners when the admin session expires
   */
  static notifySessionExpired(): void {
    this.clearToken();
    try {
      localStorage.removeItem(ADMIN_USER_KEY);
    } catch {
      // storage error ignored
    }

    this.sessionExpiredListeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error('[AdminApiClient] Session expired listener threw:', err);
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('imole:admin-session-expired'));
    }
  }

  /**
   * Get the saved admin token
   */
  static getToken(): string | null {
    if (this.cachedToken) return this.cachedToken;
    try {
      const stored = localStorage.getItem(TOKEN_KEY);
      this.cachedToken = stored;
      return stored;
    } catch {
      return null;
    }
  }

  /**
   * Check if an admin token exists
   */
  static hasToken(): boolean {
    return Boolean(this.getToken());
  }

  /**
   * Save the admin token securely
   */
  static setToken(token: string): void {
    this.cachedToken = token;
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch (err) {
      console.warn('[AdminApiClient] Failed to store admin token in localStorage:', err);
    }
  }

  /**
   * Clear the admin token
   */
  static clearToken(): void {
    this.cachedToken = null;
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (err) {
      console.warn('[AdminApiClient] Failed to remove admin token from localStorage:', err);
    }
  }

  /**
   * Base HTTP request wrapper with admin authorization and 429 rate limit handling
   */
  private static async request<T>(
    endpoint: string,
    options: RequestInit = {},
    isPublic: boolean = false
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (!isPublic) {
      const token = this.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    let res: Response;
    try {
      res = await fetch(url, { ...options, headers });
    } catch (netErr) {
      throw new Error(
        (netErr as Error)?.message ||
          'Network connection error. Please check your internet connection.'
      );
    }

    // Rate limiting: 429 Too Many Requests (10 attempts / 15 minutes)
    if (res.status === 429) {
      const rateLimitMsg =
        'Too many login attempts. For security, please wait 15 minutes before trying again.';
      return {
        success: false,
        message: rateLimitMsg,
      } as unknown as T;
    }

    // Session expired or invalid token
    if (res.status === 401 && !isPublic) {
      this.notifySessionExpired();
      let errorMsg = 'Your admin session has expired. Please sign in again.';
      try {
        const body = await res.json();
        if (body.message) errorMsg = body.message;
      } catch {
        // use default errorMsg
      }
      return {
        success: false,
        message: errorMsg,
      } as unknown as T;
    }

    // Forbidden / Deactivated account handling
    if (res.status === 403 && !isPublic) {
      let errorMsg = 'Access forbidden.';
      try {
        const body = await res.json();
        if (body.message) errorMsg = body.message;
        const lower = errorMsg.toLowerCase();
        if (lower.includes('inactive') || lower.includes('deactivated')) {
          this.notifySessionExpired();
        }
      } catch {
        // use default errorMsg
      }
      return {
        success: false,
        message: errorMsg,
      } as unknown as T;
    }

    try {
      const json = await res.json();
      if (!res.ok && typeof json === 'object' && json !== null) {
        return {
          success: false,
          message: json.message || json.error || `Request failed with status ${res.status}`,
          ...json,
        } as T;
      }
      return json as T;
    } catch {
      if (!res.ok) {
        throw new Error(`Admin request failed with HTTP ${res.status}`);
      }
      return { success: true } as unknown as T;
    }
  }

  /**
   * Admin Login: POST /admin/login
   */
  static async login(payload: AdminLoginPayload): Promise<AdminLoginResponse> {
    const res = await this.request<AdminLoginResponse>(
      '/admin/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    );

    if (res.success && res.token) {
      this.setToken(res.token);
    }

    return res;
  }

  /**
   * Get Current Admin: GET /admin/me
   */
  static async getMe(): Promise<GetAdminMeResponse> {
    return this.request<GetAdminMeResponse>('/admin/me', {
      method: 'GET',
    });
  }

  /**
   * Change Current Admin Password: PATCH /admin/me/password
   */
  static async changePassword(
    payload: ChangePasswordPayload
  ): Promise<ChangePasswordResponse> {
    return this.request<ChangePasswordResponse>('/admin/me/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * List Admins (Super Admin only): GET /admin/admins
   */
  static async getAdmins(): Promise<GetAdminsResponse> {
    return this.request<GetAdminsResponse>('/admin/admins', {
      method: 'GET',
    });
  }

  /**
   * Create Admin (Super Admin only): POST /admin/admins
   */
  static async createAdmin(payload: CreateAdminPayload): Promise<CreateAdminResponse> {
    return this.request<CreateAdminResponse>('/admin/admins', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Update Admin (Super Admin only): PATCH /admin/admins/{id}
   */
  static async updateAdmin(
    id: string,
    payload: UpdateAdminPayload
  ): Promise<UpdateAdminResponse> {
    return this.request<UpdateAdminResponse>(`/admin/admins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Get all skills: GET /skills
   */
  static async getSkills(): Promise<GetSkillsResponse> {
    return this.request<GetSkillsResponse>('/skills', { method: 'GET' }, true);
  }

  /**
   * List challenges: GET /admin/challenges
   */
  static async getChallenges(params: GetChallengesParams = {}): Promise<GetChallengesResponse> {
    const query = new URLSearchParams();
    if (params.skillId) query.set('skillId', params.skillId);
    if (params.difficulty) query.set('difficulty', params.difficulty);
    if (params.isActive !== undefined) query.set('isActive', params.isActive);
    if (params.page !== undefined) query.set('page', String(params.page));
    if (params.limit !== undefined) query.set('limit', String(params.limit));

    const queryString = query.toString();
    const endpoint = queryString ? `/admin/challenges?${queryString}` : '/admin/challenges';
    return this.request<GetChallengesResponse>(endpoint, { method: 'GET' });
  }

  /**
   * Get single challenge: GET /admin/challenges/{id}
   */
  static async getChallenge(id: string): Promise<GetChallengeResponse> {
    return this.request<GetChallengeResponse>(`/admin/challenges/${id}`, { method: 'GET' });
  }

  /**
   * Create challenge: POST /admin/challenges
   */
  static async createChallenge(payload: CreateChallengePayload): Promise<CreateChallengeResponse> {
    return this.request<CreateChallengeResponse>('/admin/challenges', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Update challenge: PATCH /admin/challenges/{id}
   */
  static async updateChallenge(
    id: string,
    payload: UpdateChallengePayload
  ): Promise<UpdateChallengeResponse> {
    return this.request<UpdateChallengeResponse>(`/admin/challenges/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Deactivate/Soft-delete challenge: DELETE /admin/challenges/{id}
   */
  static async deleteChallenge(id: string): Promise<DeleteChallengeResponse> {
    return this.request<DeleteChallengeResponse>(`/admin/challenges/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * List translations for a challenge: GET /admin/challenges/{id}/translations
   */
  static async getTranslations(challengeId: string): Promise<GetTranslationsResponse> {
    return this.request<GetTranslationsResponse>(`/admin/challenges/${challengeId}/translations`, {
      method: 'GET',
    });
  }

  /**
   * Add a translation: POST /admin/challenges/{id}/translations
   */
  static async addTranslation(
    challengeId: string,
    payload: AddTranslationPayload
  ): Promise<AddTranslationResponse> {
    return this.request<AddTranslationResponse>(`/admin/challenges/${challengeId}/translations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Edit one translation: PATCH /admin/challenges/{id}/translations/{language}
   */
  static async updateTranslation(
    challengeId: string,
    language: BackendLanguage,
    payload: UpdateTranslationPayload
  ): Promise<UpdateTranslationResponse> {
    return this.request<UpdateTranslationResponse>(
      `/admin/challenges/${challengeId}/translations/${language}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  }

  /**
   * Get Platform Metrics (Super Admin only): GET /admin/metrics
   */
  static async getMetrics(): Promise<GetMetricsResponse> {
    return this.request<GetMetricsResponse>('/admin/metrics', {
      method: 'GET',
    });
  }

  /**
   * Start Background CSV Export (Super Admin only): GET /admin/analytics/export
   */
  static async startExport(): Promise<StartExportResponse> {
    return this.request<StartExportResponse>('/admin/analytics/export', {
      method: 'GET',
    });
  }

  /**
   * Check Export Job Status or Download CSV (Super Admin only): GET /admin/analytics/export/{jobId}
   * Returns { isCsv: false, data } while running, or { isCsv: true, csvText } when ready.
   */
  static async getExportJob(jobId: string): Promise<ExportJobResult> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${API_BASE_URL}/admin/analytics/export/${encodeURIComponent(jobId)}`, {
      method: 'GET',
      headers,
    });

    if (res.status === 401) {
      this.clearToken();
      this.notifySessionExpired();
      throw new Error('Admin session expired. Please log in again.');
    }

    if (res.status === 403) {
      throw new Error('Access forbidden: Super Admin privileges required to view or export analytics.');
    }

    if (!res.ok) {
      let errMessage = `Export request failed with HTTP ${res.status}`;
      try {
        const json = await res.json();
        if (json?.message) errMessage = json.message;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(errMessage);
    }

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/csv')) {
      const csvText = await res.text();
      return { isCsv: true, csvText };
    }

    try {
      const data = await res.json();
      return { isCsv: false, data };
    } catch {
      const text = await res.text();
      return { isCsv: true, csvText: text };
    }
  }

  /**
   * Logout admin: clears token and stored user data
   */
  static logout(): void {
    this.clearToken();
    try {
      localStorage.removeItem(ADMIN_USER_KEY);
    } catch {
      // storage error ignored
    }
  }
}
