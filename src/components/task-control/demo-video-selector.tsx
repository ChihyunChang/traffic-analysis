import { Button, FileButton, Group, Text } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Icons } from "@/components/icons";

interface DemoVideoSelectorProps {
  onVideoSelect: (file: File) => void;
}

export function DemoVideoSelector({ onVideoSelect }: DemoVideoSelectorProps) {
  const { t } = useTranslation('common');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (file: File | null) => {
    if (file) {
      setSelectedFile(file);
      onVideoSelect(file);
    }
  };

  return (
    <Group gap="sm" align="center">
      <FileButton
        accept="video/*"
        onChange={handleFileSelect}
      >
        {(props) => (
          <Button
            {...props}
            variant="light"
            leftSection={<Icons.Upload size={16} />}
            size="xs"
          >
            {selectedFile ? t('taskControl.changeVideo') : t('taskControl.selectVideo')}
          </Button>
        )}
      </FileButton>
      {selectedFile && (
        <Text size="xs" c="dimmed">
          {selectedFile.name}
        </Text>
      )}
    </Group>
  );
}