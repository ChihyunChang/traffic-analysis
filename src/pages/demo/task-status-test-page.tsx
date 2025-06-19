import {
  ActionIcon,
  Badge,
  Box,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  Progress,
  ScrollArea,
  Select,
  Stack,
  Switch,
  Table,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { TaskProgressDisplay } from '@/components/task-dashboard/task-progress-display';
import type { Task, TaskStatus } from '@/types/task';

// Mock tasks with different statuses
const createMockTask = (status: TaskStatus, progress?: number): Task => ({
  id: Math.random().toString(36).substr(2, 9),
  name: `Task ${status}`,
  status,
  progress: progress || (status === 'running' ? 65 : status === 'pending' ? 0 : status === 'completed' ? 100 : 0),
  createdAt: new Date().toISOString(),
});

// All possible statuses
const allStatuses: TaskStatus[] = [
  'not_started',
  'pending',
  'running',
  'completed',
  'failed',
  'stopped',
];

// Extended statuses from common.json
const extendedStatuses = [
  'not_started',
  'pending',
  'running',
  'completed',
  'failed',
  'stopped',
  'stopping',
  'paused',
  'cancelled',
  'error',
  'success',
  'warning',
  'info',
  'active',
  'inactive',
];

export function TaskStatusTestPage() {
  const { t, i18n } = useTranslation(['tasks', 'common']);
  const [useProgressDisplay, setUseProgressDisplay] = useState(true);
  const [badgeSize, setBadgeSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [containerWidth, setContainerWidth] = useState<string>('100%');
  const [showTooltips, setShowTooltips] = useState(true);

  // Mock tasks
  const mockTasks = allStatuses.map(status => createMockTask(status));

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'success':
        return 'green';
      case 'running':
      case 'active':
        return 'blue';
      case 'pending':
      case 'warning':
        return 'yellow';
      case 'not_started':
      case 'inactive':
        return 'gray';
      case 'failed':
      case 'error':
        return 'red';
      case 'stopped':
      case 'stopping':
        return 'orange';
      case 'paused':
        return 'violet';
      case 'cancelled':
        return 'pink';
      case 'info':
        return 'cyan';
      default:
        return 'gray';
    }
  };

  // Render status badge
  const renderStatusBadge = (status: string, size: 'sm' | 'md' | 'lg' = 'md') => {
    const statusText = t(`tasks:status.${status}`, { defaultValue: t(`common:status.${status}`, { defaultValue: status }) });
    const badge = (
      <Badge
        color={getStatusColor(status)}
        variant="light"
        size={size}
        style={{
          maxWidth: '150px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {statusText}
      </Badge>
    );

    if (showTooltips && statusText.length > 10) {
      return (
        <Tooltip label={statusText} withArrow>
          {badge}
        </Tooltip>
      );
    }

    return badge;
  };

  return (
    <Container size="xl" py="xl">
      <Stack gap="xl">
        {/* Header */}
        <div>
          <Title order={2} mb="xs">
            Task Status Display Test
          </Title>
          <Text c="dimmed">
            Testing status display with overflow handling for task list
          </Text>
        </div>

        {/* Controls */}
        <Paper p="md" withBorder>
          <Text fw={600} mb="md">Test Controls</Text>
          <Group>
            <Switch
              label="Use TaskProgressDisplay"
              checked={useProgressDisplay}
              onChange={(e) => setUseProgressDisplay(e.currentTarget.checked)}
            />
            <Switch
              label="Show Tooltips"
              checked={showTooltips}
              onChange={(e) => setShowTooltips(e.currentTarget.checked)}
            />
            <Select
              label="Badge Size"
              data={['sm', 'md', 'lg']}
              value={badgeSize}
              onChange={(value) => setBadgeSize(value as 'sm' | 'md' | 'lg')}
              w={120}
            />
            <Select
              label="Container Width"
              data={[
                { value: '100%', label: 'Full Width' },
                { value: '600px', label: '600px' },
                { value: '400px', label: '400px' },
                { value: '300px', label: '300px' },
              ]}
              value={containerWidth}
              onChange={(value) => setContainerWidth(value || '100%')}
              w={150}
            />
            <Select
              label="Language"
              data={[
                { value: 'en', label: 'English' },
                { value: 'zh-TW', label: '繁體中文' },
              ]}
              value={i18n.language}
              onChange={(value) => value && i18n.changeLanguage(value)}
              w={150}
            />
          </Group>
        </Paper>

        {/* Test 1: All statuses in a row */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 1: All Statuses in a Row</Text>
          <ScrollArea type="auto">
            <Group gap="xs">
              {allStatuses.map(status => (
                <div key={status}>
                  {renderStatusBadge(status, badgeSize)}
                </div>
              ))}
            </Group>
          </ScrollArea>
        </Card>

        {/* Test 2: Extended statuses with overflow */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 2: Extended Statuses (with potential overflow)</Text>
          <ScrollArea type="auto">
            <Group gap="xs">
              {extendedStatuses.map(status => (
                <div key={status}>
                  {renderStatusBadge(status, badgeSize)}
                </div>
              ))}
            </Group>
          </ScrollArea>
        </Card>

        {/* Test 3: Table view with multiple design options */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 3: Table View - Multiple Design Options</Text>
          <Stack gap="lg">
            {/* Option 1: Standard (Current Implementation) */}
            <div>
              <Text size="sm" fw={500} mb="xs">Option 1: Standard Layout</Text>
              <Box style={{ width: containerWidth, overflow: 'auto' }}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Task Name</Table.Th>
                      <Table.Th style={{ width: '160px' }}>Status</Table.Th>
                      <Table.Th>Progress</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {mockTasks.map(task => (
                      <Table.Tr key={task.id}>
                        <Table.Td>{task.name}</Table.Td>
                        <Table.Td>
                          {useProgressDisplay ? (
                            <TaskProgressDisplay task={task} showBadge={true} />
                          ) : (
                            renderStatusBadge(task.status, badgeSize)
                          )}
                        </Table.Td>
                        <Table.Td>{task.progress}%</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Box>
            </div>

            <Divider />

            {/* Option 2: Combined Status Column */}
            <div>
              <Text size="sm" fw={500} mb="xs">Option 2: Combined Status Column (Badge + Progress)</Text>
              <Box style={{ width: containerWidth, overflow: 'auto' }}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Task Name</Table.Th>
                      <Table.Th style={{ width: '240px' }}>Status</Table.Th>
                      <Table.Th>Actions</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {mockTasks.map(task => (
                      <Table.Tr key={task.id}>
                        <Table.Td>{task.name}</Table.Td>
                        <Table.Td>
                          <Group gap="sm" wrap="nowrap">
                            {renderStatusBadge(task.status, 'sm')}
                            {(task.status === 'running' || task.status === 'pending') && (
                              <Box style={{ flex: 1, minWidth: '80px' }}>
                                <Progress
                                  value={task.progress || 0}
                                  color={getStatusColor(task.status)}
                                  size="xs"
                                  radius="xl"
                                  animated={task.status === 'running'}
                                />
                              </Box>
                            )}
                            <Text size="xs" c="dimmed" style={{ minWidth: '35px', textAlign: 'right' }}>
                              {task.progress}%
                            </Text>
                          </Group>
                        </Table.Td>
                        <Table.Td>
                          <ActionIcon variant="subtle" size="sm">
                            <Icons.Dots size={16} />
                          </ActionIcon>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Box>
            </div>

            <Divider />

            {/* Option 3: Inline Progress with Badge Overlay */}
            <div>
              <Text size="sm" fw={500} mb="xs">Option 3: Inline Progress with Badge Overlay</Text>
              <Box style={{ width: containerWidth, overflow: 'auto' }}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Task Name</Table.Th>
                      <Table.Th style={{ width: '200px' }}>Status</Table.Th>
                      <Table.Th>Details</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {mockTasks.map(task => (
                      <Table.Tr key={task.id}>
                        <Table.Td>{task.name}</Table.Td>
                        <Table.Td>
                          <Box style={{ position: 'relative' }}>
                            <Progress
                              value={task.progress || 0}
                              color={getStatusColor(task.status)}
                              size="lg"
                              radius="md"
                              style={{ backgroundColor: 'var(--mantine-color-gray-1)' }}
                            />
                            <div style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              pointerEvents: 'none',
                            }}>
                              <Badge
                                color={getStatusColor(task.status)}
                                variant={task.progress > 50 ? 'white' : 'light'}
                                size="sm"
                                style={{ textTransform: 'uppercase' }}
                              >
                                {t(`tasks:status.${task.status}`)}
                              </Badge>
                            </div>
                          </Box>
                        </Table.Td>
                        <Table.Td>
                          <Text size="xs" c="dimmed">{task.progress}% complete</Text>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Box>
            </div>

            <Divider />

            {/* Option 4: Vertical Stack Layout */}
            <div>
              <Text size="sm" fw={500} mb="xs">Option 4: Vertical Stack Layout</Text>
              <Box style={{ width: containerWidth, overflow: 'auto' }}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Task Name</Table.Th>
                      <Table.Th style={{ width: '180px' }}>Status</Table.Th>
                      <Table.Th>Created</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {mockTasks.map(task => (
                      <Table.Tr key={task.id}>
                        <Table.Td>{task.name}</Table.Td>
                        <Table.Td>
                          <Stack gap={4}>
                            <Group justify="space-between" wrap="nowrap">
                              {renderStatusBadge(task.status, 'sm')}
                              <Text size="xs" fw={500} c={getStatusColor(task.status)}>
                                {task.progress}%
                              </Text>
                            </Group>
                            <Progress
                              value={task.progress || 0}
                              color={getStatusColor(task.status)}
                              size="xs"
                              radius="xl"
                              animated={task.status === 'running'}
                            />
                          </Stack>
                        </Table.Td>
                        <Table.Td>
                          <Text size="xs" c="dimmed">2 hours ago</Text>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Box>
            </div>

            <Divider />

            {/* Option 5: Minimal with Icon */}
            <div>
              <Text size="sm" fw={500} mb="xs">Option 5: Minimal with Status Icon</Text>
              <Box style={{ width: containerWidth, overflow: 'auto' }}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Task Name</Table.Th>
                      <Table.Th style={{ width: '120px' }}>Status</Table.Th>
                      <Table.Th style={{ width: '100px' }}>Progress</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {mockTasks.map(task => {
                      const Icon = task.status === 'completed' ? Icons.CircleCheck :
                                  task.status === 'failed' ? Icons.CircleX :
                                  task.status === 'running' ? Icons.Clock :
                                  task.status === 'stopped' ? Icons.PlayerStop :
                                  task.status === 'pending' ? Icons.Clock :
                                  Icons.Circle;
                      
                      return (
                        <Table.Tr key={task.id}>
                          <Table.Td>{task.name}</Table.Td>
                          <Table.Td>
                            <Group gap="xs" wrap="nowrap">
                              <Icon
                                size={16}
                                style={{ color: `var(--mantine-color-${getStatusColor(task.status)}-6)` }}
                              />
                              <Text size="sm" fw={500} c={getStatusColor(task.status)}>
                                {t(`tasks:status.${task.status}`)}
                              </Text>
                            </Group>
                          </Table.Td>
                          <Table.Td>
                            <Group gap="xs" wrap="nowrap">
                              <Progress
                                value={task.progress || 0}
                                color={getStatusColor(task.status)}
                                size="xs"
                                radius="xl"
                                style={{ flex: 1, minWidth: '40px' }}
                              />
                              <Text size="xs" c="dimmed" style={{ minWidth: '30px' }}>
                                {task.progress}%
                              </Text>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              </Box>
            </div>

            <Divider />

            {/* Option 6: Compact Single Column */}
            <div>
              <Text size="sm" fw={500} mb="xs">Option 6: Compact Single Column</Text>
              <Box style={{ width: containerWidth, overflow: 'auto' }}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Task</Table.Th>
                      <Table.Th style={{ width: '40px' }}>Actions</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {mockTasks.map(task => (
                      <Table.Tr key={task.id}>
                        <Table.Td>
                          <Stack gap={6}>
                            <Group justify="space-between" wrap="nowrap">
                              <Text size="sm" fw={500}>{task.name}</Text>
                              {renderStatusBadge(task.status, 'xs' as any)}
                            </Group>
                            <Group gap="xs" wrap="nowrap">
                              <Progress
                                value={task.progress || 0}
                                color={getStatusColor(task.status)}
                                size="xs"
                                radius="xl"
                                style={{ flex: 1 }}
                                animated={task.status === 'running'}
                              />
                              <Text size="xs" c="dimmed" style={{ minWidth: '35px', textAlign: 'right' }}>
                                {task.progress}%
                              </Text>
                            </Group>
                          </Stack>
                        </Table.Td>
                        <Table.Td>
                          <ActionIcon variant="subtle" size="sm">
                            <Icons.Dots size={16} />
                          </ActionIcon>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Box>
            </div>
          </Stack>
        </Card>

        {/* Test 4: Mobile view simulation */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 4: Mobile View (Stacked Layout)</Text>
          <Box style={{ maxWidth: '320px' }}>
            <Stack gap="xs">
              {mockTasks.map(task => (
                <Paper key={task.id} p="sm" withBorder>
                  <Group justify="space-between" wrap="nowrap">
                    <Text size="sm" fw={500} style={{ flex: 1, minWidth: 0 }}>
                      {task.name}
                    </Text>
                    {useProgressDisplay ? (
                      <TaskProgressDisplay task={task} compact showBadge />
                    ) : (
                      renderStatusBadge(task.status, 'sm')
                    )}
                  </Group>
                </Paper>
              ))}
            </Stack>
          </Box>
        </Card>

        {/* Test 5: Long status text simulation */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 5: Long Status Text Handling</Text>
          <Stack gap="sm">
            <Group>
              <Text size="sm" w={100}>Normal:</Text>
              {renderStatusBadge('running', badgeSize)}
            </Group>
            <Group>
              <Text size="sm" w={100}>Long (EN):</Text>
              <Badge
                color="blue"
                variant="light"
                size={badgeSize}
                style={{
                  maxWidth: '150px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                Processing Video Analysis Task
              </Badge>
            </Group>
            <Group>
              <Text size="sm" w={100}>Long (ZH):</Text>
              <Badge
                color="blue"
                variant="light"
                size={badgeSize}
                style={{
                  maxWidth: '150px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                正在處理影片分析任務中
              </Badge>
            </Group>
          </Stack>
        </Card>

        {/* Test 6: Different badge variants */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 6: Badge Variants</Text>
          <Stack gap="sm">
            {['light', 'filled', 'outline', 'dot'].map(variant => (
              <Group key={variant}>
                <Text size="sm" w={80}>{variant}:</Text>
                <Group gap="xs">
                  {allStatuses.slice(0, 4).map(status => (
                    <Badge
                      key={status}
                      color={getStatusColor(status)}
                      variant={variant as any}
                      size={badgeSize}
                    >
                      {t(`tasks:status.${status}`)}
                    </Badge>
                  ))}
                </Group>
              </Group>
            ))}
          </Stack>
        </Card>

        {/* Test 7: Grid layout for responsive design */}
        <Card withBorder>
          <Text fw={600} mb="md">Test 7: Responsive Grid Layout</Text>
          <Box
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '0.5rem',
              width: containerWidth,
            }}
          >
            {mockTasks.map(task => (
              <Paper key={task.id} p="xs" withBorder>
                <Stack gap={4} align="center">
                  <Text size="xs" c="dimmed">
                    {task.name}
                  </Text>
                  {useProgressDisplay ? (
                    <TaskProgressDisplay task={task} compact showBadge />
                  ) : (
                    renderStatusBadge(task.status, 'sm')
                  )}
                </Stack>
              </Paper>
            ))}
          </Box>
        </Card>

        {/* Summary */}
        <Paper p="md" withBorder bg="blue.0">
          <Title order={4} mb="sm">Design Recommendations</Title>
          <Stack gap="xs">
            <Text size="sm">• Use tooltips for long status text to prevent overflow</Text>
            <Text size="sm">• Set max-width on badges with text-overflow: ellipsis</Text>
            <Text size="sm">• Consider using compact mode for mobile/narrow views</Text>
            <Text size="sm">• TaskProgressDisplay handles active statuses well with progress bars</Text>
            <Text size="sm">• Use ScrollArea for horizontal overflow in constrained containers</Text>
            <Text size="sm">• Consider responsive badge sizes (sm for mobile, md for desktop)</Text>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}