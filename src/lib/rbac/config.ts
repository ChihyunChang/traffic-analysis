import type { Permissions, UserRole } from './types';

export const PERMISSION_CONFIG: Record<UserRole | 'superuser', Permissions> = {
  admin: {
    licenses: {
      create: true,
      delete: true,
      update: true,
      view: true,
    },
    models: {
      create: true,
      delete: true,
      update: true,
      view: true,
    },
    recipes: {
      create: true,
      delete: true,
      export: true,
      import: true,
      update: true,
      view: true,
    },
    tasks: {
      create: true,
      delete: true,
      downloadReport: true,
      start: true,
      stop: true,
      update: true,
      view: true,
    },
    users: {
      create: true,
      disable: true,
      enable: true,
      view: true,
    },
  },
  operator: {
    licenses: {
      create: false,
      delete: false,
      update: false,
      view: true,
    },
    models: {
      create: false,
      delete: false,
      update: false,
      view: true,
    },
    recipes: {
      create: false,
      delete: false,
      export: false,
      import: false,
      update: false,
      view: true,
    },
    tasks: {
      create: true,
      delete: true,
      downloadReport: true,
      start: true,
      stop: true,
      update: true,
      view: true,
    },
    users: {
      create: false,
      disable: false,
      enable: false,
      view: true,
    },
  },
  superuser: {
    licenses: {
      create: true,
      delete: true,
      update: true,
      view: true,
    },
    models: {
      create: true,
      delete: true,
      update: true,
      view: true,
    },
    recipes: {
      create: true,
      delete: true,
      export: true,
      import: true,
      update: true,
      view: true,
    },
    tasks: {
      create: true,
      delete: true,
      downloadReport: true,
      start: true,
      stop: true,
      update: true,
      view: true,
    },
    users: {
      create: true,
      disable: true,
      enable: true,
      view: true,
    },
  },
};

export const DEFAULT_PERMISSIONS: Permissions = {
  licenses: {
    create: false,
    delete: false,
    update: false,
    view: false,
  },
  models: {
    create: false,
    delete: false,
    update: false,
    view: false,
  },
  recipes: {
    create: false,
    delete: false,
    export: false,
    import: false,
    update: false,
    view: false,
  },
  tasks: {
    create: false,
    delete: false,
    downloadReport: false,
    start: false,
    stop: false,
    update: false,
    view: false,
  },
  users: {
    create: false,
    disable: false,
    enable: false,
    view: false,
  },
};