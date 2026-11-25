import { createContext } from 'react';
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

export interface ParentContextType {
  parent: BackendParentUser | null;
  isAuthenticated: boolean;
  subscription: BackendSubscriptionStatus | null;
  entitlements: ParentEntitlements;
  isLoadingSubscription: boolean;
  refreshSubscription: () => Promise<void>;
  cancelSubscription: () => Promise<CancelSubscriptionResponse>;
  activatePremium: (plan?: 'yearly' | 'monthly') => void;
  children: LinkedChild[];
  selectedChild: LinkedChild | null;
  selectedChildId: string | null;
  setSelectedChildId: (childId: string) => void;
  focusAreas: Record<string, string>;
  setChildFocusArea: (childId: string, focusArea: string) => void;
  progressData: GetChildProgressResponse | null;
  progressError: string | null;
  shareCardData: ShareCardData | null;
  shareCardError: string | null;
  certificates: BackendCertificateItem[];
  certificatesError: string | null;
  challengeHistory: ChallengeHistoryItem[];
  isLoadingChildren: boolean;
  isLoadingProgress: boolean;
  isLoadingShareCard: boolean;
  isLoadingCertificates: boolean;
  isLoadingChallengeHistory: boolean;
  login: (payload: ParentLoginPayload) => Promise<ParentLoginResponse>;
  register: (payload: ParentRegisterPayload) => Promise<ParentRegisterResponse>;
  verifyEmail: (payload: ParentVerifyEmailPayload) => Promise<ParentVerifyEmailResponse>;
  resendOtp: (payload: ParentResendOtpPayload) => Promise<ParentResendOtpResponse>;
  logout: () => void;
  linkChild: (linkCode: string) => Promise<LinkChildResponse>;
  refreshChildren: () => Promise<void>;
  refreshProgress: (childId?: string) => Promise<void>;
  refreshShareCard: (childId?: string) => Promise<void>;
  refreshCertificates: (childId?: string) => Promise<void>;
  refreshChallengeHistory: (childId?: string) => Promise<void>;
}

export const ParentContext = createContext<ParentContextType | undefined>(undefined);
