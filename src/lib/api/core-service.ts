import type { AxiosRequestConfig } from 'axios';

import { type SystemInfoResponse,SystemInfoResponseSchema } from '@/lib/validator/core';

import { formatAPIError, logAPIError } from '../utils/error-formatter';
import { api } from './index';

export const coreService = {
  /**
   * Get real-time system information (CPU, Memory, GPU usage)
   */
  async getSystemInfo(config?: AxiosRequestConfig): Promise<SystemInfoResponse> {
    try {
      const response = await api.get('/core/instance-types/real-time', config);

      // Validate response data against schema
      const validatedData = SystemInfoResponseSchema.parse(response.data);

      return validatedData;
    } catch (error) {
      logAPIError('Get System Info', error);

      // Re-throw with formatted error
      const formatted = formatAPIError(error);
      throw new Error(
        formatted.details
          ? `${formatted.message}\n${formatted.details.join('\n')}`
          : formatted.message
      );
    }
  },
};
