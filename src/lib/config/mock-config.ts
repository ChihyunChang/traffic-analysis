// Mock configuration - read from environment variable
// Set VITE_USE_MOCK_API=true in .env to use mock data
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API === 'true';
export const USE_MOCK_DATA = USE_MOCK_API; // Alias for backward compatibility

// Mock users for different roles
export const MOCK_USERS = {
  admin: {
    date_joined: "2024-01-01T00:00:00Z",
    email: "manager@winedge.com",
    expiry_time: null,
    groups: ["admin"],
    id: "2",
    is_active: true,
    is_owner: false,
    is_superuser: false,
    license_expiry: "2025-12-31T23:59:59Z",
    username: "manager",
  },
  operator: {
    date_joined: "2024-01-01T00:00:00Z",
    email: "operator@winedge.com",
    expiry_time: null,
    groups: ["operator"],
    id: "3",
    is_active: true,
    is_owner: false,
    is_superuser: false,
    license_expiry: "2025-12-31T23:59:59Z",
    username: "operator",
  },
  superuser: {
    date_joined: "2024-01-01T00:00:00Z",
    email: "admin@winedge.com",
    expiry_time: null,
    groups: ["admin"],
    id: "1",
    is_active: true,
    is_owner: true,
    is_superuser: true,
    license_expiry: "2025-12-31T23:59:59Z",
    username: "admin",
  },
};

// Default mock user (admin)
export const MOCK_USER = MOCK_USERS.admin;

// Mock credentials that will be accepted
export const MOCK_CREDENTIALS = [
  { email: "admin@winedge.com", password: "admin123", user: MOCK_USERS.superuser },
  { email: "manager@winedge.com", password: "manager123", user: MOCK_USERS.admin },
  { email: "operator@winedge.com", password: "operator123", user: MOCK_USERS.operator },
  { email: "demo@winedge.com", password: "demo123", user: MOCK_USERS.operator },
];