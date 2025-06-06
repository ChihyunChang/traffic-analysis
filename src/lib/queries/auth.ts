import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

import { ErrorService } from '@/lib/errors';

import { authService } from '../api';
import type { LoginPayload } from '../validator/auth';
import { userKeys } from './user';

export function useLogin() {
  const queryClient = useQueryClient();
  const { t } = useTranslation('common');

  return useMutation({
    mutationFn: (body: LoginPayload) => authService.login(body),
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Login Failed'
      });
    },
    onSuccess: (data) => {
      localStorage.setItem('token', data.token);
      
      // Show success notification
      ErrorService.showSuccess(
        t('success.login'),
        { title: t('notifications.success') }
      );

      queryClient.resetQueries({
        queryKey: userKeys.self(),
      });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const { t } = useTranslation('common');

  return useMutation({
    mutationFn: async () => {
      try {
        await authService.logout();
      } catch (error) {
        // If we get a 401, the token is already invalid, so we can ignore it
        // If we get a 500 with "NoneType" error, it means the token doesn't exist on backend
        if (axios.isAxiosError(error)) {
          if (error.response?.status === 401) {
            // Token already invalid, this is expected
            return;
          }
          if (error.response?.status === 500) {
            // Check for the specific "NoneType" error that occurs when token doesn't exist
            const errorMessage = JSON.stringify(error.response?.data || '');
            if (errorMessage.includes('NoneType') || errorMessage.includes('delete')) {
              // Token doesn't exist on backend, treat as successful logout
              return;
            }
          }
        }
        // Re-throw other errors
        throw error;
      }
    },
    onError: () => {
      // Even if logout fails, clear local state
      queryClient.setQueryData(userKeys.self(), null);
      queryClient.invalidateQueries({
        queryKey: userKeys.self(),
      });
      localStorage.removeItem('token');
    },
    onSuccess: () => {
      queryClient.setQueryData(userKeys.self(), null);
      queryClient.invalidateQueries({
        queryKey: userKeys.self(),
      });

      localStorage.removeItem('token');
    },
  });
}