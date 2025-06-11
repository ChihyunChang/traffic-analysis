import { Button, Container, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Component } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: { componentStack: string } | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, errorInfo: { componentStack: string }, reset: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: { componentStack: string }) => void;
}

// Error Boundary class component
class ErrorBoundaryClass extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      error: null,
      errorInfo: null,
      hasError: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error, hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
    // Log error to error reporting service
    console.error('Error Boundary caught error:', error, errorInfo);
    
    // Update state with error details
    this.setState({
      error,
      errorInfo,
    });

    // Call onError callback if provided
    this.props.onError?.(error, errorInfo);
  }

  resetError = () => {
    this.setState({
      error: null,
      errorInfo: null,
      hasError: false,
    });
  };

  render() {
    if (this.state.hasError && this.state.error && this.state.errorInfo) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback(
          this.state.error,
          this.state.errorInfo,
          this.resetError
        );
      }

      // Default error UI
      return <DefaultErrorFallback error={this.state.error} reset={this.resetError} />;
    }

    return this.props.children;
  }
}

// Default error fallback component
function DefaultErrorFallback({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useTranslation(['errors', 'common']);

  const handleReload = () => {
    window.location.reload();
  };

  return (
    <Container size="sm" py="xl">
      <Paper p="xl" radius="md" withBorder>
        <Stack gap="lg" align="center">
          <Icons.AlertTriangle size={64} color="red" />
          
          <Stack gap="xs" align="center">
            <Title order={2}>
              {t('errors:boundary.title', 'Something went wrong')}
            </Title>
            <Text c="dimmed" ta="center">
              {t('errors:boundary.description', 'An unexpected error occurred. We apologize for the inconvenience.')}
            </Text>
          </Stack>

          {import.meta.env.DEV && (
            <Paper p="md" radius="sm" bg="gray.0" w="100%">
              <Stack gap="xs">
                <Text size="sm" fw={500}>Error Details:</Text>
                <Text size="xs" c="red" style={{ fontFamily: 'monospace' }}>
                  {error.message}
                </Text>
                <Text size="xs" c="dimmed" style={{ fontFamily: 'monospace' }}>
                  {error.stack}
                </Text>
              </Stack>
            </Paper>
          )}

          <Group>
            <Button
              variant="outline"
              leftSection={<Icons.ChevronLeft size={16} />}
              onClick={() => window.history.back()}
            >
              {t('common:button.goBack', 'Go Back')}
            </Button>
            <Button
              leftSection={<Icons.Refresh size={16} />}
              onClick={reset}
            >
              {t('errors:boundary.tryAgain', 'Try Again')}
            </Button>
            <Button
              variant="subtle"
              leftSection={<Icons.Refresh size={16} />}
              onClick={handleReload}
            >
              {t('errors:boundary.reload', 'Reload Page')}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Container>
  );
}

// Export the component
export const ErrorBoundary = ErrorBoundaryClass;

// Hook to use with error boundaries (for functional components)
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}