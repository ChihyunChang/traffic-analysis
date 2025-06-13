import type { LicensesList } from '../../lib/validator/license';
import { licenseSchema } from '../../lib/validator/license';

// Simple raw mock key/license data
const RAW_MOCK_KEYS = [
  {
    id: 1,
    name: "Enterprise License 2024",
    description: "Main enterprise license",
    stored_filename: "enterprise_2024.lic",
    is_default: true,
    created_time: "2024-01-01T00:00:00Z",
    updated_time: "2024-01-01T00:00:00Z",
    created_user: {
      id: "admin-001",
      username: "admin"
    },
    expires_at: "2025-12-31T23:59:59Z",
    file_size: 4096,
    status: "active" as const,
  },
  {
    id: 2,
    name: "Development License",
    description: "Development environment license",
    stored_filename: "dev_license.lic",
    is_default: false,
    created_time: "2024-02-01T00:00:00Z",
    updated_time: "2024-02-01T00:00:00Z",
    created_user: {
      id: "dev-001",
      username: "developer"
    },
    expires_at: "2024-12-31T23:59:59Z",
    file_size: 2048,
    status: "active" as const,
  }
];

// Transform the raw data using the schema
export const MOCK_KEYS = RAW_MOCK_KEYS.map(key => licenseSchema.parse(key));
export const mockKeys = MOCK_KEYS; // Legacy export name

// Mock paginated response for keys
export const MOCK_KEYS_LIST: LicensesList = {
  count: MOCK_KEYS.length,
  next: null,
  previous: null,
  results: MOCK_KEYS,
};

// Legacy mock functions for compatibility
export const getMockKeys = () => MOCK_KEYS;
export const getMockKey = (id: number) => MOCK_KEYS.find(k => k.id === id);
export const createMockKey = (data: any) => {
  const newKey = licenseSchema.parse({
    ...data,
    id: Math.max(...MOCK_KEYS.map(k => k.id)) + 1,
    created_time: new Date().toISOString(),
    updated_time: new Date().toISOString(),
    created_user: { id: 'mock', username: 'mock' }
  });
  MOCK_KEYS.push(newKey);
  return newKey;
};
export const updateMockKey = (id: number, data: any) => {
  const index = MOCK_KEYS.findIndex(k => k.id === id);
  if (index >= 0) {
    MOCK_KEYS[index] = { ...MOCK_KEYS[index], ...data };
    return MOCK_KEYS[index];
  }
  return null;
};
export const deleteMockKey = (id: number) => {
  const index = MOCK_KEYS.findIndex(k => k.id === id);
  if (index >= 0) {
    return MOCK_KEYS.splice(index, 1)[0];
  }
  return null;
};