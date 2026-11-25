export type AdminRole = 'content_manager' | 'super_admin';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  success: boolean;
  admin?: {
    id: string;
    name: string;
    role: AdminRole;
  };
  token?: string;
  message?: string;
}

export interface GetAdminMeResponse {
  success: boolean;
  admin?: AdminUser;
  message?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message?: string;
}

export interface GetAdminsResponse {
  success: boolean;
  admins?: AdminUser[];
  message?: string;
}

export interface CreateAdminPayload {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
}

export interface CreateAdminResponse {
  success: boolean;
  admin?: AdminUser;
  message?: string;
}

export interface UpdateAdminPayload {
  role?: AdminRole;
  isActive?: boolean;
  password?: string;
}

export interface UpdateAdminResponse {
  success: boolean;
  admin?: AdminUser;
  message?: string;
}
