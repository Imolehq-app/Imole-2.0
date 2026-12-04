import { StorageService, StorageKeys } from './storageService';
import { ChildApiClient } from './api/childApiClient';
import type { ChildProfile, ProfileSetupPayload } from '../types/profile';
import type { CreateChildPayload } from '../types/childApi';
import { getTodayDateString } from '../utils/dateUtils';

export class ProfileService {
  static getProfile(): ChildProfile | null {
    return StorageService.get<ChildProfile | null>(StorageKeys.PROFILE, null);
  }

  static isOnboarded(): boolean {
    const profile = this.getProfile();
    return Boolean(profile && profile.name && profile.age >= 6 && profile.age <= 17);
  }

  static async createProfile(payload: ProfileSetupPayload): Promise<ChildProfile> {
    const today = getTodayDateString();
    const cleanFirst = (payload.firstName || payload.name?.split(' ')[0] || 'Child').trim();
    const cleanLast = (payload.lastName || payload.name?.split(' ').slice(1).join(' ') || '').trim();
    const cleanFullName = cleanLast ? `${cleanFirst} ${cleanLast}` : cleanFirst;
    const finalLastName = cleanLast || cleanFirst;
    const finalUsername = (payload.username || cleanFirst).trim();
    const ageNum = Math.max(8, Math.min(16, Number(payload.age) || 10));

    // Normalize ageRange to '6-9' | '10-13' | '14-17' without spaces
    const ageRange = payload.ageGroup
      ? payload.ageGroup.replace(/\s+/g, '')
      : ageNum <= 9
      ? '6-9'
      : ageNum <= 13
      ? '10-13'
      : '14-17';

    let remoteChildId = `child_${Date.now()}`;
    let resolvedUsername = finalUsername;

    const requestPayload: CreateChildPayload = {
      FirstName: cleanFirst,
      LastName: finalLastName,
      UserName: finalUsername,
      age: ageNum,
      ageRange: ageRange,
      preferredLanguage: payload.preferredLanguage || 'en',
    };

    try {
      const res = await ChildApiClient.createProfile(requestPayload);

      if (res.success && res.token) {
        remoteChildId = res.childId || remoteChildId;
        resolvedUsername = res.UserName || res.anonymousUsername || finalUsername;
      }
    } catch (err) {
      console.warn('[ProfileService] Backend onboarding failed, falling back to local profile:', err);
    }

    const newProfile: ChildProfile = {
      id: remoteChildId,
      name: cleanFullName,
      firstName: cleanFirst,
      lastName: cleanLast,
      username: resolvedUsername,
      age: ageNum,
      ageGroup: payload.ageGroup,
      preferredLanguage: payload.preferredLanguage,
      avatarId: payload.avatarId || 'avatar-eagle',
      anonymousNickname: resolvedUsername,
      createdAt: today,
      lastActiveDate: today,
    };

    StorageService.set(StorageKeys.PROFILE, newProfile);
    StorageService.set(StorageKeys.LANGUAGE, payload.preferredLanguage);
    return newProfile;
  }

  static async fetchRemoteProfile(): Promise<ChildProfile | null> {
    if (!ChildApiClient.hasToken()) {
      return this.getProfile();
    }

    try {
      const res = await ChildApiClient.getProfile();
      if (res.success && res.child) {
        const current = this.getProfile();
        const username = res.child.UserName || res.child.anonymousUsername;
        const updated: ChildProfile = {
          ...(current || {
            id: res.child._id,
            firstName: res.child.name.split(' ')[0],
            lastName: res.child.name.split(' ').slice(1).join(' '),
            username: username,
            avatarId: 'avatar-eagle',
            createdAt: res.child.createdAt || getTodayDateString(),
          }),
          id: res.child._id,
          name: res.child.name,
          age: res.child.age,
          preferredLanguage: res.child.preferredLanguage,
          anonymousNickname: username,
          username: username,
          lastActiveDate: getTodayDateString(),
        };

        StorageService.set(StorageKeys.PROFILE, updated);
        StorageService.set(StorageKeys.LANGUAGE, updated.preferredLanguage);
        return updated;
      }
    } catch (err) {
      console.warn('[ProfileService] Failed to sync remote profile:', err);
    }

    return this.getProfile();
  }

  static async updateProfile(partial: Partial<ChildProfile>): Promise<ChildProfile | null> {
    const current = this.getProfile();
    if (!current) return null;

    if (partial.name || partial.preferredLanguage) {
      try {
        await ChildApiClient.updateProfile({
          name: partial.name,
          preferredLanguage: partial.preferredLanguage,
        });
      } catch (err) {
        console.warn('[ProfileService] Remote profile update failed:', err);
      }
    }

    const updated: ChildProfile = {
      ...current,
      ...partial,
      lastActiveDate: getTodayDateString(),
    };

    StorageService.set(StorageKeys.PROFILE, updated);
    if (partial.preferredLanguage) {
      StorageService.set(StorageKeys.LANGUAGE, partial.preferredLanguage);
      window.dispatchEvent(
        new CustomEvent('imole:language-updated', { detail: partial.preferredLanguage })
      );
    }
    return updated;
  }

  static async generateLinkCode(): Promise<{
    success: boolean;
    linkCode?: string;
    expiresInSeconds?: number;
    message?: string;
  }> {
    // 1. Verify child session token
    if (!ChildApiClient.hasToken()) {
      const localProfile = this.getProfile();
      if (localProfile) {
        return {
          success: false,
          message:
            'Child session token is missing or expired. Account recovery is not supported; please complete onboarding again to establish a new child session.',
        };
      }
      return {
        success: false,
        message: 'No child profile found. Please complete child onboarding before generating a linking code.',
      };
    }

    try {
      // 2. Call backend POST /children/me/link-code
      const res = await ChildApiClient.createLinkCode();

      // If token expired (401), ChildApiClient cleared the token. Report limitation rather than registering duplicate
      if (!ChildApiClient.hasToken()) {
        return {
          success: false,
          message:
            'Child session token has expired. Account recovery is not supported; please re-onboard to establish a new session.',
        };
      }

      if (res.success && res.linkCode) {
        return {
          success: true,
          linkCode: res.linkCode,
          expiresInSeconds: res.expiresInSeconds || 600,
        };
      }

      return {
        success: false,
        message: res.message || 'Failed to generate link code from server. Please try again.',
      };
    } catch (err) {
      console.error('[ProfileService] Error generating link code:', err);
      return {
        success: false,
        message: 'Network error while generating linking code. Please retry.',
      };
    }
  }

  static resetProfile(): void {
    ChildApiClient.clearToken();
    StorageService.remove(StorageKeys.PROFILE);
  }
}
