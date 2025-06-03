import {
  Avatar,
  Badge,
  Button,
  Center,
  Container,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Icons } from "@/components/icons";
import { PageLayout } from "@/components/page-layout/page-layout";
import { PageLoader } from "@/components/ui";
import { useLogout } from "@/lib/queries/auth";
import { useSelf } from "@/lib/queries/user";
import { formatDistanceToNow } from "@/lib/utils";
import type { Self } from "@/lib/validator/user";


interface ProfileEditModalProps {
  user: Self;
  opened: boolean;
  onClose: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ProfileEditModal(_props: ProfileEditModalProps) {
  // Placeholder for future edit functionality - will be implemented later
  return null;
}

export function ProfilePage() {
  const { t } = useTranslation(["users", "common"]);
  const navigate = useNavigate();
  
  const [editOpened, { open: openEdit, close: closeEdit }] = useDisclosure(false);

  // Get current user data
  const { data: user, isLoading, error, refetch } = useSelf();
  const { mutate: logout, isPending: isLoggingOut } = useLogout();

  const handleLogout = () => {
    modals.openConfirmModal({
      children: (
        <Text size="sm">
          {t("auth:logout.confirmation")}
        </Text>
      ),
      confirmProps: { color: "red" },
      labels: { cancel: t("common:action.cancel"), confirm: t("common:action.logout") },
      onConfirm: () => {
        logout(undefined, {
          onSuccess: () => {
            notifications.show({
              color: "green",
              message: t("auth:logout.successMessage"),
              title: t("auth:logout.success"),
            });
            navigate("/login");
          },
        });
      },
      title: t("auth:logout.title"),
    });
  };

  const getInitials = (user: Self) => {
    const firstName = user.first_name || "";
    const lastName = user.last_name || "";
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    return user.username.slice(0, 2).toUpperCase();
  };

  const getDisplayName = (user: Self) => {
    if (user.first_name && user.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user.username;
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case "admin":
        return "red";
      case "operator":
        return "blue";
      case "viewer":
        return "gray";
      default:
        return "gray";
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (error || !user) {
    return (
      <PageLayout title={t("users:profile.title")}>
        <Container size="md" py="xl">
          <Center style={{ minHeight: "60vh" }}>
            <Stack align="center" gap="xl">
              <ThemeIcon size={80} radius="xl" variant="light" color="red">
                <Icons.AlertCircle size={40} />
              </ThemeIcon>
              <Stack align="center" gap="xs">
                <Title order={2} c="dimmed">{t("users:profile.profileUnavailable")}</Title>
                <Text c="dimmed" size="md" ta="center">
                  {t("users:profile.profileLoadError")}
                </Text>
              </Stack>
              <Button 
                variant="light" 
                leftSection={<Icons.Refresh size={20} />}
                onClick={() => refetch()}
              >
                {t("users:profile.retry")}
              </Button>
            </Stack>
          </Center>
        </Container>
      </PageLayout>
    );
  }

  return (
    <PageLayout title={t("users:profile.title")}>
      <Container size="lg" py="md">
        <Stack gap="lg">
          {/* Profile Header */}
          <Paper p="xl" radius="md" withBorder>
            <Grid>
              <Grid.Col span={{ base: 12, md: 8 }}>
                <Group gap="lg" wrap="nowrap">
                  <Avatar
                    size={80}
                    radius="xl"
                    color={getRoleBadgeColor(user.role || "")}
                    variant="light"
                  >
                    <Text size="xl" fw={600}>
                      {getInitials(user)}
                    </Text>
                  </Avatar>
                  
                  <Stack gap="xs" style={{ flex: 1, minWidth: 0 }}>
                    <Group gap="sm" wrap="wrap">
                      <Title order={2} style={{ margin: 0 }}>
                        {getDisplayName(user)}
                      </Title>
                      <Badge
                        size="md"
                        variant="light"
                        color={getRoleBadgeColor(user.role || "")}
                        radius="sm"
                      >
                        {user.role ? t(`users:role.${user.role.toLowerCase()}`) : t("users:profile.user")}
                      </Badge>
                      {user.is_superuser && (
                        <Badge size="md" variant="filled" color="red" radius="sm">
                          {t("users:profile.superAdmin")}
                        </Badge>
                      )}
                    </Group>
                    
                    <Text c="dimmed" size="md">
                      {user.email}
                    </Text>
                    
                    <Group gap="md" wrap="wrap">
                      <Group gap="xs">
                        <Icons.Calendar size={16} />
                        <Text size="sm" c="dimmed">
                          {user.date_joined ? t("users:profile.joinedAgo", { time: formatDistanceToNow(new Date(user.date_joined)) }) : t("time.justNow", { ns: "common" })}
                        </Text>
                      </Group>
                      
                      <Group gap="xs">
                        <Icons.Shield size={16} />
                        <Text size="sm" c="dimmed">
                          {t("users:profile.status")}: <Text span fw={500} c={user.is_active ? "green" : "red"}>
                            {user.is_active ? t("users:profile.active") : t("users:profile.inactive")}
                          </Text>
                        </Text>
                      </Group>
                    </Group>
                  </Stack>
                </Group>
              </Grid.Col>
              
              <Grid.Col span={{ base: 12, md: 4 }}>
                <Group gap="sm" justify="flex-end">
                  <Button
                    variant="light"
                    leftSection={<Icons.Edit size={18} />}
                    onClick={openEdit}
                  >
                    {t("users:profile.editProfile")}
                  </Button>
                  
                  <Button
                    color="red"
                    variant="outline"
                    leftSection={<Icons.Logout size={18} />}
                    onClick={handleLogout}
                    loading={isLoggingOut}
                  >
                    {t("users:profile.logout")}
                  </Button>
                </Group>
              </Grid.Col>
            </Grid>
          </Paper>

          {/* Account Information */}
          <Paper p="lg" radius="md" withBorder>
            <Title order={4} mb="md">{t("users:profile.accountInformation")}</Title>
            <Grid>
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Stack gap="md">
                  <Group>
                    <Text fw={500} size="sm" w={120}>{t("users:profile.username")}:</Text>
                    <Text size="sm">{user.username}</Text>
                  </Group>
                  
                  <Group>
                    <Text fw={500} size="sm" w={120}>{t("users:profile.email")}:</Text>
                    <Text size="sm">{user.email}</Text>
                  </Group>
                  
                  <Group>
                    <Text fw={500} size="sm" w={120}>{t("users:profile.userRole")}:</Text>
                    <Badge variant="light" color={getRoleBadgeColor(user.role || "")}>
                      {user.role ? t(`users:role.${user.role.toLowerCase()}`) : t("users:profile.user")}
                    </Badge>
                  </Group>

                  {user.first_name && (
                    <Group>
                      <Text fw={500} size="sm" w={120}>{t("users:profile.firstName")}:</Text>
                      <Text size="sm">{user.first_name}</Text>
                    </Group>
                  )}

                  {user.last_name && (
                    <Group>
                      <Text fw={500} size="sm" w={120}>{t("users:profile.lastName")}:</Text>
                      <Text size="sm">{user.last_name}</Text>
                    </Group>
                  )}
                </Stack>
              </Grid.Col>
              
              <Grid.Col span={{ base: 12, md: 6 }}>
                <Stack gap="md">
                  <Group>
                    <Text fw={500} size="sm" w={120}>{t("users:profile.status")}:</Text>
                    <Badge variant="light" color={user.is_active ? "green" : "red"}>
                      {user.is_active ? t("users:profile.active") : t("users:profile.inactive")}
                    </Badge>
                  </Group>
                  
                  {user.is_superuser && (
                    <Group>
                      <Text fw={500} size="sm" w={120}>{t("users:profile.privileges")}:</Text>
                      <Badge variant="filled" color="red" size="sm">
                        {t("users:profile.superAdmin")}
                      </Badge>
                    </Group>
                  )}
                  
                  {user.date_joined && (
                    <Group>
                      <Text fw={500} size="sm" w={120}>{t("users:profile.joined")}:</Text>
                      <Text size="sm">
                        {new Date(user.date_joined).toLocaleDateString()}
                      </Text>
                    </Group>
                  )}
                  
                  {user.expiry_time && (
                    <Group>
                      <Text fw={500} size="sm" w={120}>{t("users:profile.expires")}:</Text>
                      <Text size="sm">
                        {new Date(user.expiry_time).toLocaleDateString()}
                      </Text>
                    </Group>
                  )}

                  <Group>
                    <Text fw={500} size="sm" w={120}>{t("users:profile.userId")}:</Text>
                    <Text size="sm" ff="monospace" c="dimmed">{user.id}</Text>
                  </Group>
                </Stack>
              </Grid.Col>
            </Grid>
          </Paper>

          {/* Quick Actions */}
          <Paper p="lg" radius="md" withBorder>
            <Title order={4} mb="md">{t("users:profile.quickActions")}</Title>
            <Group gap="md">
              <Button
                variant="light"
                leftSection={<Icons.Plus size={16} />}
                onClick={() => navigate("/tasks/create")}
              >
                {t("users:profile.createTask")}
              </Button>
              
              <Button
                variant="light"
                leftSection={<Icons.FileText size={16} />}
                onClick={() => navigate("/recipes/create")}
              >
                {t("users:profile.createRecipe")}
              </Button>
              
              <Button
                variant="light"
                leftSection={<Icons.Upload size={16} />}
                onClick={() => navigate("/models")}
              >
                {t("users:profile.uploadModel")}
              </Button>

              <Button
                variant="light"
                leftSection={<Icons.Users size={16} />}
                onClick={() => navigate("/users")}
              >
                {t("users:profile.manageUsers")}
              </Button>
            </Group>
          </Paper>
        </Stack>
      </Container>

      {/* Edit Profile Modal */}
      <ProfileEditModal
        user={user}
        opened={editOpened}
        onClose={closeEdit}
      />
    </PageLayout>
  );
}