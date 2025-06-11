import { deleteMockLicense,getMockLicense, getMockLicenses, updateMockLicense, uploadMockLicense } from '../../mocks/data/licenses';
import type { 
  CreateLicenseRequest, 
  License, 
  LicensesResponse, 
  UILicense,
  UpdateLicenseRequest} from '../../types/api';
import { USE_MOCK_DATA } from '../config/mock-data';
import { clients } from './index';

const api = clients.v1.private;

export const licenseService = {
  
  // Delete a license
  deleteLicense: async (id: number): Promise<void> => {
    if (USE_MOCK_DATA.licenses) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const success = deleteMockLicense(id);
      if (!success) throw new Error('License not found');
      return;
    }
    await api.delete(`/licenses/${id}`);
  },

  // Get a single license by ID
  getLicense: async (id: number): Promise<UILicense> => {
    if (USE_MOCK_DATA.licenses) {
      await new Promise(resolve => setTimeout(resolve, 300));
      const license = getMockLicense(id);
      if (!license) throw new Error('License not found');
      return license as UILicense;
    }
    const response = await api.get<License>(`/licenses/${id}`);
    // Map API response to UI format
    return {
      ...response.data,
      file_name: response.data.stored_filename,
      uploaded_at: response.data.created_time,
      uploaded_by: response.data.created_user.username
    };
  },

  // Get all licenses with pagination
  getLicenses: async (params?: { page?: string; page_size?: string }): Promise<LicensesResponse> => {
    if (USE_MOCK_DATA.licenses) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const mockResult = getMockLicenses(
        params?.page ? parseInt(params.page) : 1, 
        params?.page_size === 'all' ? 999 : (params?.page_size ? parseInt(params.page_size) : 10)
      );
      // Map mock results to include both UI and API fields
      return {
        ...mockResult,
        results: mockResult.results.map(license => ({
          ...license,
          created_time: license.uploaded_at || new Date().toISOString(),
          created_user: {
            id: '1',
            username: license.uploaded_by || 'admin'
          },
          description: license.name,
          stored_filename: license.file_name || '',
          updated_time: license.uploaded_at || new Date().toISOString()
        }))
      } as LicensesResponse;
    }
    const response = await api.get<LicensesResponse>('/licenses', { params });
    return response.data;
  },

  // Set license as default
  setDefaultLicense: async (id: number): Promise<UILicense> => {
    return licenseService.updateLicense(id, { is_default: true });
  },

  // Update a license
  updateLicense: async (id: number, data: UpdateLicenseRequest): Promise<UILicense> => {
    if (USE_MOCK_DATA.licenses) {
      await new Promise(resolve => setTimeout(resolve, 600));
      const license = updateMockLicense(id, data);
      if (!license) throw new Error('License not found');
      return license as UILicense;
    }
    const response = await api.patch<License>(`/licenses/${id}`, data);
    // Map API response to UI format
    return {
      ...response.data,
      file_name: response.data.stored_filename,
      uploaded_at: response.data.created_time,
      uploaded_by: response.data.created_user.username
    };
  },

  // Upload a new license
  uploadLicense: async (data: CreateLicenseRequest & { file: File }): Promise<UILicense> => {
    if (USE_MOCK_DATA.licenses) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return uploadMockLicense(data) as UILicense;
    }
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('file', data.file);
    if (data.description) {
      formData.append('description', data.description);
    }
    formData.append('is_default', data.is_default || 'false');

    const response = await api.post<License>('/licenses', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    // Map API response to UI format
    return {
      ...response.data,
      file_name: response.data.stored_filename,
      file_size: data.file.size,
      uploaded_at: response.data.created_time,
      uploaded_by: response.data.created_user.username
    };
  },
};