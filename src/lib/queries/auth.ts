import { useMutation, useQueryClient } from '@tanstack/react-query';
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
    onSuccess: ({ token }) => {
      localStorage.setItem('winedge-auth-token', token);
      
      // Show success notification with user info
      ErrorService.showSuccess(
        `${t('success.login')} - Welcome back, ${user?.email || 'User'}!`,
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
    mutationFn: () => authService.logout(),
    onError: (error) => {
      ErrorService.showError(error, {
        title: 'Logout Failed'
      });
    },
    onSuccess: () => {
      queryClient.setQueryData(userKeys.self(), null);
      queryClient.invalidateQueries({
        queryKey: userKeys.self(),
      });

      localStorage.removeItem('winedge-auth-token');
      
      ErrorService.showSuccess(t('success.logout'));
    },
  });
}