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
  LICENSES: {
    CREATE: 'create',
    DELETE: 'delete',
    UPDATE: 'update',
    VIEW: 'view',
  },
  MODELS: {
    CREATE: 'create',
    DELETE: 'delete',
    UPDATE: 'update',
    VIEW: 'view',
  },
  RECIPES: {
    CREATE: 'create',
    DELETE: 'delete',
    EXPORT: 'export',
    IMPORT: 'import',
    UPDATE: 'update',
    VIEW: 'view',
  },
  TASKS: {
    CREATE: 'create',
    DELETE: 'delete',
    DOWNLOAD_REPORT: 'downloadReport',
    START: 'start',
    STOP: 'stop',
    UPDATE: 'update',
    VIEW: 'view',
  },
  USERS: {
    CREATE: 'create',
    DISABLE: 'disable',
    ENABLE: 'enable',
    VIEW: 'view',
  },
} as const;