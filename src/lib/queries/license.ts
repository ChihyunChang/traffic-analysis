import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { LicensePaginationParams } from '../../types/pagination';
import { licenseService } from '../api/license-service';
import type { CreateLicenseRequest, License, LicensesList, UpdateLicenseRequest } from '../validator/license';

// Query keys
export const licenseKeys = {
  all: ['licenses'] as const,
  detail: (id: number) => [...licenseKeys.details(), id] as const,
  details: () => [...licenseKeys.all, 'detail'] as const,
  list: (params?: { page?: number; size?: number }) => [...licenseKeys.lists(), params] as const,
  lists: () => [...licenseKeys.all, 'list'] as const,
  paginated: (params?: LicensePaginationParams) => [...licenseKeys.all, 'paginated', params] as const,
};

// Get licenses list with pagination
export function useLicenses(params?: { page?: number; size?: number }) {
  return useQuery<LicensesList>({
    queryFn: async () => {
      const queryParams: Record<string, string> = {};
      if (params?.page) queryParams.page = params.page.toString();
      if (params?.size) queryParams.page_size = params.size.toString();
      else queryParams.page_size = 'all';
      
      return licenseService.getLicenses(queryParams);
    },
    queryKey: licenseKeys.list(params),
  });
}

// Get single license details
export function useLicenseDetails(id: number) {
  return useQuery<License>({
    enabled: !!id,
    queryFn: async () => {
      return licenseService.getLicense(id);
    },
    queryKey: licenseKeys.detail(id),
  });
}

// Upload license mutation
export function useUploadLicense() {
  const queryClient = useQueryClient();
  const { t } = useTranslation(['common', 'licenses']);
  
  return useMutation<License, Error, CreateLicenseRequest>({
    mutationFn: (data: CreateLicenseRequest) => 
      licenseService.uploadLicense(data),
    onError: (error) => {
      notifications.show({
        color: 'red',
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        title: t('common:notifications.error'),
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      const messageKey = variables.is_default 
        ? 'licenses:notifications.uploadSuccessWithDefault' 
        : 'licenses:notifications.uploadSuccessMessage';
      notifications.show({
        color: 'green',
        message: t(messageKey, { 
          name: variables.name
        }),
        title: t('licenses:notifications.uploadSuccess'),
      });
    },
  });
}

// Update license mutation
export function useUpdateLicense() {
  const queryClient = useQueryClient();
  const { t } = useTranslation(['common', 'licenses']);
  
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateLicenseRequest }) => 
      licenseService.updateLicense(id, data),
    onError: (error) => {
      notifications.show({
        color: 'red',
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        title: t('common:notifications.error'),
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: licenseKeys.all });
      notifications.show({
        color: 'green',
        message: t('common:success.licenseUpdated'),
        title: t('common:notifications.success'),
      });
    },
  });
}

// Delete license mutation
export function useDeleteLicense() {
  const queryClient = useQueryClient();
  const { t } = useTranslation(['common', 'licenses']);
  
  return useMutation({
    mutationFn: (id: number) => licenseService.deleteLicense(id),
    onError: (error) => {
      notifications.show({
        color: 'red',
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        title: t('common:notifications.error'),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      notifications.show({
        color: 'green',
        message: t('common:success.licenseDeleted'),
        title: t('common:notifications.success'),
      });
    },
  });
}

// Set default license mutation
export function useSetDefaultLicense() {
  const queryClient = useQueryClient();
  const { t } = useTranslation(['common', 'licenses']);
  
  return useMutation({
    mutationFn: (id: number) => licenseService.setDefaultLicense(id),
    onError: (error) => {
      notifications.show({
        color: 'red',
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        title: t('common:notifications.error'),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      notifications.show({
        color: 'green',
        message: t('common:success.defaultLicenseSet'),
        title: t('common:notifications.success'),
      });
    },
  });
}

// Get licenses with server-side pagination
export function useLicensesPaginated(params?: LicensePaginationParams) {
  return useQuery<LicensesList>({
    queryFn: async () => {
      // Build query params
      const queryParams: Record<string, string> = {};
      
      if (params?.page) queryParams.page = params.page.toString();
      if (params?.page_size) queryParams.page_size = params.page_size.toString();
      if (params?.name) queryParams.search = params.name;
      if (params?.is_default) queryParams.is_default = params.is_default;
      if (params?.ordering) queryParams.ordering = params.ordering;
      
      return licenseService.getLicenses(queryParams);
    },
    queryKey: licenseKeys.paginated(params),
  });
}