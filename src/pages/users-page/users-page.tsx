import {
  ActionIcon,
  Badge,
  Button,
  Menu,
  Stack,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";
import { PageLayout } from "@/components/page-layout/page-layout";
import { DataTable } from "@/components/ui";
import { confirmDelete } from "@/lib/confirmation";
import {
  useDeleteUser,
  useToggleUserStatus,
  useUsers,
} from "@/lib/queries/user";
import { highlightSearchTerm } from "@/lib/utils";
import type { User } from "@/lib/validator/user";

import { UserCreateDialog } from "./user-create-dialog";
import { UserEdit } from "./user-edit";

export function UsersPage() {
  const { t } = useTranslation(["users", "common"]);
  const [opened, { open, close }] = useDisclosure(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const { data, isLoading } = useUsers();
  const toggleStatusMutation = useToggleUserStatus();
  const deleteUserMutation = useDeleteUser();

  const handleEditUser = (user: User) => {
    setEditingUser(user);
  };



  const handleDeleteUser = (user: User) => {
    confirmDelete(user.username, t("users:common.user"), async () => {
      try {
        await deleteUserMutation.mutateAsync(user.id);
        notifications.show({
          color: "green",
          message: t("users:notifications.deleteSuccessMessage"),
          title: t("users:notifications.deleteSuccess"),
        });
      } catch {
        notifications.show({
          color: "red",
          message: t("users:notifications.deleteError"),
          title: t("common:error"),
        });
      }
    });
  };

  const handleToggleStatus = async (user: User) => {
    const newStatus = !(user.is_active ?? user.active ?? true);
    try {
      await toggleStatusMutation.mutateAsync({
        active: newStatus,
        id: user.id,
      });
      notifications.show({
        color: "green",
        message: newStatus
          ? t("users:notifications.userEnabled")
          : t("users:notifications.userDisabled"),
        title: t("users:notifications.statusUpdated"),
      });
    } catch {
      notifications.show({
        color: "red",
        message: t("users:notifications.statusUpdateError"),
        title: t("common:error"),
      });
    }
  };

  const columns = [
    {
      key: "username",
      label: t("users:table.username"),
      render: (user: User, globalFilter?: string) => {
        if (globalFilter) {
          return (
            <div style={{ fontSize: '14px', fontWeight: 500 }}>
              {highlightSearchTerm(user.username, globalFilter)}
            </div>
          );
        }
        return <Text fw={500} size="sm">{user.username}</Text>;
      },
    },
    {
      key: "email",
      label: t("users:table.email"),
      render: (user: User, globalFilter?: string) => {
        if (globalFilter) {
          return (
            <div style={{ color: 'var(--mantine-color-dimmed)', fontSize: '14px' }}>
              {highlightSearchTerm(user.email, globalFilter)}
            </div>
          );
        }
        return <Text size="sm" c="dimmed">{user.email}</Text>;
      },
    },
    {
      key: "role",
      label: t("users:table.role"),
      render: (user: User) => (
        <Badge variant="light" color={user.role?.toLowerCase() === "admin" ? "blue" : "gray"} size="md">
          {t(`users:role.${user.role?.toLowerCase() || 'operator'}`)}
        </Badge>
      ),
      width: 120,
    },
    {
      key: "status",
      label: t("users:table.status"),
      render: (user: User) => {
        const isActive = user.is_active ?? user.active ?? true;
        return (
          <Badge variant="light" color={isActive ? "green" : "red"} size="md">
            {isActive ? t("users:status.active") : t("users:status.disabled")}
          </Badge>
        );
      },
      width: 100,
    },
    {
      key: "date_joined",
      label: t("users:table.created"),
      render: (user: User) => {
        const date = user.date_joined || user.created_at;
        return <Text size="sm">{date ? new Date(date).toLocaleDateString() : "—"}</Text>;
      },
      width: 120,
    },
    {
      key: "last_login",
      label: t("users:table.lastLogin"),
      render: (user: User) => {
        if (!user.last_login) return <Text size="sm" c="dimmed">—</Text>;
        return <Text size="sm">{new Date(user.last_login).toLocaleDateString()}</Text>;
      },
      width: 120,
    },
  ];

  const actions = (user: User) => (
    <Menu position="bottom-end" withArrow withinPortal>
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray">
          <Icons.Dots size={16} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={<Icons.Edit size={16} />}
          onClick={() => handleEditUser(user)}
        >
          {t("common:action.edit")}
        </Menu.Item>
        <Menu.Item
          leftSection={
            (user.is_active ?? user.active ?? true) ? (
              <Icons.UserOff size={16} />
            ) : (
              <Icons.UserCheck size={16} />
            )
          }
          onClick={() => handleToggleStatus(user)}
        >
          {(user.is_active ?? user.active ?? true)
            ? t("users:action.disable")
            : t("users:action.enable")}
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item
          leftSection={<Icons.Trash size={16} />}
          color="red"
          onClick={() => handleDeleteUser(user)}
        >
          {t("common:action.delete")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );

  return (
    <>
      <PageLayout
        title={t("users:title")}
        description={t("users:description")}
        actions={
          <Button 
            leftSection={<Icons.Plus size={16} />} 
            onClick={open}
            color="blue"
          >
            {t("users:form.createUser")}
          </Button>
        }
      >
        <Stack gap="lg">
          <DataTable
            data={data?.results || []}
            columns={columns}
            loading={isLoading}
            actions={actions}
            height={700}
            emptyMessage={t("users:noUsers")}
            showPagination={true}
            pageSize={10}
            enableGlobalFilter={true}
          />
        </Stack>
      </PageLayout>

      <UserCreateDialog opened={opened} onClose={close} onSuccess={close} />

      {editingUser && (
        <UserEdit
          user={editingUser}
          opened={!!editingUser}
          onClose={() => setEditingUser(null)}
          onSuccess={() => setEditingUser(null)}
        />
      )}

    </>
  );
}