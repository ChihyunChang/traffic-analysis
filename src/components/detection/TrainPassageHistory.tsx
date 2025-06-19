import {
  Badge,
  Center,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  useComputedColorScheme,
  useMantineTheme,
} from '@mantine/core';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import type { TrainPassageResult } from '@/types/detection';

interface TrainPassageHistoryProps {
  results: TrainPassageResult[];
}

export const TrainPassageHistory: React.FC<TrainPassageHistoryProps> = ({ results }) => {
  const { t } = useTranslation('components');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Sort results by most recent first
  const sortedResults = useMemo(() => {
    return [...results].sort(
      (a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime()
    );
  }, [results]);

  // Format date and time display
  const formatDateTime = (timeString: string) => {
    const date = new Date(timeString);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return {
      date: `${year}-${month}-${day}`,
      time: `${hours}:${minutes}:${seconds}`,
    };
  };

  // Get direction info
  const getDirectionInfo = (direction: string) => {
    const dirLower = direction.toLowerCase();

    if (dirLower.includes('up') || dirLower === 'up') {
      return {
        color: 'green',
        icon: Icons.ArrowUp,
        label: t('trainPassageHistory.upward'),
      };
    } else {
      return {
        color: 'blue',
        icon: Icons.ArrowDown,
        label: t('trainPassageHistory.downward'),
      };
    }
  };

  return (
    <Paper
      radius="md"
      p={0}
      withBorder
      style={{ display: 'flex', flexDirection: 'column', height: '600px', overflow: 'hidden' }}
    >
      <Group
        justify="space-between"
        p="md"
        style={{
          borderBottom: `1px solid ${isDark ? theme.colors.dark[4] : theme.colors.gray[3]}`,
          minHeight: '70px', // Match video stream header height
        }}
      >
        <Text size="lg" fw={600}>
          {t('trainPassageHistory.title')}
        </Text>
      </Group>

      {sortedResults.length === 0 ? (
        <Center style={{ flex: 1 }}>
          <Stack align="center" gap="sm">
            <div
              style={{
                alignItems: 'center',
                background: isDark
                  ? `linear-gradient(135deg, ${theme.colors.dark[6]}, ${theme.colors.dark[5]})`
                  : 'linear-gradient(135deg, #e9ecef, #f8f9fa)',
                borderRadius: '50%',
                display: 'flex',
                height: 80,
                justifyContent: 'center',
                width: 80,
              }}
            >
              <Icons.Train size={40} color={isDark ? theme.colors.dark[3] : '#adb5bd'} />
            </div>

            <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'}>
              {t('trainPassageHistory.noDetected')}
            </Text>
          </Stack>
        </Center>
      ) : (
        <ScrollArea style={{ flex: 1 }} type="auto" scrollbarSize={6} p="md">
          <Stack gap="sm">
            {sortedResults.map((result, index) => {
              const directionInfo = getDirectionInfo(result.direction);
              const DirectionIcon = directionInfo.icon;

              return (
                <Paper
                  key={`${result.start_time}-${index}`}
                  p="md"
                  radius="md"
                  withBorder
                  style={{
                    background: isDark
                      ? `linear-gradient(135deg, ${theme.colors.dark[6]} 0%, ${theme.colors.dark[7]} 100%)`
                      : 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)',
                    borderLeft: `4px solid var(--mantine-color-${directionInfo.color}-6)`,
                  }}
                >
                  {/* Header with direction badge */}
                  <Group justify="space-between" align="center" mb="md">
                    <Badge
                      leftSection={<DirectionIcon size={16} />}
                      color={directionInfo.color}
                      variant="filled"
                      size="lg"
                      style={{ fontWeight: 600 }}
                    >
                      {directionInfo.label}
                    </Badge>
                    <Text size="xs" c="dimmed">
                      {t('trainPassageHistory.mostRecentPassage', { number: index + 1 })}
                    </Text>
                  </Group>

                  {/* Time information in a grid layout */}
                  <div
                    style={{
                      background: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(248, 249, 250, 0.5)',
                      border: `1px solid ${isDark ? theme.colors.dark[5] : '#e9ecef'}`,
                      borderRadius: '8px',
                      display: 'grid',
                      gap: '16px',
                      gridTemplateColumns: '1fr 1fr',
                      padding: '12px',
                    }}
                  >
                    {/* Start Time */}
                    <div>
                      <Group gap="xs" mb={4}>
                        <div
                          style={{
                            backgroundColor: '#28a745',
                            height: 3,
                            width: 16,
                          }}
                        />
                        <Text size="xs" fw={600} c="green.7" tt="uppercase">
                          {t('trainPassageHistory.start')}
                        </Text>
                      </Group>
                      <Text size="sm" fw={600} c={isDark ? 'gray.4' : 'dark.7'}>
                        {formatDateTime(result.start_time).date}
                      </Text>
                      <Text size="lg" fw={700} c={isDark ? 'gray.1' : 'dark.8'}>
                        {formatDateTime(result.start_time).time}
                      </Text>
                    </div>

                    {/* End Time */}
                    <div>
                      <Group gap="xs" mb={4}>
                        <div
                          style={{
                            backgroundColor: '#dc3545',
                            height: 3,
                            width: 16,
                          }}
                        />
                        <Text size="xs" fw={600} c="red.7" tt="uppercase">
                          {t('trainPassageHistory.end')}
                        </Text>
                      </Group>
                      <Text size="sm" fw={600} c={isDark ? 'gray.4' : 'dark.7'}>
                        {formatDateTime(result.end_time).date}
                      </Text>
                      <Text size="lg" fw={700} c={isDark ? 'gray.1' : 'dark.8'}>
                        {formatDateTime(result.end_time).time}
                      </Text>
                    </div>
                  </div>
                </Paper>
              );
            })}
          </Stack>
        </ScrollArea>
      )}
    </Paper>
  );
};
