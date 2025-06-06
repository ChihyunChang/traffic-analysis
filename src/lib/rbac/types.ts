export interface ResourcePermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
  view: boolean;
}

export interface RecipePermissions extends ResourcePermissions {
  import: boolean;
  export: boolean;
}

export interface TaskPermissions extends ResourcePermissions {
  start: boolean;
  stop: boolean;
  downloadReport: boolean;
}

export interface UserPermissions {
  create: boolean;
  enable: boolean;
  disable: boolean;
  view: boolean;
}

export interface Permissions {
  recipes: RecipePermissions;
  tasks: TaskPermissions;
  models: ResourcePermissions;
  users: UserPermissions;
  licenses: ResourcePermissions;
}

export type UserRole = 'admin' | 'operator';

export interface RBACContext {
  user: any | null;
  isAdmin: boolean;
  isOperator: boolean;
  isSuperuser: boolean;
  permissions: Permissions;
  hasPermission: (resource: keyof Permissions, action: string) => boolean;
  hasRole: (role: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
}