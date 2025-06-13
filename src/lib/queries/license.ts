import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from 'react-i18next';

import { licenseService } from '../api/license-service';
import type { CreateLicenseRequest, License, LicensesList, UpdateLicenseRequest } from '../validator/license';

// Query keys
export const licenseKeys = {
  all: ['licenses'] as const,
  detail: (id: number) => [...licenseKeys.details(), id] as const,
  details: () => [...licenseKeys.all, 'detail'] as const,
  list: (params?: { page?: number; size?: number }) => [...licenseKeys.lists(), params] as const,
  lists: () => [...licenseKeys.all, 'list'] as const,
};

// Get licenses list with pagination
export function useLicenses(params?: { page?: number; size?: number }) {
  return useQuery<LicensesList>({
    queryFn: async () => {
      return licenseService.getLicenses({
        page: params?.page?.toString(),
        page_size: params?.size?.toString() || 'all'
      });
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
  
  return useMutation<License, Error, { name: string; is_default: boolean; file: File }>({
    mutationFn: (data: { name: string; is_default: boolean; file: File }) => 
      licenseService.uploadLicense({
        file: data.file,
        is_default: data.is_default,
        name: data.name
      } as CreateLicenseRequest & { file: File }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      notifications.show({
        title: t('common:notifications.success'),
        message: t('common:success.licenseUploaded'),
        color: 'green',
      });
    },
    onError: (error) => {
      notifications.show({
        title: t('common:notifications.error'),
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        color: 'red',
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
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      notifications.show({
        title: t('common:notifications.success'),
        message: t('common:success.licenseUpdated'),
        color: 'green',
      });
    },
    onError: (error) => {
      notifications.show({
        title: t('common:notifications.error'),
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        color: 'red',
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      notifications.show({
        title: t('common:notifications.success'),
        message: t('common:success.licenseDeleted'),
        color: 'green',
      });
    },
    onError: (error) => {
      notifications.show({
        title: t('common:notifications.error'),
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        color: 'red',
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: licenseKeys.lists() });
      notifications.show({
        title: t('common:notifications.success'),
        message: t('common:success.defaultLicenseSet'),
        color: 'green',
      });
    },
    onError: (error) => {
      notifications.show({
        title: t('common:notifications.error'),
        message: error instanceof Error ? error.message : t('common:errors.API_GENERIC'),
        color: 'red',
      });
    },
  });
}