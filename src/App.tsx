import '@/lib/i18n';
import '@mantine/core/styles.css'; // Import Mantine styles
import '@mantine/dates/styles.css'; // Import Dates styles (includes ColorPicker)
import '@mantine/dropzone/styles.css'; // Import Dropzone styles
import '@mantine/notifications/styles.css'; // Import Notifications styles

import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ErrorHandler } from '@/lib/errors/error-handler.tsx';
import { RouterProvider } from '@/providers/router-provider';
import { ThemeProvider } from '@/providers/theme-provider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// MantineWrapper component to render app content
function MantineWrapper() {
  return (
    <>
      <Notifications 
        position="top-right"
        zIndex={9999}
        limit={5}
        autoClose={10000}
      />
      <ModalsProvider>
        <RouterProvider />
      </ModalsProvider>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorHandler>
        <ThemeProvider>
          <MantineWrapper />
        </ThemeProvider>
      </ErrorHandler>
    </QueryClientProvider>
  );
}

export default App;
