import type { Permissions, UserRole } from './types';

export const PERMISSION_CONFIG: Record<UserRole | 'superuser', Permissions> = {
  superuser: {
    recipes: {
      create: true,
      update: true,
      delete: true,
      view: true,
      import: true,
      export: true,
    },
    tasks: {
      create: true,
      update: true,
      delete: true,
      view: true,
      start: true,
      stop: true,
      downloadReport: true,
    },
    models: {
      create: true,
      update: true,
      delete: true,
      view: true,
    },
    users: {
      create: true,
      enable: true,
      disable: true,
      view: true,
    },
    licenses: {
      create: true,
      update: true,
      delete: true,
      view: true,
    },
  },
  admin: {
    recipes: {
      create: true,
      update: true,
      delete: true,
      view: true,
      import: true,
      export: true,
    },
    tasks: {
      create: true,
      update: true,
      delete: true,
      view: true,
      start: true,
      stop: true,
      downloadReport: true,
    },
    models: {
      create: true,
      update: true,
      delete: true,
      view: true,
    },
    users: {
      create: true,
      enable: true,
      disable: true,
      view: true,
    },
    licenses: {
      create: true,
      update: true,
      delete: true,
      view: true,
    },
  },
  operator: {
    recipes: {
      create: false,
      update: false,
      delete: false,
      view: true,
      import: false,
      export: false,
    },
    tasks: {
      create: true,
      update: true,
      delete: true,
      view: true,
      start: true,
      stop: true,
      downloadReport: true,
    },
    models: {
      create: false,
      update: false,
      delete: false,
      view: true,
    },
    users: {
      create: false,
      enable: false,
      disable: false,
      view: true,
    },
    licenses: {
      create: false,
      update: false,
      delete: false,
      view: true,
    },
  },
};

export const DEFAULT_PERMISSIONS: Permissions = {
  recipes: {
    create: false,
    update: false,
    delete: false,
    view: false,
    import: false,
    export: false,
  },
  tasks: {
    create: false,
    update: false,
    delete: false,
    view: false,
    start: false,
    stop: false,
    downloadReport: false,
  },
  models: {
    create: false,
    update: false,
    delete: false,
    view: false,
  },
  users: {
    create: false,
    enable: false,
    disable: false,
    view: false,
  },
  licenses: {
    create: false,
    update: false,
    delete: false,
    view: false,
  },
};