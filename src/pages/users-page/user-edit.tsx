import { Modal } from "@mantine/core";
import { useTranslation } from "react-i18next";

import { useUpdateUser } from "@/lib/queries/user";
import type { User, UserGroups } from "@/lib/validator/user";
import { handleError } from '@/lib/errors/error-handler';

import { UserForm } from "./user-form";

interface UserEditProps {
  user: User;
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function UserEdit({ user, opened, onClose, onSuccess }: UserEditProps) {
  const { t } = useTranslation(["users"]);
  const updateMutation = useUpdateUser();

  const handleSubmit = async (values: { groups: UserGroups }) => {
    try {
      // Only send changed fields
      const updates: Partial<{ groups: UserGroups }> = {};
      const userGroups = user.groups || (user.role ? [user.role as 'admin' | 'operator'] : []);
      if (JSON.stringify(values.groups) !== JSON.stringify(userGroups)) {
        updates.groups = values.groups;
      }
      
      await updateMutation.mutateAsync({ 
        data: updates, 
        id: user.id 
      });
      onSuccess?.();
      onClose();
    } catch (error) {
      handleError(error, {
        action: 'update',
        resource: 'user',
      }, {
        t,
        showNotification: true,
      });
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("users:form.editUser")}
      size="md"
      centered
      withinPortal
    >
      <UserForm
        initialValues={{
          email: user.email,
          groups: user.groups,
          username: user.username,
        }}
        onSubmit={handleSubmit}
        submitLabel={t("common:action.save")}
        isLoading={updateMutation.isPending}
        isEdit
      />
    </Modal>
  );
}