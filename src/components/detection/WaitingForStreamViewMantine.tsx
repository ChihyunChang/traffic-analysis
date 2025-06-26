import React from 'react';
import { Box, Stack, Text, Loader, Group, useMantineTheme, keyframes } from '@mantine/core';
import { Icons } from '@/components/icons';

const pulse = keyframes({
  '0%, 100%': { opacity: 0.5 },
  '50%': { opacity: 1 },
});

interface WaitingForStreamViewMantineProps {
  isDark?: boolean;
}

export const WaitingForStreamViewMantine: React.FC<WaitingForStreamViewMantineProps> = ({ 
  isDark = false 
}) => {
  const theme = useMantineTheme();

  return (
    <Box
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: isDark
          ? `linear-gradient(135deg, ${theme.colors.dark[8]}, ${theme.colors.dark[9]})`
          : `linear-gradient(135deg, ${theme.colors.gray[1]}, ${theme.colors.gray[0]})`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Grid pattern background */}
      <Box
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 39px,
              ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'} 39px,
              ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'} 40px
            ),
            repeating-linear-gradient(
              90deg,
              transparent,
              transparent 39px,
              ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'} 39px,
              ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'} 40px
            )
          `,
        }}
      />

      {/* Content */}
      <Stack align="center" gap="md" style={{ position: 'relative', zIndex: 1 }}>
        {/* Icon with background */}
        <Box
          style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            backgroundColor: isDark
              ? 'rgba(88, 110, 117, 0.1)'
              : 'rgba(0, 0, 0, 0.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <Icons.Video
            size={40}
            color={isDark ? theme.colors.gray[6] : theme.colors.gray[7]}
          />
          
          {/* Pulsing ring animation */}
          <Box
            style={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              border: `2px solid ${isDark ? theme.colors.blue[7] : theme.colors.blue[5]}`,
              animation: `${pulse} 2s ease-in-out infinite`,
            }}
          />
        </Box>

        {/* Main text */}
        <Text
          size="xl"
          fw={700}
          c={isDark ? 'gray.1' : 'gray.8'}
          ta="center"
        >
          視訊串流等待中
        </Text>

        {/* Subtext */}
        <Text
          size="md"
          c={isDark ? 'gray.5' : 'gray.6'}
          ta="center"
        >
          連線已建立，等待影像資料傳輸
        </Text>

        {/* Connection status */}
        <Group gap="xs" align="center">
          <Box
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: theme.colors.green[6],
              animation: `${pulse} 1s ease-in-out infinite`,
            }}
          />
          <Text size="sm" c={theme.colors.green[6]}>
            WebSocket 已連線
          </Text>
        </Group>

        {/* Loading indicator */}
        <Loader size="sm" color="blue" type="dots" />

        {/* Optional action buttons */}
        <Group gap="sm" mt="md">
          <Text size="xs" c="dimmed">
            如果長時間無回應，請檢查：
          </Text>
        </Group>
        
        <Stack gap="xs" align="start">
          <Text size="xs" c="dimmed">
            • 任務是否正確啟動
          </Text>
          <Text size="xs" c="dimmed">
            • 影片檔案是否存在
          </Text>
          <Text size="xs" c="dimmed">
            • 後端服務是否正常運行
          </Text>
        </Stack>
      </Stack>
    </Box>
  );
};