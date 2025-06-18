import { Container, Paper,Stack, Text, Title } from '@mantine/core';
import { useEffect,useState } from 'react';

import { EnhancedCanvasViewer } from '@/components/detection/EnhancedCanvasViewer';
import type { TrainDetectionData } from '@/types/detection';

export function TrainDirectionDemoPage() {
  const [detectionData, setDetectionData] = useState<TrainDetectionData | null>(null);

  useEffect(() => {
    // Create mock train detection data with direction labels
    const mockData: TrainDetectionData = {
      frame_index: 150,
      image: {
        height: 480,
        width: 720,
      },
      kind: 'train_detection_thsr',
      predictions: [
        {
          color: '#00FF00',
          confidence: 0.95,
          name: 'train',
          points: [[375, 240]],
          rectangle: [300, 200, 450, 280],
          track_id: 1,
        }
      ],
      region_and_direction: {
        direction: {
          left: 'upward',
          right: 'downward'
        },
        region: {
          color: '#FFFF00',
          points: [
            [10, 10],
            [710, 10],
            [710, 470],
            [10, 470]
          ],
        }
      },
      results: [],
      timing: {
        frame_time: new Date().toISOString(),
        total_time_ms: 45.5,
      },
      video_path: '/demo/train-video.mp4'
    };

    setDetectionData(mockData);
  }, []);

  return (
    <Container size="xl">
      <Stack gap="lg">
        <Title order={1}>Train Direction Labels Demo</Title>
        
        <Text size="sm" c="dimmed">
          This demo shows how upward and downward direction labels are displayed
          on the left and right sides of the train detection region.
        </Text>

        <Paper p="md" radius="md" withBorder>
          <Stack gap="md">
            <Title order={3}>Direction Labels</Title>
            <Text size="sm">
              • Left side: UPWARD (with upward arrow)
              • Right side: DOWNWARD (with downward arrow)
            </Text>
            <Text size="sm" c="dimmed">
              The labels are now positioned inside the detection region at the top corners
              to ensure visibility even when the region covers the entire canvas.
            </Text>
          </Stack>
        </Paper>

        <Paper p="md" radius="md" withBorder style={{ backgroundColor: '#1a1b1e' }}>
          <EnhancedCanvasViewer
            detectionData={detectionData}
            width={detectionData?.image.width || 720}
            height={detectionData?.image.height || 480}
            showOverlay={true}
            enableZoomPan={true}
          />
        </Paper>

        <Paper p="md" radius="md" withBorder>
          <Stack gap="xs">
            <Title order={4}>Implementation Details</Title>
            <Text size="sm">
              The direction labels are drawn based on the <code>region_and_direction.direction</code> data:
            </Text>
            <code>
              {JSON.stringify({
                direction: {
                  left: 'upward',
                  right: 'downward'
                }
              }, null, 2)}
            </code>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}