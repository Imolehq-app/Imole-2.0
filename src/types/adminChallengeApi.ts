export type BackendChallengeType = 'text' | 'multiple_choice';
export type BackendDifficulty = 'easy' | 'medium' | 'hard';
export type BackendLanguage = 'en' | 'yo' | 'pcm';

export interface BackendSkill {
  _id: string;
  slug: string;
  name: string;
}

export interface BackendTranslation {
  language: BackendLanguage;
  prompt: string;
  options?: string[];
  correctAnswer?: string;
}

export interface BackendChallenge {
  _id: string;
  skillId: string;
  type: BackendChallengeType;
  difficulty: BackendDifficulty;
  isActive: boolean;
  createdBy?: string;
  translations: BackendTranslation[];
  createdAt?: string;
  updatedAt?: string;
}

export interface GetChallengesParams {
  skillId?: string;
  difficulty?: BackendDifficulty;
  isActive?: 'true' | 'false';
  page?: number;
  limit?: number;
}

export interface GetChallengesResponse {
  success: boolean;
  items?: BackendChallenge[];
  total?: number;
  page?: number;
  limit?: number;
  message?: string;
}

export interface CreateChallengePayload {
  skillId: string;
  type: BackendChallengeType;
  difficulty: BackendDifficulty;
  isActive?: boolean;
  translations: BackendTranslation[];
}

export interface CreateChallengeResponse {
  success: boolean;
  challenge?: BackendChallenge;
  message?: string;
}

export interface GetChallengeResponse {
  success: boolean;
  challenge?: BackendChallenge;
  message?: string;
}

export interface UpdateChallengePayload {
  skillId?: string;
  type?: BackendChallengeType;
  difficulty?: BackendDifficulty;
  isActive?: boolean;
}

export interface UpdateChallengeResponse {
  success: boolean;
  challenge?: BackendChallenge;
  message?: string;
}

export interface DeleteChallengeResponse {
  success: boolean;
  message?: string;
  challenge?: BackendChallenge;
}

export interface GetSkillsResponse {
  success: boolean;
  skills?: BackendSkill[];
  message?: string;
}

export interface AddTranslationPayload {
  language: BackendLanguage;
  prompt: string;
  options?: string[];
  correctAnswer?: string;
}

export interface UpdateTranslationPayload {
  prompt?: string;
  options?: string[];
  correctAnswer?: string;
}

export interface GetTranslationsResponse {
  success: boolean;
  translations?: BackendTranslation[];
  message?: string;
}

export interface AddTranslationResponse {
  success: boolean;
  translations?: BackendTranslation[];
  message?: string;
}

export interface UpdateTranslationResponse {
  success: boolean;
  translations?: BackendTranslation[];
  message?: string;
}

