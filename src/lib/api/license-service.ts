import type { LicensePaginationParams } from '@/types/api';

import type {
  CreateLicenseRequest,
  License,
  LicensesList,
  UpdateLicenseRequest,
} from '../validator/license';
import {
  createLicenseSchema,
  licenseSchema,
  licensesListSchema,
  updateLicenseSchema,
} from '../validator/license';
import { clients } from './index';

const api = clients.v1.private;

export const licenseService = {
  /**
   * Create a new license
   */
  async create(data: CreateLicenseRequest): Promise<License> {
    // Validate the input data
    const validatedData = createLicenseSchema.parse(data);

    const formData = new FormData();
    formData.append('name', validatedData.name);
    formData.append('file', validatedData.file);

    // Handle description - ensure it's always a string
    formData.append('description', validatedData.description || '');

    // Handle is_default - ensure it's always included
    formData.append('is_default', String(validatedData.is_default ?? false));

    const response = await api.post('/licenses', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return licenseSchema.parse(response.data);
  },

  /**
   * Delete a license
   */
  async delete(id: number): Promise<void> {
    await api.delete(`/licenses/${id}`);
  },

  async deleteLicense(id: number): Promise<void> {
    return this.delete(id);
  },


  /**
   * Get a single license by ID
   */
  async get(id: number): Promise<License> {
    const response = await api.get(`/licenses/${id}`);
    return licenseSchema.parse(response.data);
  },

  async getLicense(id: number): Promise<License> {
    return this.get(id);
  },

  // Additional methods to match the expected API interface
  async getLicenses(params?: Record<string, string>): Promise<LicensesList> {
    return this.list(params as LicensePaginationParams);
  },

  /**
   * Get all licenses with pagination
   */
  async list(params?: LicensePaginationParams): Promise<LicensesList> {
    const response = await api.get('/licenses', { params });
    
    // Handle both paginated and non-paginated responses
    if (Array.isArray(response.data)) {
      // Non-paginated response (when page_size=all)
      const licenses = response.data.map(item => licenseSchema.parse(item));
      return {
        count: licenses.length,
        next: null,
        previous: null,
        results: licenses,
      };
    } else {
      // Paginated response
      return licensesListSchema.parse(response.data);
    }
  },

  /**
   * Set a license as default
   */
  async setDefault(id: number): Promise<License> {
    return this.update(id, { is_default: true, description: '' });
  },

  async setDefaultLicense(id: number): Promise<License> {
    return this.setDefault(id);
  },

  /**
   * Update a license
   */
  async update(id: number, data: UpdateLicenseRequest): Promise<License> {
    const validatedData = updateLicenseSchema.parse(data);
    const response = await api.patch(`/licenses/${id}`, validatedData);
    return licenseSchema.parse(response.data);
  },

  async updateLicense(id: number, data: UpdateLicenseRequest): Promise<License> {
    return this.update(id, data);
  },

  async uploadLicense(data: CreateLicenseRequest): Promise<License> {
    return this.create(data);
  },
};
