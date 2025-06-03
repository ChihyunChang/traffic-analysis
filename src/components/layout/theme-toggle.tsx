import { ActionIcon, Tooltip, useComputedColorScheme,useMantineColorScheme } from "@mantine/core";
import { useTranslation } from "react-i18next";

import { Icons } from "../icons";

export function ThemeToggle() {
  const { t } = useTranslation(["components", "common"]);
  const { toggleColorScheme } = useMantineColorScheme();
  const colorScheme = useComputedColorScheme();

  return (
    <Tooltip
      zIndex={999999}
      label={
        colorScheme === "light"
          ? t("components:theme.switch_to_dark")
          : t("components:theme.switch_to_light")
      }
    >
      <ActionIcon
        variant="subtle"
        size="lg"
        aria-label={t("common:accessibility.toggleColorTheme")}
        onClick={toggleColorScheme}
      >
        {colorScheme === "light" ? (
          <Icons.Moon className="h-5 w-5" />
        ) : (
          <Icons.Sun className="h-5 w-5" />
        )}
      </ActionIcon>
    </Tooltip>
  );
}
