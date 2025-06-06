import {
  Button,
  Divider,
  Group,
  MultiSelect,
  PasswordInput,
  Stack,
  TextInput,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useForm, zodResolver } from '@mantine/form';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';

import type { CreateUserRequest, UserGroups } from '../../lib/validator/user';
import { createUserSchema } from '../../lib/validator/user';

interface UserFormProps {
  onSubmit: (values: CreateUserRequest | { groups: UserGroups }) => void;
  isLoading?: boolean;
  onCancel?: () => void;
  submitLabel?: string;
  isEdit?: boolean;
  initialValues?: Partial<CreateUserRequest & { username: string; email: string; groups?: UserGroups }>;
}

export function UserForm({ 
  onSubmit, 
  isLoading, 
  onCancel, 
  submitLabel,
  isEdit = false,
  initialValues 
}: UserFormProps) {
  const { t } = useTranslation(['users', 'common']);
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  const form = useForm<CreateUserRequest>({
    initialValues: {
      email: initialValues?.email || '',
      groups: initialValues?.groups || ['operator'],
      password: '',
      password2: '',
      username: initialValues?.username || '',
    },
    validate: isEdit ? undefined : zodResolver(createUserSchema),
  });

  const groupOptions: { value: 'admin' | 'operator'; label: string }[] = [
    { label: t('users:role.admin'), value: 'admin' },
    { label: t('users:role.operator'), value: 'operator' },
  ];

  const handleSubmit = (values: CreateUserRequest) => {
    if (isEdit) {
      // For edit, only pass the fields that can be changed
      onSubmit({ groups: values.groups });
    } else {
      onSubmit(values);
    }
  };

  return (
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <Stack gap="md">
        <TextInput
          label={t('users:form.username')}
          placeholder={t('users:form.usernamePlaceholder')}
          leftSection={<Icons.User size={16} />}
          required={!isEdit}
          disabled={isEdit}
          {...form.getInputProps('username')}
        />

        <TextInput
          label={t('users:form.email')}
          placeholder={t('users:form.emailPlaceholder')}
          type="email"
          leftSection={<Icons.Mail size={16} />}
          required={!isEdit}
          disabled={isEdit}
          {...form.getInputProps('email')}
        />

        {!isEdit && (
          <>
            <PasswordInput
              label={t('users:form.password')}
              placeholder={t('users:form.passwordPlaceholder')}
              leftSection={<Icons.Lock size={16} />}
              required
              {...form.getInputProps('password')}
            />

            <PasswordInput
              label={t('users:form.confirmPassword')}
              placeholder={t('users:form.confirmPasswordPlaceholder')}
              leftSection={<Icons.Lock size={16} />}
              required
              {...form.getInputProps('password2')}
            />
          </>
        )}

        <MultiSelect
          label={t('users:form.role')}
          placeholder={t('users:form.rolePlaceholder')}
          leftSection={<Icons.UserCircle size={16} />}
          data={groupOptions}
          required
          {...form.getInputProps('groups')}
        />

        <Group justify="flex-end" mt="xl">
          {onCancel && (
            <Button variant="subtle" onClick={onCancel} disabled={isLoading}>
              {t('common:button.cancel')}
            </Button>
          )}
          <Button type="submit" loading={isLoading}>
            {submitLabel || t('users:form.createUser')}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}