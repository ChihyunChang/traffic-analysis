import { Badge, Button,Card, Code, Group, Stack, Text } from '@mantine/core';
import React from 'react';

import { Icons } from '@/components/icons';

interface WebSocketDebugPanelProps {
  wsUrl: string;
  isConnected: boolean;
  frameCount: number;
  lastError?: string;
  lastMessageTime?: Date;
  onReconnect?: () => void;
}

export const WebSocketDebugPanel: React.FC<WebSocketDebugPanelProps> = ({
  wsUrl,
  isConnected,
  frameCount,
  lastError,
  lastMessageTime,
  onReconnect
}) => {
  const getConnectionColor = () => {
    if (isConnected) return 'green';
    if (lastError) return 'red';
    return 'orange';
  };

  const getConnectionText = () => {
    if (isConnected) return 'Connected';
    if (lastError) return 'Error';
    return 'Disconnected';
  };

  return (
    <Card p="sm" radius="md" withBorder>
      <Stack gap="xs">
        <Group justify="space-between">
          <Text size="sm" fw={600}>WebSocket Debug</Text>
          <Badge color={getConnectionColor()} variant="dot">
            {getConnectionText()}
          </Badge>
        </Group>

        <Code block style={{ fontSize: '12px' }}>
          URL: {wsUrl}
          Status: {getConnectionText()}
          Frames: {frameCount}
          {lastMessageTime && `Last msg: ${lastMessageTime.toLocaleTimeString()}`}
          {lastError && `Error: ${lastError}`}
        </Code>

        {!isConnected && onReconnect && (
          <Button 
            size="xs" 
            leftSection={<Icons.Refresh size={14} />}
            onClick={onReconnect}
            variant="light"
          >
            Reconnect
          </Button>
        )}
      </Stack>
    </Card>
  );
};