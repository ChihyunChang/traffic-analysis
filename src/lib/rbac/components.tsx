import type { ReactNode } from 'react';

import { useRBAC } from './hooks';
import type { Permissions, UserRole } from './types';

interface CanProps {
  perform: string;
  on: keyof Permissions;
  yes?: ReactNode;
  no?: ReactNode;
  children?: ReactNode;
}

export function Can({ perform, on, yes, no = null, children }: CanProps) {
  const { hasPermission } = useRBAC();
  
  const canPerform = hasPermission(on, perform);
  
  if (canPerform) {
    return <>{yes || children}</>;
  }
  
  return <>{no}</>;
}

interface PermissionGuardProps {
  permissions?: Array<{ resource: keyof Permissions; action: string }>;
  roles?: UserRole[];
  requireAll?: boolean;
  fallback?: ReactNode;
  children: ReactNode;
}

export function PermissionGuard({
  permissions,
  roles,
  requireAll = true,
  fallback = null,
  children,
}: PermissionGuardProps) {
  const { hasPermission, hasRole, hasAnyRole, isSuperuser } = useRBAC();

  // Superuser always has access
  if (isSuperuser) {
    return <>{children}</>;
  }

  // Check role-based access
  if (roles && roles.length > 0) {
    const hasRequiredRole = requireAll 
      ? roles.every(role => hasRole(role))
      : hasAnyRole(roles);
    
    if (!hasRequiredRole) {
      return <>{fallback}</>;
    }
  }

  // Check permission-based access
  if (permissions && permissions.length > 0) {
    const hasRequiredPermissions = requireAll
      ? permissions.every(({ resource, action }) => hasPermission(resource, action))
      : permissions.some(({ resource, action }) => hasPermission(resource, action));
    
    if (!hasRequiredPermissions) {
      return <>{fallback}</>;
    }
  }

  return <>{children}</>;
}

interface RoleGuardProps {
  roles: UserRole | UserRole[];
  fallback?: ReactNode;
  children: ReactNode;
}

export function RoleGuard({ roles, fallback = null, children }: RoleGuardProps) {
  const rolesArray = Array.isArray(roles) ? roles : [roles];
  
  return (
    <PermissionGuard roles={rolesArray} fallback={fallback}>
      {children}
    </PermissionGuard>
  );
}