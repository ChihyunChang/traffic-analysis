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
import type { BasePrediction, TrafficRegion, TrafficResult } from '@/types/detection';

interface TrafficStatisticsDisplayProps {
  results: TrafficResult[];
  regions: TrafficRegion[];
  currentPredictions: BasePrediction[];
}

// Define a color mapping for vehicle types
const vehicleTypeColors: Record<string, string> = {
  // Purple
  bicycle: '#81C784',

  // Indigo (changed from pink)
  bus: '#FFB74D',

  car: '#4ECDC4',

  // Orange
  motorcycle: '#9575CD',

  // Green
  person: '#64B5F6',
  // Teal
  truck: '#7986CB', // Light Blue
  // Add more vehicle types as needed
};

// Function to get color for a vehicle type
const getVehicleColor = (type: string): string => {
  // First check if we have a predefined color
  if (vehicleTypeColors[type.toLowerCase()]) {
    return vehicleTypeColors[type.toLowerCase()];
  }

  // Generate a consistent color based on the type string
  let hash = 0;
  for (let i = 0; i < type.length; i++) {
    hash = type.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 70%, 60%)`;
};

export const TrafficStatisticsDisplay: React.FC<TrafficStatisticsDisplayProps> = ({
  results,
  regions,
  currentPredictions = [],
}) => {
  const { t } = useTranslation('components');
  const theme = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === 'dark';

  // Get current vehicle counts from predictions
  const currentVehicleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    currentPredictions.forEach((pred) => {
      counts[pred.name] = (counts[pred.name] || 0) + 1;
    });
    return counts;
  }, [currentPredictions]);

  // Extract colors from predictions
  const vehicleColorMap = useMemo(() => {
    const colorMap: Record<string, string> = {};
    currentPredictions.forEach((pred) => {
      if (pred.color && !colorMap[pred.name]) {
        colorMap[pred.name] = pred.color;
      }
    });
    return colorMap;
  }, [currentPredictions]);

  // Debug logging - only log when data actually changes
  React.useEffect(() => {
    if (results.length > 0 || currentPredictions.length > 0) {
      console.log('TrafficStatisticsDisplay data update:', {
        currentPredictionsCount: currentPredictions.length,
        currentVehicleCounts: currentVehicleCounts,
        firstResult: results[0],
        regions: regions,
        regionsCount: regions.length,
        resultsCount: results.length,
      });
    }
  }, [results.length, regions.length, currentPredictions.length]);

  // Group results by hour (like in the HTML example)
  const hourlyStats = useMemo(() => {
    const hourMap = new Map<string, TrafficResult[]>();

    // Group all results by hour
    results.forEach((result) => {
      if (!hourMap.has(result.hour)) {
        hourMap.set(result.hour, []);
      }
      hourMap.get(result.hour)!.push(result);
    });

    // Convert to array and sort by hour (newest first)
    return Array.from(hourMap.entries())
      .map(([hour, hourResults]) => ({
        hour,
        results: hourResults.map((result) => {
          const fromRegion = regions.find((r) => r.id === result.route.from);
          const toRegion = regions.find((r) => r.id === result.route.to);

          return {
            ...result,
            fromColor: fromRegion?.color || '#888',
            fromName: fromRegion?.name || result.route.from,
            toColor: toRegion?.color || '#888',
            toName: toRegion?.name || result.route.to,
          } as TrafficResult & {
            fromName: string;
            toName: string;
            fromColor: string;
            toColor: string;
          };
        }),
      }))
      .sort((a, b) => new Date(b.hour).getTime() - new Date(a.hour).getTime());
  }, [results, regions]);

  const formatDateTimeFull = (timeString: string) => {
    // Format: "2025-02-05T20:00:00" -> "2025-02-05 08:00 PM"
    const date = new Date(timeString);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');

    // Convert to 12-hour format
    let hours = date.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Convert 0 to 12

    return `${year}-${month}-${day}, ${hours}${ampm}`;
  };

  return (
    <Paper
      withBorder
      radius="md"
      p={0}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '600px', // Match detection visualization height
        overflow: 'hidden',
      }}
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
          {t('trafficStatistics.title')}
        </Text>
        {hourlyStats.length > 0 && (
          <Badge color="blue" variant="light" size="md">
            {formatDateTimeFull(hourlyStats[0].hour)}
          </Badge>
        )}
      </Group>

      {hourlyStats.length > 0 ? (
        <ScrollArea style={{ flex: 1 }} type="auto" scrollbarSize={6} p="md">
          <Stack gap="xl">
            {hourlyStats.map(({ hour, results: hourResults }) => {
              // Get all vehicle types that appear in this hour
              const vehicleTypes = new Set<string>();
              hourResults.forEach((result) => {
                Object.keys(result.counts).forEach((type) => vehicleTypes.add(type));
              });
              const sortedTypes = Array.from(vehicleTypes).sort();

              return (
                <div key={hour}>
                  <Stack gap="sm">
                    {hourResults.map((result, idx) => {
                      const total = Object.values(result.counts).reduce((a, b) => a + b, 0);

                      return (
                        <Paper
                          key={idx}
                          p="md"
                          radius="md"
                          withBorder
                          style={{
                            backgroundColor: isDark ? theme.colors.dark[6] : '#fafafa',
                          }}
                        >
                          {/* Route Header */}
                          <Group justify="space-between" mb="sm">
                            <Group gap="md" align="center">
                              <Group gap="xs" align="center">
                                <div
                                  style={{
                                    backgroundColor: result.fromColor,
                                    height: 20,
                                    width: 3,
                                  }}
                                />
                                <Text size="sm" fw={500}>
                                  {result.fromName}
                                </Text>
                              </Group>

                              <Text size="sm" c="dimmed">
                                →
                              </Text>

                              <Group gap="xs" align="center">
                                <div
                                  style={{
                                    backgroundColor: result.toColor,
                                    height: 20,
                                    width: 3,
                                  }}
                                />
                                <Text size="sm" fw={500}>
                                  {result.toName}
                                </Text>
                              </Group>
                            </Group>

                            <div
                              style={{
                                background: 'linear-gradient(135deg, #228be6, #339af0)',
                                borderRadius: '20px',
                                color: 'white',
                                fontSize: '14px',
                                fontWeight: 600,
                                padding: '4px 12px',
                              }}
                            >
                              {total} {t('trafficStatistics.vehicles')}
                            </div>
                          </Group>

                          {/* Vehicle Counts */}
                          <Group gap="xs" wrap="wrap">
                            {sortedTypes.map((type) => {
                              const count = result.counts[type] || 0;
                              if (count === 0) return null;

                              return (
                                <Group key={type} gap={6} align="center">
                                  <div
                                    style={{
                                      backgroundColor:
                                        vehicleColorMap[type] || getVehicleColor(type),
                                      borderRadius: '50%',
                                      height: 8,
                                      width: 8,
                                    }}
                                  />
                                  <Text size="sm" c={isDark ? 'gray.3' : 'gray.7'}>
                                    {type}: <span style={{ fontWeight: 600 }}>{count}</span>
                                  </Text>
                                </Group>
                              );
                            })}
                          </Group>
                        </Paper>
                      );
                    })}
                  </Stack>
                </div>
              );
            })}
          </Stack>
        </ScrollArea>
      ) : (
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
              <Icons.Car size={40} color={isDark ? theme.colors.dark[3] : '#adb5bd'} />
            </div>
            <Stack align="center" gap="xs">
              <Text size="md" fw={500} c={isDark ? 'gray.5' : 'gray.7'}>
                {t('trafficStatistics.noDataAvailable')}
              </Text>
              <Text size="sm" c={isDark ? 'dimmed' : 'gray.6'}>
                {t('trafficStatistics.statisticsWillAppear')}
              </Text>
            </Stack>
          </Stack>
        </Center>
      )}
    </Paper>
  );
};
