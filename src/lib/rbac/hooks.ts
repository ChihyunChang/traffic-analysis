import { useCallback, useMemo } from 'react';

import { useSelf } from '@/lib/queries/user';

import { DEFAULT_PERMISSIONS, PERMISSION_CONFIG } from './config';
import type { AuthUser, Permissions, RBACContext, UserRole } from './types';

export function useRBAC(): RBACContext {
  const { data: selfData } = useSelf();
  
  // Map Self type to AuthUser type
  const user: AuthUser | null = useMemo(() => {
    if (!selfData) return null;
    return {
      date_joined: selfData.date_joined ?? undefined,
      email: selfData.email,
      groups: selfData.groups as string[] | undefined,
      id: selfData.id,
      is_active: selfData.is_active ?? undefined,
      is_superuser: selfData.is_superuser ?? undefined,
      username: selfData.username,
    };
  }, [selfData]);

  const isAdmin = useMemo(() => {
    return user?.groups?.includes('admin') ?? false;
  }, [user]);

  const isOperator = useMemo(() => {
    return user?.groups?.includes('operator') ?? false;
  }, [user]);

  const isSuperuser = useMemo(() => {
    return user?.is_superuser ?? false;
  }, [user]);

  const permissions = useMemo((): Permissions => {
    if (!user) return DEFAULT_PERMISSIONS;

    // Superuser has all permissions
    if (isSuperuser) {
      return PERMISSION_CONFIG.superuser;
    }

    // Admin permissions
    if (isAdmin) {
      return PERMISSION_CONFIG.admin;
    }

    // Operator permissions
    if (isOperator) {
      return PERMISSION_CONFIG.operator;
    }

    // No role - no permissions
    return DEFAULT_PERMISSIONS;
  }, [user, isAdmin, isOperator, isSuperuser]);

  const hasPermission = useCallback(
    (resource: keyof Permissions, action: string): boolean => {
      const resourcePermissions = permissions[resource];
      if (!resourcePermissions) return false;
      
      return resourcePermissions[action as keyof typeof resourcePermissions] ?? false;
    },
    [permissions]
  );

  const hasRole = useCallback(
    (role: UserRole): boolean => {
      if (!user) return false;
      return user.groups?.includes(role) ?? false;
    },
    [user]
  );

  const hasAnyRole = useCallback(
    (roles: UserRole[]): boolean => {
      if (!user) return false;
      return roles.some(role => user.groups?.includes(role)) ?? false;
    },
    [user]
  );

  return {
    hasAnyRole,
    hasPermission,
    hasRole,
    isAdmin,
    isOperator,
    isSuperuser,
    permissions,
    user,
  };
}