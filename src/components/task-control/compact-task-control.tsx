import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Collapse,
  Divider,
  Grid,
  Group,
  Paper,
  Progress,
  RingProgress,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  Title,
  useMantineTheme,
} from "@mantine/core";
import { useState } from "react";

import { Icons } from "@/components/icons";
import { formatDistanceToNow, getTaskTypeColor } from "@/lib/utils";
import type { Task } from "@/types/task";

interface CompactTaskControlProps {
  task: Task;
  onStart: () => Promise<void>;
  onRestart: () => Promise<void>;
  isStarting?: boolean;
  isRestarting?: boolean;
}

export function CompactTaskControl({
  task,
  onStart,
  onRestart,
  isStarting = false,
  isRestarting = false,
}: CompactTaskControlProps) {
  const theme = useMantineTheme();
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<string | null>("metrics");

  const getStatusColor = () => {
    switch (task.status) {
      case "running": return "blue";
      case "completed": return "green";
      case "failed": return "red";
      case "stopped": return "yellow";
      default: return "gray";
    }
  };



  return (
    <Card p="lg" radius="md" withBorder>
      {/* Compact Header */}
      <Group justify="space-between" mb="md">
        <Group>
          <Title order={3}>{task.name}</Title>
          <Badge
            size="lg"
            color={getStatusColor()}
            variant="light"
            leftSection={
              task.status === "running" ? (
                <Box
                  style={{
                    animation: "pulse 2s infinite",
                    backgroundColor: theme.colors.green[6],
                    borderRadius: "50%",
                    height: 8,
                    width: 8,
                  }}
                />
              ) : null
            }
          >
            {task.status.toUpperCase()}
          </Badge>
        </Group>
        
        <Group gap="xs">
          {task.status === "pending" && (
            <Button
              color="green"
              leftSection={<Icons.PlayerPlay size={16} />}
              onClick={onStart}
              loading={isStarting}
              size="sm"
            >
              Start
            </Button>
          )}
          
          
          {(task.status === "completed" || task.status === "failed" || task.status === "stopped") && (
            <Button
              color="blue"
              leftSection={<Icons.Refresh size={16} />}
              onClick={onRestart}
              loading={isRestarting}
              size="sm"
            >
              Restart
            </Button>
          )}
          
          <ActionIcon
            variant="subtle"
            onClick={() => setDetailsExpanded(!detailsExpanded)}
          >
            {detailsExpanded ? <Icons.ChevronUp size={16} /> : <Icons.ChevronDown size={16} />}
          </ActionIcon>
        </Group>
      </Group>

      {/* Compact Info Row */}
      <Grid gutter="md" mb="md">
        <Grid.Col span={3}>
          <Paper p="sm" radius="md" withBorder>
            <Text size="xs" c="dimmed" mb={4}>Task Type</Text>
            <Badge
              color={getTaskTypeColor(task.resultType || "trafficStatistics")}
              variant="light"
              size="sm"
              fullWidth
            >
              {task.resultType || "Traffic"}
            </Badge>
          </Paper>
        </Grid.Col>
        
        <Grid.Col span={3}>
          <Paper p="sm" radius="md" withBorder>
            <Text size="xs" c="dimmed" mb={4}>Duration</Text>
            <Text size="sm" fw={500}>
              {formatDistanceToNow(new Date(task.startedAt || task.createdAt || new Date()))}
            </Text>
          </Paper>
        </Grid.Col>
        
        <Grid.Col span={3}>
          <Paper p="sm" radius="md" withBorder>
            <Text size="xs" c="dimmed" mb={4}>Progress</Text>
            <Group gap={4}>
              <Progress
                value={task.progress || 0}
                size="sm"
                radius="xl"
                color="blue"
                style={{ flex: 1 }}
              />
              <Text size="xs" fw={500}>
                {Math.round(task.progress || 0)}%
              </Text>
            </Group>
          </Paper>
        </Grid.Col>
        
        <Grid.Col span={3}>
          <Paper p="sm" radius="md" withBorder>
            <Text size="xs" c="dimmed" mb={4}>Recipe</Text>
            <Text size="sm" fw={500}>
              {task.recipeId}
            </Text>
          </Paper>
        </Grid.Col>
      </Grid>

      {/* Real-time Progress Bar (only when running) */}
      {task.status === "running" && (
        <Box mb="md">
          <Group justify="space-between" mb="xs">
            <Text size="sm" fw={500}>Processing</Text>
          </Group>
          <Progress
            value={task.progress || 0}
            size="md"
            radius="xl"
            color="blue"
            animated
          />
        </Box>
      )}

      {/* Expandable Details */}
      <Collapse in={detailsExpanded}>
        <Divider mb="md" />
        
        {task.status === "running" ? (
          <Tabs value={activeTab} onChange={setActiveTab}>
            <Tabs.List>
              <Tabs.Tab value="metrics" leftSection={<Icons.ChartBar size={14} />}>
                Metrics
              </Tabs.Tab>
              <Tabs.Tab value="detections" leftSection={<Icons.Target size={14} />}>
                Detections
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="metrics" pt="md">
              <SimpleGrid cols={3}>
                <Paper p="sm" radius="md" withBorder>
                  <Text size="xs" c="dimmed" mb={4}>CPU Usage</Text>
                  <Group>
                    <RingProgress
                      size={50}
                      thickness={6}
                      sections={[{ color: "blue", value: 0 }]}
                      label={
                        <Text size="xs" fw={700} ta="center">
                          0%
                        </Text>
                      }
                    />
                  </Group>
                </Paper>
                
                <Paper p="sm" radius="md" withBorder>
                  <Text size="xs" c="dimmed" mb={4}>Memory</Text>
                  <Group>
                    <RingProgress
                      size={50}
                      thickness={6}
                      sections={[{ color: "green", value: 0 }]}
                      label={
                        <Text size="xs" fw={700} ta="center">
                          0%
                        </Text>
                      }
                    />
                  </Group>
                </Paper>
                
                <Paper p="sm" radius="md" withBorder>
                  <Text size="xs" c="dimmed" mb={4}>GPU Usage</Text>
                  <Group>
                    <RingProgress
                      size={50}
                      thickness={6}
                      sections={[{ color: "orange", value: 0 }]}
                      label={
                        <Text size="xs" fw={700} ta="center">
                          0%
                        </Text>
                      }
                    />
                  </Group>
                </Paper>
              </SimpleGrid>
            </Tabs.Panel>

            <Tabs.Panel value="detections" pt="md">
              <SimpleGrid cols={2}>
                <Paper p="sm" radius="md" withBorder>
                  <Group justify="space-between">
                    <Text size="sm">No detection data</Text>
                  </Group>
                </Paper>
              </SimpleGrid>
            </Tabs.Panel>

          </Tabs>
        ) : (
          // Static information for non-running tasks
          <Stack gap="sm">
            <Group>
              <Text size="sm" fw={500}>Description:</Text>
              <Text size="sm" c="dimmed">
                {task.description || "No description provided"}
              </Text>
            </Group>
            
            {task.error && (
              <Group>
                <Text size="sm" fw={500} c="red">Error:</Text>
                <Text size="sm" c="red">{task.error}</Text>
              </Group>
            )}
            
            <Group>
              <Text size="sm" fw={500}>Created:</Text>
              <Text size="sm" c="dimmed">
                {new Date(task.createdAt || new Date()).toLocaleString()}
              </Text>
            </Group>
            
            {task.startedAt && (
              <Group>
                <Text size="sm" fw={500}>Started:</Text>
                <Text size="sm" c="dimmed">
                  {new Date(task.startedAt || new Date()).toLocaleString()}
                </Text>
              </Group>
            )}
            
            {task.completedAt && (
              <Group>
                <Text size="sm" fw={500}>Completed:</Text>
                <Text size="sm" c="dimmed">
                  {new Date(task.completedAt).toLocaleString()}
                </Text>
              </Group>
            )}
          </Stack>
        )}
      </Collapse>

      {/* CSS for pulse animation */}
      <style>{`
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
      `}</style>
    </Card>
  );
}