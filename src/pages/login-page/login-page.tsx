import {
  BackgroundImage,
  Box,
  Button,
  Card,
  Center,
  Divider,
  Group,
  Loader,
  Paper,
  PasswordInput,
  rem,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";

import { useErrorHandler } from "@/lib/errors";
import { useLogin } from "@/lib/queries/auth";
import { useSiteConfig } from "@/lib/queries/config";
import { useSelf } from "@/lib/queries/user";
import { createLoginFormInputSchema } from "@/lib/validator/auth";

export function LoginPage() {
  const { t } = useTranslation(["common", "auth"]);
  const navigate = useNavigate();
  const { getFieldError } = useErrorHandler();
  const { data: siteConfig } = useSiteConfig();
  const { mutateAsync: login, isPending: isLoggingIn, error } = useLogin();
  const {
    data: self,
    isSuccess: isSelfSuccess,
    isError: isSelfError,
  } = useSelf();

  const form = useForm({
    initialValues: {
      email: "",
      password: "",
    },
    validate: zodResolver(createLoginFormInputSchema(t)),
  });

  if (self && isSelfSuccess) {
    return <Navigate to="/" replace />;
  }

  if (!isSelfSuccess && !isSelfError) {
    return (
      <Center className="h-screen w-full">
        <Loader size="xl" />
      </Center>
    );
  }

  const backgroundUrl =
    "https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?q=80&w=1974&auto=format&fit=crop";

  // This handles the actual login attempt
  const handleLogin = async (values: { email: string; password: string }) => {
    try {
      await login(values);
      navigate('/');
    } catch (err) {
      // Errors are now handled automatically by the login mutation
      console.error('Login failed:', err);
    }
  };

  return (
    <Box className="h-screen w-full overflow-hidden flex">
      <Box className="flex-1 hidden md:block">
        <BackgroundImage src={backgroundUrl} className="h-full w-full" />
      </Box>

      <Box className="flex-1 flex items-center justify-center bg-gradient-to-r from-blue-50 to-indigo-50">
        <Paper
          withBorder
          shadow="md"
          p={30}
          mt={30}
          radius="md"
          style={{
            backdropFilter: "blur(8px)",
            backgroundColor: theme.other.backgrounds.glassMorphism,
            maxWidth: "400px",
            width: "100%",
          }}
        >
          <Stack align="center" mb={rem(20)}>
            <Title
              order={1}
              style={{
                color: theme.colors.blue[5],
                fontWeight: 700,
                letterSpacing: "-0.5px",
              }}
              size={rem(32)}
            >
              {siteConfig?.name || "WinEdge"}
            </Title>
            <Text size="sm" c="dimmed">
              {t("auth:login.welcome")}
            </Text>
          </Stack>

          <form
            className="flex flex-col gap-4"
            onSubmit={form.onSubmit(handleLogin)}
          >
            <TextInput
              withAsterisk
              label={t("common:label.email")}
              placeholder={t("common:placeholders.email")}
              size="md"
              error={getFieldError(error, 'email')}
              {...form.getInputProps("email")}
            />
            <PasswordInput
              withAsterisk
              label={t("common:label.password")}
              placeholder={t("common:placeholders.password")}
              size="md"
              error={getFieldError(error, 'password')}
              {...form.getInputProps("password")}
            />
            <Group justify="space-between" mt="md">
              <Text size="sm" c="dimmed">
                {t("auth:login.forgot_password")}
              </Text>
            </Group>
            <Button
              fullWidth
              size="md"
              mt="xl"
              loading={isLoggingIn}
              type="submit"
              style={{
                backgroundColor: "#1890ff",
                color: "white",
              }}
            >
              {t("auth:button.login")}
            </Button>
          </form>
          
          {/* Mock Credentials Info */}
          <Divider
            label={t('common:login.mockCredentials')}
            labelPosition="center"
            my="lg"
          />
          
          <Stack gap="xs">
            <Card withBorder p="xs" radius="md">
              <Group justify="space-between">
                <Box>
                  <Text size="sm" fw={500}>{t('common:login.adminAccount')}</Text>
                  <Text size="xs" c="dimmed">{t('common:login.email')} admin@winedge.com</Text>
                  <Text size="xs" c="dimmed">{t('common:login.password')} admin123</Text>
                </Box>
                <Button
                  variant="light"
                  onClick={() => {
                    form.setValues({
                      email: "admin@winedge.com",
                      password: "admin123",
                    });
                  }}
                  size="xs"
                >
                  {t('common:login.use')}
                </Button>
              </Group>
            </Card>
            
            <Card withBorder p="xs" radius="md">
              <Group justify="space-between">
                <Box>
                  <Text size="sm" fw={500}>{t('common:login.userAccount')}</Text>
                  <Text size="xs" c="dimmed">{t('common:login.email')} user@winedge.com</Text>
                  <Text size="xs" c="dimmed">{t('common:login.password')} user123</Text>
                </Box>
                <Button
                  variant="light"
                  onClick={() => {
                    form.setValues({
                      email: "user@winedge.com",
                      password: "user123",
                    });
                  }}
                  size="xs"
                >
                  {t('common:login.use')}
                </Button>
              </Group>
            </Card>
            
            <Card withBorder p="xs" radius="md">
              <Group justify="space-between">
                <Box>
                  <Text size="sm" fw={500}>{t('common:login.demoAccount')}</Text>
                  <Text size="xs" c="dimmed">{t('common:login.email')} demo@winedge.com</Text>
                  <Text size="xs" c="dimmed">{t('common:login.password')} demo123</Text>
                </Box>
                <Button
                  variant="light"
                  onClick={() => {
                    form.setValues({
                      email: "demo@winedge.com",
                      password: "demo123",
                    });
                  }}
                  size="xs"
                >
                  {t('common:login.use')}
                </Button>
              </Group>
            </Card>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
