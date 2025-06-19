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

// Function to generate a consistent color based on the type string
const getVehicleColor = (type: string): string => {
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

  // Get all unique vehicle types across all results
  const allVehicleTypes = useMemo(() => {
    const types = new Set<string>();
    results.forEach(result => {
      Object.keys(result.counts).forEach(type => types.add(type));
    });
    return Array.from(types).sort();
  }, [results]);

  // Extract colors from predictions and build a comprehensive color map
  const vehicleColorMap = useMemo(() => {
    const colorMap: Record<string, string> = {};
    
    // First, collect colors from current predictions
    currentPredictions.forEach((pred) => {
      if (pred.color && !colorMap[pred.name]) {
        colorMap[pred.name] = pred.color;
      }
    });
    
    // Then, ensure all vehicle types have colors (using generated colors for any missing)
    allVehicleTypes.forEach((type) => {
      if (!colorMap[type]) {
        colorMap[type] = getVehicleColor(type);
      }
    });
    
    return colorMap;
  }, [currentPredictions, allVehicleTypes]);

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
                          {/* Route Header with overlapping badge */}
                          <div style={{ 
                            position: 'relative', 
                            marginBottom: '12px',
                            overflow: 'hidden', // Prevent content overflow
                          }}>
                            <div style={{ 
                              display: 'grid', 
                              gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                              gap: '8px',
                              alignItems: 'center',
                              paddingRight: '50px', // More space for badge
                              maxWidth: '100%',
                            }}>
                              {/* From Route */}
                              <div style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '8px',
                                minWidth: 0, // Allow shrinking
                              }}>
                                <div
                                  style={{
                                    backgroundColor: result.fromColor,
                                    height: 16,
                                    width: 3,
                                    flexShrink: 0,
                                  }}
                                />
                                <Text 
                                  size="sm" 
                                  fw={500}
                                  style={{ 
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    flex: 1,
                                  }}
                                  title={result.fromName}
                                >
                                  {result.fromName}
                                </Text>
                              </div>

                              {/* Arrow */}
                              <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
                                →
                              </Text>

                              {/* To Route */}
                              <div style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '8px',
                                minWidth: 0, // Allow shrinking
                              }}>
                                <div
                                  style={{
                                    backgroundColor: result.toColor,
                                    height: 16,
                                    width: 3,
                                    flexShrink: 0,
                                  }}
                                />
                                <Text 
                                  size="sm" 
                                  fw={500}
                                  style={{ 
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    flex: 1,
                                  }}
                                  title={result.toName}
                                >
                                  {result.toName}
                                </Text>
                              </div>
                            </div>

                            {/* Total badge overlapping with gradient fade */}
                            <div style={{
                              position: 'absolute',
                              right: 0,
                              top: 0,
                              bottom: 0,
                              display: 'flex',
                              alignItems: 'center',
                              paddingLeft: '20px',
                              background: isDark 
                                ? 'linear-gradient(to right, transparent, rgba(26, 27, 30, 0.8) 20%, rgba(26, 27, 30, 1))'
                                : 'linear-gradient(to right, transparent, rgba(250, 250, 250, 0.8) 20%, rgba(250, 250, 250, 1))',
                            }}>
                              <Badge
                                color="blue"
                                variant="filled"
                                size="sm"
                              >
                                {total}
                              </Badge>
                            </div>
                          </div>

                          {/* Vehicle Counts - Always show all categories from data */}
                          <div style={{ 
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))',
                            gap: '8px',
                          }}>
                            {allVehicleTypes.map((type) => {
                              const count = result.counts[type] || 0;

                              return (
                                <Group key={type} gap={4} align="center" wrap="nowrap">
                                  <div
                                    style={{
                                      backgroundColor: vehicleColorMap[type],
                                      borderRadius: '50%',
                                      height: 8,
                                      width: 8,
                                      flexShrink: 0,
                                    }}
                                  />
                                  <Text 
                                    size="xs" 
                                    c={count === 0 ? 'dimmed' : (isDark ? 'gray.3' : 'gray.7')}
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {type}: <span style={{ fontWeight: count === 0 ? 400 : 600 }}>{count}</span>
                                  </Text>
                                </Group>
                              );
                            })}
                          </div>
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
