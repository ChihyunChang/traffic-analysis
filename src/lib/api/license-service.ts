import { USE_MOCK_API } from '../config/mock-config';
import { ErrorService } from '../errors';
import type { 
  CreateLicenseRequest, 
  License, 
  LicensesList,
  UpdateLicenseRequest
} from '../validator/license';
import { licenseSchema, licensesListSchema } from '../validator/license';
import { clients } from './index';

const api = clients.v1.private;

// Mock data for development - using schema transformation
const RAW_MOCK_LICENSES = [
  {
    created_time: '2024-01-15T10:00:00Z',
    created_user: {
      id: 'admin-001',
      username: 'admin'
    },
    description: 'Enterprise license for production',
    expires_at: null,
    file_size: 2048,
    id: 1,
    is_default: true,
    name: 'Enterprise License 2024',
    status: 'active' as const,
    stored_filename: 'winedge_enterprise_2024.lic',
    updated_time: '2024-01-15T10:00:00Z',
  },
  {
    created_time: '2024-02-01T14:30:00Z',
    created_user: {
      id: 'dev-001',
      username: 'john.doe'
    },
    description: 'Development environment license',
    expires_at: '2024-12-31T23:59:59Z',
    file_size: 1536,
    id: 2,
    is_default: false,
    name: 'Development License 2024',
    status: 'active' as const,
    stored_filename: 'winedge_development_2024.lic',
    updated_time: '2024-02-01T14:30:00Z',
  },
  {
    created_time: '2024-01-01T09:00:00Z',
    created_user: {
      id: 'trial-001',
      username: 'trial.user'
    },
    description: 'Trial license with limited duration',
    expires_at: '2024-06-30T23:59:59Z',
    file_size: 1024,
    id: 3,
    is_default: false,
    name: 'Trial License 2024',
    status: 'expired' as const,
    stored_filename: 'winedge_trial_2024.lic',
    updated_time: '2024-01-01T09:00:00Z',
  },
];

// Transform using the schema to ensure type compatibility
const MOCK_LICENSES = RAW_MOCK_LICENSES.map(license => licenseSchema.parse(license));

export const licenseService = {
  
  // Delete a license
  async deleteLicense(id: number): Promise<void> {
    try {
      await api.delete(`/licenses/${id}`);
    } catch (error) {
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise(resolve => setTimeout(resolve, 500));
        const index = MOCK_LICENSES.findIndex(l => l.id === id);
        if (index === -1) {
          throw new Error('License not found');
        }
        MOCK_LICENSES.splice(index, 1);
        return;
      }
      throw error;
    }
  },

  // Get a single license by ID
  async getLicense(id: number): Promise<License> {
    try {
      const { data } = await api.get(`/licenses/${id}`);
      return licenseSchema.parse(data);
    } catch (error) {
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise(resolve => setTimeout(resolve, 300));
        const license = MOCK_LICENSES.find(l => l.id === id);
        if (!license) {
          throw new Error('License not found');
        }
        return license;
      }
      throw error;
    }
  },

  // Get all licenses with pagination
  async getLicenses(params?: { page?: string; page_size?: string }): Promise<LicensesList> {
    try {
      const { data } = await api.get('/licenses', { params });
      return licensesListSchema.parse(data);
    } catch (error) {
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const page = params?.page ? parseInt(params.page) : 1;
        const pageSize = params?.page_size === 'all' ? 999 : (params?.page_size ? parseInt(params.page_size) : 10);
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        
        const paginatedLicenses = MOCK_LICENSES.slice(start, end);
        
        return {
          count: MOCK_LICENSES.length,
          next: end < MOCK_LICENSES.length ? `/api/v1/licenses?page=${page + 1}&page_size=${pageSize}` : null,
          previous: page > 1 ? `/api/v1/licenses?page=${page - 1}&page_size=${pageSize}` : null,
          results: paginatedLicenses,
        };
      }
      throw error;
    }
  },

  // Set license as default
  async setDefaultLicense(id: number): Promise<License> {
    return this.updateLicense(id, { is_default: true });
  },

  // Update a license
  async updateLicense(id: number, updateData: UpdateLicenseRequest): Promise<License> {
    try {
      const { data } = await api.patch(`/licenses/${id}`, updateData);
      return licenseSchema.parse(data);
    } catch (error) {
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise(resolve => setTimeout(resolve, 600));
        
        const licenseIndex = MOCK_LICENSES.findIndex(l => l.id === id);
        if (licenseIndex === -1) {
          throw new Error('License not found');
        }
        
        // If setting as default, remove default from other licenses
        if (updateData.is_default) {
          MOCK_LICENSES.forEach(l => l.is_default = false);
        }
        
        MOCK_LICENSES[licenseIndex] = {
          ...MOCK_LICENSES[licenseIndex],
          ...updateData,
        };
        
        return MOCK_LICENSES[licenseIndex];
      }
      throw error;
    }
  },

  // Upload a new license
  async uploadLicense(data: CreateLicenseRequest & { file: File }): Promise<License> {
    try {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('file', data.file);
      formData.append('is_default', data.is_default.toString());

      const { data: responseData } = await api.post('/licenses', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return licenseSchema.parse(responseData);
    } catch (error) {
      if (USE_MOCK_API || ErrorService.isNetworkError(error)) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // If setting as default, remove default from existing licenses
        if (data.is_default) {
          MOCK_LICENSES.forEach(l => l.is_default = false);
        }
        
        // Create raw license data and transform it
        const rawLicense = {
          created_time: new Date().toISOString(),
          created_user: {
            id: 'current-user',
            username: 'current_user'
          },
          description: `Uploaded license: ${data.name}`,
          expires_at: null,
          file_size: data.file.size,
          id: Math.max(...MOCK_LICENSES.map(l => l.id)) + 1,
          is_default: data.is_default,
          name: data.name,
          status: 'active' as const,
          stored_filename: data.file.name,
          updated_time: new Date().toISOString(),
        };
        
        const newLicense = licenseSchema.parse(rawLicense);
        
        MOCK_LICENSES.push(newLicense);
        return newLicense;
      }
      throw error;
    }
  },
};