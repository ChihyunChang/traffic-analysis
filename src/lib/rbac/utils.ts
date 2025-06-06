import type { Self } from '@/lib/validator/user';

import { DEFAULT_PERMISSIONS, PERMISSION_CONFIG } from './config';
import type { Permissions, UserRole } from './types';

export function getUserPermissions(user: Self | null): Permissions {
  if (!user) return DEFAULT_PERMISSIONS;

  // Superuser has all permissions
  if (user.is_superuser) {
    return PERMISSION_CONFIG.superuser;
  }

  // Check user groups
  const groups = user.groups || [];
  
  if (groups.includes('admin')) {
    return PERMISSION_CONFIG.admin;
  }
  
  if (groups.includes('operator')) {
    return PERMISSION_CONFIG.operator;
  }

  // No recognized role
  return DEFAULT_PERMISSIONS;
}

export function checkPermission(
  user: Self | null,
  resource: keyof Permissions,
  action: string
): boolean {
  const permissions = getUserPermissions(user);
  const resourcePermissions = permissions[resource];
  
  if (!resourcePermissions) return false;
  
  return resourcePermissions[action as keyof typeof resourcePermissions] ?? false;
}

export function checkRole(user: Self | null, role: UserRole): boolean {
  if (!user) return false;
  return user.groups?.includes(role) ?? false;
}

export function checkAnyRole(user: Self | null, roles: UserRole[]): boolean {
  if (!user) return false;
  return roles.some(role => user.groups?.includes(role)) ?? false;
}

// Permission constants for easy reference
export const PERMISSIONS = {
  RECIPES: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    VIEW: 'view',
    IMPORT: 'import',
    EXPORT: 'export',
  },
  TASKS: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    VIEW: 'view',
    START: 'start',
    STOP: 'stop',
    DOWNLOAD_REPORT: 'downloadReport',
  },
  MODELS: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    VIEW: 'view',
  },
  USERS: {
    CREATE: 'create',
    ENABLE: 'enable',
    DISABLE: 'disable',
    VIEW: 'view',
  },
  LICENSES: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    VIEW: 'view',
  },
} as const;