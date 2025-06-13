import type { License, LicensesList } from '../../lib/validator/license';
import { licenseSchema } from '../../lib/validator/license';

// Simple raw mock data that will be transformed by the schema
const RAW_MOCK_LICENSES = [
  {
    created_time: "2024-01-01T00:00:00Z",
    created_user: {
      id: "admin-001",
      username: "admin"
    },
    description: "Enterprise production license for 2024",
    expires_at: "2026-01-01T23:59:59Z",
    file_size: 4096,
    id: 1,
    is_default: true,
    name: "Production License 2024",
    status: "active" as const,
    stored_filename: "winedge_prod_2024_enterprise.lic",
    updated_time: "2024-01-01T00:00:00Z",
  },
  {
    created_time: "2024-02-01T10:00:00Z",
    created_user: {
      id: "dev-001",
      username: "developer"
    },
    description: "Development license for Q1 2024",
    expires_at: "2024-03-31T23:59:59Z",
    file_size: 2048,
    id: 2,
    is_default: false,
    name: "Development License Q1 2024",
    status: "expired" as const,
    stored_filename: "winedge_dev_q1_2024.lic",
    updated_time: "2024-02-01T10:00:00Z",
  },
  {
    created_time: "2024-03-01T14:00:00Z",
    created_user: {
      id: "trial-001",
      username: "trial_user"
    },
    description: "30-day trial license",
    expires_at: "2024-03-31T23:59:59Z",
    file_size: 1024,
    id: 3,
    is_default: false,
    name: "Trial License",
    status: "expired" as const,
    stored_filename: "winedge_trial_30day.lic",
    updated_time: "2024-03-01T14:00:00Z",
  }
];

// Transform the raw data using the schema
export const MOCK_LICENSES = RAW_MOCK_LICENSES.map(license => licenseSchema.parse(license));

// Mock paginated response
export const MOCK_LICENSES_LIST: LicensesList = {
  count: MOCK_LICENSES.length,
  next: null,
  previous: null,
  results: MOCK_LICENSES,
};

// Legacy mock functions for compatibility
export const getMockLicenses = () => MOCK_LICENSES;
export const getMockLicense = (id: number) => MOCK_LICENSES.find(l => l.id === id);
export const uploadMockLicense = (data: Partial<License>) => {
  const newLicense = licenseSchema.parse({
    ...data,
    created_time: new Date().toISOString(),
    created_user: { id: 'mock', username: 'mock' },
    id: Math.max(...MOCK_LICENSES.map(l => l.id)) + 1,
    updated_time: new Date().toISOString()
  });
  MOCK_LICENSES.push(newLicense);
  return newLicense;
};
export const updateMockLicense = (id: number, data: Partial<License>) => {
  const index = MOCK_LICENSES.findIndex(l => l.id === id);
  if (index >= 0) {
    MOCK_LICENSES[index] = { ...MOCK_LICENSES[index], ...data };
    return MOCK_LICENSES[index];
  }
  return null;
};
export const deleteMockLicense = (id: number) => {
  const index = MOCK_LICENSES.findIndex(l => l.id === id);
  if (index >= 0) {
    return MOCK_LICENSES.splice(index, 1)[0];
  }
  return null;
};