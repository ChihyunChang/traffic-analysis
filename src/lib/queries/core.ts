import { useQuery } from '@tanstack/react-query';

import { coreService } from '../api/core-service';
import type { SystemInfoResponse } from '../validator/core';

/**
 * Hook to fetch real-time system information (CPU, Memory, GPU usage)
 * Automatically refreshes every 5 seconds to provide live monitoring
 */
export function useSystemInfo() {
  return useQuery<SystemInfoResponse>({
    // Wait 5 seconds before retry
// Disable query if endpoint is not available (for development)
enabled: true,
    

queryFn: () => coreService.getSystemInfo(),
    


queryKey: ['system-info'], 
    


// Keep data fresh for 3 seconds
refetchInterval: 10000, 
    


// Refresh every 10 seconds (less frequent to avoid flickering)
refetchIntervalInBackground: false, 
    

// Don't refresh in background to save resources
refetchOnWindowFocus: false, 
    

// Don't refresh on focus to avoid disruption
retry: 1, 
    


// Only retry once to avoid spamming if endpoint doesn't exist
retryDelay: 5000, 
    
    
staleTime: 3000, // Can be set to false if endpoint is not ready
  });
}