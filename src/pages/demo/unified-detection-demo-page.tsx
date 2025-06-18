import { Alert, Button,Container, Group, Stack, Tabs, Text, Title } from '@mantine/core';
import { useState } from 'react';

import { UnifiedDetectionViewer } from '@/components/detection/UnifiedDetectionViewer';
import { Icons } from '@/components/icons';

export function UnifiedDetectionDemoPage() {
  const [activeTab, setActiveTab] = useState<string | null>('train');
  const [showRawData, setShowRawData] = useState(true);
  const [showDebugPanel, setShowDebugPanel] = useState(true);

  // WebSocket URLs from the plan
  const TRAIN_WS_URL = 'ws://192.168.2.22:6001/ws';
  const TRAFFIC_WS_URL = 'ws://192.168.2.22:6002/ws';

  return (
    <Container size="xl" py="xl">
      <Stack gap="xl">
        <div>
          <Title order={1} mb="sm">Unified Detection Viewer Demo</Title>
          <Text c="dimmed">
            Testing the unified detection viewer with both train and traffic detection systems
          </Text>
        </div>

        <Alert 
          icon={<Icons.InfoCircle size={16} />} 
          title="Demo Mode" 
          color="blue"
          variant="light"
        >
          <Stack gap="xs">
            <Text size="sm">
              This demo connects directly to the WebSocket endpoints without task management.
            </Text>
            <Text size="sm">
              Make sure the detection servers are running:
            </Text>
            <Text size="sm" c="dimmed">
              • Train Detection: {TRAIN_WS_URL}
            </Text>
            <Text size="sm" c="dimmed">
              • Traffic Statistics: {TRAFFIC_WS_URL}
            </Text>
          </Stack>
        </Alert>

        <Group justify="flex-end">
          <Button
            variant="subtle"
            size="sm"
            onClick={() => setShowRawData(!showRawData)}
            leftSection={<Icons.Eye size={16} />}
          >
            {showRawData ? 'Hide' : 'Show'} Raw Data
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={() => setShowDebugPanel(!showDebugPanel)}
            leftSection={<Icons.Settings size={16} />}
          >
            {showDebugPanel ? 'Hide' : 'Show'} Debug
          </Button>
        </Group>

        <Tabs value={activeTab} onChange={setActiveTab}>
          <Tabs.List>
            <Tabs.Tab 
              value="train" 
              leftSection={<Icons.Train size={16} />}
            >
              Train Detection
            </Tabs.Tab>
            <Tabs.Tab 
              value="traffic" 
              leftSection={<Icons.Car size={16} />}
            >
              Traffic Statistics
            </Tabs.Tab>
          </Tabs.List>

          {/* Conditionally render only the active tab to prevent duplicate WebSocket connections */}
          <div style={{ paddingTop: '1rem' }}>
            {activeTab === 'train' && (
              <UnifiedDetectionViewer
                wsUrl={TRAIN_WS_URL}
                detectionType="train"
                showRawData={showRawData}
                showDebugPanel={showDebugPanel}
                onDetectionReceived={(data) => {
                  console.log('Train detection received:', data);
                }}
              />
            )}

            {activeTab === 'traffic' && (
              <UnifiedDetectionViewer
                wsUrl={TRAFFIC_WS_URL}
                detectionType="traffic"
                showRawData={showRawData}
                showDebugPanel={showDebugPanel}
                onDetectionReceived={(data) => {
                  console.log('Traffic statistics received:', data);
                }}
              />
            )}
          </div>
        </Tabs>
      </Stack>
    </Container>
  );
}