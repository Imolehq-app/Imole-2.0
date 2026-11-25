import type { SupportedLanguage } from './i18n';

export interface ParentRegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

export interface ParentRegisterResponse {
  success: boolean;
  message?: string;
  email?: string;
}

export interface ParentVerifyEmailPayload {
  email: string;
  otp: string;
}

export interface ParentVerifyEmailResponse {
  success: boolean;
  message?: string;
}

export interface ParentResendOtpPayload {
  email: string;
}

export interface ParentResendOtpResponse {
  success: boolean;
  message?: string;
}

export interface ParentLoginPayload {
  email?: string;
  phone?: string;
  password: string;
}

export interface BackendParentUser {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface ParentLoginResponse {
  success: boolean;
  parent?: BackendParentUser;
  token?: string;
  message?: string;
}

// ── Subscription & Entitlements Schemas (Swagger: /parents/subscription*) ──

export type SubscriptionPlan = 'freemium' | 'premium';
export type SubscriptionStatusState = 'inactive' | 'active' | 'cancelled';

export interface BackendSubscriptionStatus {
  plan: SubscriptionPlan;
  status: SubscriptionStatusState;
  isPremium: boolean;
  autoRenew: boolean;
  currentPeriodEndsAt?: string | null;
}

export interface GetSubscriptionResponse {
  success: boolean;
  subscription?: BackendSubscriptionStatus;
  message?: string;
}

export interface PremiumCheckoutPayload {
  billingInterval?: 'monthly' | 'yearly';
}

export interface PremiumCheckoutResponse {
  success: boolean;
  checkoutUrl?: string;
  txRef?: string;
  message?: string;
}

export interface PremiumVerificationPayload {
  transactionId?: string;
  txRef?: string;
}

export interface PremiumVerificationResponse {
  success: boolean;
  subscription?: BackendSubscriptionStatus;
  message?: string;
}

export interface CancelSubscriptionResponse {
  success: boolean;
  subscription?: BackendSubscriptionStatus;
  message?: string;
}

export interface ParentEntitlements {
  plan: SubscriptionPlan;
  status: SubscriptionStatusState;
  isPremium: boolean;
  canLinkChild: boolean;
  maxChildren: number;
  currentChildCount: number;
  canSetFocusAreas: boolean;
  isCancelledWithGracePeriod: boolean;
  expiresAt: string | null;
}

export interface LinkedChild {
  _id: string;
  name: string;
  anonymousUsername: string;
  age: number;
  UserName?: string;
  FirstName?: string;
  LastName?: string;
}

export interface LinkChildPayload {
  linkCode: string;
}

export interface LinkChildResponse {
  success: boolean;
  child?: LinkedChild;
  message?: string;
}

export interface GetParentChildrenResponse {
  success: boolean;
  children?: LinkedChild[];
  message?: string;
}

export interface ChildProgressSkillItem {
  skill: {
    _id: string;
    slug: string;
    name: string;
  };
  score: number;
  challengesCompleted: number;
}

export interface BackendChildDetail {
  _id: string;
  name: string;
  age: number;
  preferredLanguage?: SupportedLanguage | string;
  anonymousUsername: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChildProgressStreak {
  current: number;
  best: number;
}

export interface GetChildProgressResponse {
  success: boolean;
  child?: BackendChildDetail;
  streak?: ChildProgressStreak;
  skills?: ChildProgressSkillItem[];
  certificatesEarned?: number;
  message?: string;
}

export interface ShareCardData {
  name: string;
  currentStreak: number;
  bestStreak: number;
  totalCompleted: number;
  totalPoints: number;
  topSkill: string;
  certificatesEarned: number;
  generatedAt: string;
}

export interface GetChildShareCardResponse {
  success: boolean;
  card?: ShareCardData;
  message?: string;
}

export interface BackendCertificateItem {
  _id: string;
  childId: string;
  skillId?: {
    _id: string;
    slug?: string;
    name?: string;
  } | string;
  title: string;
  issuedAt: string;
  fileUrl?: string | null;
}

export interface GetChildCertificatesResponse {
  success: boolean;
  certificates?: BackendCertificateItem[];
  message?: string;
}

export interface ChallengeHistoryItem {
  _id: string;
  challengeId?: string;
  question?: string;
  isCorrect: boolean;
  submittedAt: string;
  skillName?: string;
}

export interface GetChildChallengeHistoryResponse {
  success: boolean;
  assignments?: ChallengeHistoryItem[];
  message?: string;
}
