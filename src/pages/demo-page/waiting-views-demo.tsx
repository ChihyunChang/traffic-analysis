import { Box, Card, Container, Group, Stack, Text, Title, SegmentedControl } from '@mantine/core';
import { useState } from 'react';
import { WaitingForStreamView } from '@/components/detection/WaitingForStreamView';
import { WaitingForStreamViewMantine } from '@/components/detection/WaitingForStreamViewMantine';

export function WaitingViewsDemo() {
  const [isDark, setIsDark] = useState(true);
  
  return (
    <Container size="xl" py="xl">
      <Stack gap="xl">
        <Group justify="space-between" align="center">
          <Title order={2}>Waiting View Options</Title>
          <SegmentedControl
            value={isDark ? 'dark' : 'light'}
            onChange={(value) => setIsDark(value === 'dark')}
            data={[
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
            ]}
          />
        </Group>

        <Stack gap="lg">
          {/* Option 1: Canvas-based view */}
          <Card withBorder>
            <Stack gap="md">
              <Text size="lg" fw={600}>Option 1: Canvas-based Waiting View</Text>
              <Text size="sm" c="dimmed">
                Custom canvas rendering with animated loading indicator. Matches the aesthetic of EnhancedCanvasViewer.
              </Text>
              <Box style={{ height: 480, borderRadius: 8, overflow: 'hidden' }}>
                <WaitingForStreamView width={720} height={480} />
              </Box>
            </Stack>
          </Card>

          {/* Option 2: Mantine-based view */}
          <Card withBorder>
            <Stack gap="md">
              <Text size="lg" fw={600}>Option 2: Mantine Component-based View</Text>
              <Text size="sm" c="dimmed">
                Uses Mantine components for consistency with the rest of the UI. Better accessibility and theme integration.
              </Text>
              <Box style={{ height: 480, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--mantine-color-gray-3)' }}>
                <WaitingForStreamViewMantine isDark={isDark} />
              </Box>
            </Stack>
          </Card>

          {/* Option 3: Current simple placeholder */}
          <Card withBorder>
            <Stack gap="md">
              <Text size="lg" fw={600}>Option 3: Current Simple Placeholder (in EnhancedCanvasViewer)</Text>
              <Text size="sm" c="dimmed">
                The current implementation - simple gray background fill.
              </Text>
              <Box style={{ height: 480, borderRadius: 8, overflow: 'hidden' }}>
                <canvas
                  width={720}
                  height={480}
                  ref={(canvas) => {
                    if (canvas) {
                      const ctx = canvas.getContext('2d');
                      if (ctx) {
                        ctx.fillStyle = '#2a2b2e';
                        ctx.fillRect(0, 0, 720, 480);
                      }
                    }
                  }}
                  style={{ width: '100%', height: '100%', display: 'block' }}
                />
              </Box>
            </Stack>
          </Card>
        </Stack>

        <Card withBorder bg="blue.0">
          <Stack gap="sm">
            <Text fw={600}>Integration Notes:</Text>
            <Text size="sm">
              To use one of these views, you can either:
            </Text>
            <Stack gap="xs" ml="md">
              <Text size="sm">• Replace the placeholder rendering in EnhancedCanvasViewer</Text>
              <Text size="sm">• Show the waiting view component in UnifiedDetectionViewer when there's no frame URL</Text>
              <Text size="sm">• Create a wrapper component that conditionally renders the waiting view or canvas</Text>
            </Stack>
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}