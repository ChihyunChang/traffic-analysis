import { ActionIcon, Group, Menu, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '../icons';

export default function LanguageMenu() {
  const { i18n, t } = useTranslation(['common']);
  const [currentLang, setCurrentLang] = useState(i18n.language);

  useEffect(() => {
    setCurrentLang(i18n.language);
  }, [i18n.language]);

  const languages = [
    {
      code: 'zh-TW',
      flag: '🇹🇼',
      label: '繁體中文',
    },
    {
      code: 'en',
      flag: '🇺🇸',
      label: 'English',
    },
  ];

  return (
    <Menu position="bottom-end">
      <Menu.Target>
        <ActionIcon variant="subtle" size="lg" aria-label={t("common:accessibility.changeLanguage")} style={{ paddingLeft: 8, paddingRight: 8, width: 'auto' }}>
          <Group gap={6}>
            <Icons.Language className="h-5 w-5" />
            <Text size="sm" className="hidden md:block">{t("common:layout.language")}</Text>
          </Group>
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("common:layout.language")}</Menu.Label>
        {languages.map((lang) => (
          <Menu.Item
            key={lang.code}
            onClick={() => {
              i18n.changeLanguage(lang.code);
            }}
            fw={currentLang === lang.code ? 'bold' : 'normal'}
            leftSection={<Text size="lg">{lang.flag}</Text>}
          >
            {lang.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}