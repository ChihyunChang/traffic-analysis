import type { LicensesList } from '../../lib/validator/license';
import { licenseSchema } from '../../lib/validator/license';

// Simple raw mock data that will be transformed by the schema
const RAW_MOCK_LICENSES = [
  {
    id: 1,
    name: "Production License 2024",
    description: "Enterprise production license for 2024",
    stored_filename: "winedge_prod_2024_enterprise.lic",
    is_default: true,
    created_time: "2024-01-01T00:00:00Z",
    updated_time: "2024-01-01T00:00:00Z",
    created_user: {
      id: "admin-001",
      username: "admin"
    },
    expires_at: "2026-01-01T23:59:59Z",
    file_size: 4096,
    status: "active" as const,
  },
  {
    id: 2,
    name: "Development License Q1 2024",
    description: "Development license for Q1 2024",
    stored_filename: "winedge_dev_q1_2024.lic",
    is_default: false,
    created_time: "2024-02-01T10:00:00Z",
    updated_time: "2024-02-01T10:00:00Z",
    created_user: {
      id: "dev-001",
      username: "developer"
    },
    expires_at: "2024-03-31T23:59:59Z",
    file_size: 2048,
    status: "expired" as const,
  },
  {
    id: 3,
    name: "Trial License",
    description: "30-day trial license",
    stored_filename: "winedge_trial_30day.lic",
    is_default: false,
    created_time: "2024-03-01T14:00:00Z",
    updated_time: "2024-03-01T14:00:00Z",
    created_user: {
      id: "trial-001",
      username: "trial_user"
    },
    expires_at: "2024-03-31T23:59:59Z",
    file_size: 1024,
    status: "expired" as const,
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
export const uploadMockLicense = (data: any) => {
  const newLicense = licenseSchema.parse({
    ...data,
    id: Math.max(...MOCK_LICENSES.map(l => l.id)) + 1,
    created_time: new Date().toISOString(),
    updated_time: new Date().toISOString(),
    created_user: { id: 'mock', username: 'mock' }
  });
  MOCK_LICENSES.push(newLicense);
  return newLicense;
};
export const updateMockLicense = (id: number, data: any) => {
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