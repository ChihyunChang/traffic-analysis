import { useCallback, useEffect, useRef,useState } from 'react';

interface PreciseTableHeightConfig {
  /** Reference to the page container element */
  pageContainerRef?: React.RefObject<HTMLElement>;
  /** Additional height to subtract */
  additionalOffset?: number;
  /** Minimum table height */
  minHeight?: number;
  /** Maximum table height */
  maxHeight?: number;
  /** Debounce delay for calculations */
  debounceDelay?: number;
}

interface PreciseTableHeightReturn {
  /** Calculated table height */
  tableHeight: number;
  /** Whether calculation is ready */
  isReady: boolean;
  /** Manual recalculation trigger */
  recalculate: () => void;
}

export function usePreciseTableHeight(config: PreciseTableHeightConfig = {}): PreciseTableHeightReturn {
  const {
    pageContainerRef,
    additionalOffset = 0,
    minHeight = 400,
    maxHeight = Infinity,
    debounceDelay = 100,
  } = config;

  const [tableHeight, setTableHeight] = useState(minHeight);
  const [isReady, setIsReady] = useState(false);
  const debounceTimerRef = useRef<number | undefined>(undefined);

  const calculatePreciseHeight = useCallback(() => {
    if (typeof window === 'undefined') return minHeight;

    let availableHeight: number;

    if (pageContainerRef?.current) {
      // Method 1: Use actual page container measurements
      const container = pageContainerRef.current;
      const containerRect = container.getBoundingClientRect();
      
      // Find table-related elements within the container
      const searchElement = container.querySelector('[data-testid="global-filter"], .mantine-TextInput-root, input[placeholder*="Search"]');
      const paginationElement = container.querySelector('[data-testid="pagination"], .mantine-Pagination-root, .pagination');
      
      let usedHeight = 0;
      
      // Add search height if it exists
      if (searchElement) {
        const searchRect = searchElement.getBoundingClientRect();
        usedHeight += searchRect.height + 16; // Add some margin
      }
      
      // Add pagination height if it exists
      if (paginationElement) {
        const paginationRect = paginationElement.getBoundingClientRect();
        usedHeight += paginationRect.height + 16; // Add some margin
      }
      
      // Calculate available height
      availableHeight = containerRect.height - usedHeight - additionalOffset - 40; // Extra padding
      
    } else {
      // Method 2: Use viewport-based calculation (fallback)
      const viewportHeight = window.innerHeight;
      
      // Try to find page layout elements
      const appShellHeader = document.querySelector('[data-testid="app-shell-header"], .mantine-AppShell-header');
      const pageHeader = document.querySelector('[data-testid="page-header"], .page-layout-header');
      
      let totalOffset = additionalOffset + 100; // Base offset
      
      if (appShellHeader) {
        totalOffset += appShellHeader.getBoundingClientRect().height;
      } else {
        totalOffset += 70; // Default app header height
      }
      
      if (pageHeader) {
        totalOffset += pageHeader.getBoundingClientRect().height;
      } else {
        totalOffset += 80; // Default page header height
      }
      
      availableHeight = viewportHeight - totalOffset;
    }

    // Apply constraints
    const constrainedHeight = Math.min(
      Math.max(availableHeight, minHeight),
      maxHeight
    );

    return constrainedHeight;
  }, [pageContainerRef, additionalOffset, minHeight, maxHeight]);

  const debouncedCalculate = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      const newHeight = calculatePreciseHeight();
      setTableHeight(newHeight);
      setIsReady(true);
    }, debounceDelay);
  }, [calculatePreciseHeight, debounceDelay]);

  const recalculate = useCallback(() => {
    const newHeight = calculatePreciseHeight();
    setTableHeight(newHeight);
    setIsReady(true);
  }, [calculatePreciseHeight]);

  // Initial calculation
  useEffect(() => {
    // Small delay to ensure DOM is ready
    const timer = window.setTimeout(() => {
      debouncedCalculate();
    }, 50);

    return () => window.clearTimeout(timer);
  }, [debouncedCalculate]);

  // Window resize handler
  useEffect(() => {
    const handleResize = () => {
      debouncedCalculate();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [debouncedCalculate]);

  // Mutation observer for DOM changes
  useEffect(() => {
    if (!pageContainerRef?.current) return;

    const observer = new MutationObserver(() => {
      debouncedCalculate();
    });

    observer.observe(pageContainerRef.current, {
      attributeFilter: ['class', 'style'],
      attributes: true,
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [pageContainerRef, debouncedCalculate]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    isReady,
    recalculate,
    tableHeight,
  };
}

// Enhanced page table height hook with precise measurements
export function useEnhancedPageTableHeight(additionalOffset = 0) {
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  
  const { tableHeight, isReady, recalculate } = usePreciseTableHeight({
    additionalOffset,
    debounceDelay: 100,
    minHeight: 400,
    pageContainerRef: pageContainerRef as React.RefObject<HTMLElement>,
  });

  return {
    isReady,
    pageContainerRef,
    recalculate,
    tableHeight, // Return ref for component to use
  };
}