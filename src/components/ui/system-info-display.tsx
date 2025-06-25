import { ActionIcon, Box, Group, Paper, Popover, Progress, Stack, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { useSystemInfo } from '@/lib/queries/core';
import type { GPUInfo } from '@/lib/validator/core';

const SystemInfoDisplay: React.FC = () => {
  const { t } = useTranslation('common');
  const [opened, { toggle, close }] = useDisclosure(false);
  const { data: systemInfo, isLoading } = useSystemInfo();

  // Return early if no system info is available
  if (!systemInfo) {
    return null;
  }

  if (isLoading) {
    return (
      <ActionIcon variant="subtle" size="sm" color="gray" loading>
        <Icons.Cpu size={16} />
      </ActionIcon>
    );
  }

  // Helper functions to calculate percentages
  const getCpuUsagePercent = () =>
    Math.round(systemInfo.cpu.used) === 0 && systemInfo.cpu.used > 0
      ? 1
      : Math.round(systemInfo.cpu.used);
  const getMemoryUsagePercent = () =>
    Math.round((systemInfo.memory.used / systemInfo.memory.total) * 100);
  const getGpuUsagePercent = (gpu: GPUInfo) => Math.round((gpu.used / gpu.total) * 100);

  const formatUsage = (usage: number) => `${usage}%`;
  const formatMemory = (mb: number) => {
    if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
    return `${mb.toFixed(0)} MB`;
  };

  const getUsageColor = (usage: number) => {
    if (usage >= 90) return 'red';
    if (usage >= 70) return 'yellow';
    return 'green';
  };

  const SystemInfoContent = () => (
    <Stack gap="md" style={{ minWidth: 250 }}>
      {/* CPU Section */}
      <Box>
        <Group justify="space-between" mb="xs">
          <Text size="sm" fw={600}>
            {t('systemInfo.cpu')}:
          </Text>
          <Text size="sm" c="dimmed">
            {t('systemInfo.usage')}: {formatUsage(getCpuUsagePercent())}
          </Text>
        </Group>
        <Progress
          value={getCpuUsagePercent()}
          color={getUsageColor(getCpuUsagePercent())}
          size="sm"
          mb="xs"
        />
        <Text size="xs" c="dimmed">
          {t('systemInfo.limit')}: {systemInfo.cpu.total_cores} cores (
          {systemInfo.cpu.physical_cores} physical)
        </Text>
      </Box>

      {/* Memory Section */}
      <Box>
        <Group justify="space-between" mb="xs">
          <Text size="sm" fw={600}>
            {t('systemInfo.memory')}:
          </Text>
          <Text size="sm" c="dimmed">
            {t('systemInfo.usage')}: {formatUsage(getMemoryUsagePercent())}
          </Text>
        </Group>
        <Progress
          value={getMemoryUsagePercent()}
          color={getUsageColor(getMemoryUsagePercent())}
          size="sm"
          mb="xs"
        />
        <Text size="xs" c="dimmed">
          {formatMemory(systemInfo.memory.used)} / {formatMemory(systemInfo.memory.total)}
        </Text>
      </Box>

      {/* GPU Section - Handle multiple GPUs */}
      {systemInfo.gpu.map((gpu, index) => (
        <Box key={gpu.id || index}>
          <Group justify="space-between" mb="xs">
            <Text size="sm" fw={600}>
              {t('systemInfo.gpu')} {systemInfo.gpu.length > 1 ? gpu.id : ''}:
            </Text>
            <Text size="sm" c="dimmed">
              {t('systemInfo.usage')}: {formatUsage(getGpuUsagePercent(gpu))}
            </Text>
          </Group>
          <Text size="xs" c="dimmed" mb="xs">
            {gpu.name}
          </Text>
          <Progress
            value={getGpuUsagePercent(gpu)}
            color={getUsageColor(getGpuUsagePercent(gpu))}
            size="sm"
            mb="xs"
          />
          <Group justify="space-between">
            <Text size="xs" c="dimmed">
              {formatMemory(gpu.used)} / {formatMemory(gpu.total)}
            </Text>
          </Group>
        </Box>
      ))}
    </Stack>
  );

  // Create a compact display showing all three metrics
  const CompactDisplay = () => (
    <Group gap="xs" style={{ fontSize: '11px' }}>
      <Group gap={4}>
        <Text size="xs" c={getUsageColor(getCpuUsagePercent())} fw={700}>
          CPU
        </Text>
        <Text size="xs" fw={700} c="dimmed">
          {formatUsage(getCpuUsagePercent())}
        </Text>
      </Group>
      <Group gap={4}>
        <Text size="xs" c={getUsageColor(getCpuUsagePercent())} fw={700}>
          Memory
        </Text>
        <Text size="xs" fw={700} c="dimmed">
          {formatUsage(getMemoryUsagePercent())}
        </Text>
      </Group>
      <Group gap={4}>
        <Text size="xs" c={getUsageColor(getCpuUsagePercent())} fw={700}>
          GPU
        </Text>
        <Text size="xs" fw={700} c="dimmed">
          {formatUsage(getGpuUsagePercent(systemInfo.gpu[0]))}
        </Text>
      </Group>
    </Group>
  );

  return (
    <Popover
      width={280}
      position="bottom-end"
      withArrow
      shadow="md"
      opened={opened}
      onClose={close}
    >
      <Popover.Target>
        <Paper
          withBorder
          p="xs"
          style={{
            borderColor: `var(--mantine-color-${getUsageColor(getCpuUsagePercent())}-6)`,
            cursor: 'pointer',
          }}
          onClick={toggle}
          bg="transparent"
        >
          <CompactDisplay />
        </Paper>
      </Popover.Target>
      <Popover.Dropdown>
        <SystemInfoContent />
      </Popover.Dropdown>
    </Popover>
  );
};

export default SystemInfoDisplay;
