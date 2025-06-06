import {
  BackgroundImage,
  Box,
  Button,
  Card,
  Divider,
  Group,
  Paper,
  PasswordInput,
  rem,
  Stack,
  Text,
  TextInput,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import LanguageMenu from '@/components/layout/language-menu';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useErrorHandler } from '@/lib/errors';
import { useLogin } from '@/lib/queries/auth';
import type { LoginPayload } from '@/lib/validator/auth';

export default function LoginPage() {
  const { t } = useTranslation('auth');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';
  const navigate = useNavigate();
  const { getFieldError } = useErrorHandler();
  const { mutate: login, error, isPending } = useLogin();

  const form = useForm<LoginPayload>({
    initialValues: {
      email: '',
      password: '',
    },
    validate: {
      email: (value) => {
        if (!value) return t('form.emailRequired', 'Email is required');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return t('form.emailInvalid', 'Invalid email address');
        }
        return null;
      },
      password: (value) => {
        if (!value) return t('form.passwordRequired', 'Password is required');
        if (value.length < 6) {
          return t('form.passwordTooShort', 'Password must be at least 6 characters');
        }
        return null;
      },
    },
  });

  const handleSubmit = form.onSubmit((values) => {
    login(values, {
      onSuccess: () => {
        navigate('/');
      },
    });
  });

  // For development - show correct credentials
  const showCredentials = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_API === 'true';
  const mockCredentials = [
    { email: 'admin@winedge.com', password: 'admin123', role: 'Admin' },
    { email: 'user@winedge.com', password: 'user123', role: 'User' },
    { email: 'demo@winedge.com', password: 'demo123', role: 'Demo' },
  ];

  const backgroundUrl =
    'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?q=80&w=1974&auto=format&fit=crop';

  return (
    <Box className="h-screen w-full overflow-hidden flex">
      <Box className="flex-1 hidden md:block">
        <BackgroundImage src={backgroundUrl} className="h-full w-full" />
      </Box>

      <Box
        className={`flex-1 flex items-center justify-center ${
          isDark
            ? 'bg-gradient-to-r from-gray-900 to-gray-800'
            : 'bg-gradient-to-r from-blue-50 to-indigo-50'
        }`}
      >
        <Box className="absolute top-4 right-4">
          <Group gap="xs">
            <LanguageMenu />
            <ThemeToggle />
          </Group>
        </Box>

        <Paper
          withBorder
          shadow="md"
          p={30}
          mt={30}
          radius="md"
          style={{
            backdropFilter: 'blur(8px)',
            backgroundColor: isDark
              ? theme.colors.dark?.[7] || 'rgba(26, 27, 30, 0.95)'
              : theme.other?.backgrounds?.glassMorphism || 'rgba(255, 255, 255, 0.9)',
            borderColor: isDark
              ? theme.colors.dark?.[5] || theme.colors.gray[7]
              : theme.colors.gray[2],
            maxWidth: '400px',
            width: '100%',
          }}
        >
          <Stack align="center" mb={rem(20)}>
            <Title
              order={1}
              style={{
                color: isDark ? theme.colors.blue[4] : theme.colors.blue[5],
                fontWeight: 700,
                letterSpacing: '-0.5px',
              }}
              size={rem(32)}
            >
              Traffic Train Analytics
            </Title>
            <Text size="sm" c="dimmed">
              {t('subtitle', 'Sign in to your account')}
            </Text>
          </Stack>

          <form onSubmit={handleSubmit}>
            <TextInput
              withAsterisk
              label={t('form.email', 'Email')}
              placeholder={t('form.emailPlaceholder', 'Enter your email')}
              size="md"
              error={getFieldError(error, 'email')}
              {...form.getInputProps('email')}
              mb="md"
            />
            <PasswordInput
              withAsterisk
              label={t('form.password', 'Password')}
              placeholder={t('form.passwordPlaceholder', 'Enter your password')}
              size="md"
              error={getFieldError(error, 'password')}
              {...form.getInputProps('password')}
              mb="xl"
            />
            <Button fullWidth size="md" loading={isPending} type="submit" color="blue">
              {t('form.submit', 'Sign In')}
            </Button>
          </form>

          {showCredentials && (
            <>
              <Divider label="Development Credentials" labelPosition="center" my="lg" />

              <Stack gap="xs">
                {mockCredentials.map((cred, index) => (
                  <Card
                    key={index}
                    withBorder
                    p="xs"
                    radius="md"
                    style={{
                      backgroundColor: isDark
                        ? theme.colors.dark?.[6] || theme.colors.gray[8]
                        : theme.white,
                      borderColor: isDark
                        ? theme.colors.dark?.[4] || theme.colors.gray[7]
                        : theme.colors.gray[3],
                    }}
                  >
                    <Group justify="space-between">
                      <Box>
                        <Text size="sm" fw={500}>
                          {cred.role} Account
                        </Text>
                        <Text size="xs" c="dimmed">
                          Email: {cred.email}
                        </Text>
                        <Text size="xs" c="dimmed">
                          Password: {cred.password}
                        </Text>
                      </Box>
                      <Button
                        variant="light"
                        onClick={() => {
                          form.setFieldValue('email', cred.email);
                          form.setFieldValue('password', cred.password);
                        }}
                        size="xs"
                      >
                        Use
                      </Button>
                    </Group>
                  </Card>
                ))}
              </Stack>
            </>
          )}
        </Paper>
      </Box>
    </Box>
  );
}
