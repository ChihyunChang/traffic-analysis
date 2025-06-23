import { useCallback, useEffect, useRef,useState } from 'react';

interface DynamicTableHeightConfig {
  /** Enable search bar (adds ~60px) */
  hasSearch?: boolean;
  /** Enable pagination (adds ~60px) */
  hasPagination?: boolean;
  /** Additional height to subtract (e.g., for custom headers) */
  additionalOffset?: number;
  /** Minimum table height in pixels */
  minHeight?: number;
  /** Maximum table height in pixels */
  maxHeight?: number;
  /** Custom container selector for more precise calculations */
  containerSelector?: string;
  /** Debounce delay for resize events (ms) */
  debounceDelay?: number;
  /** Whether data is loading - prevents height changes */
  isLoading?: boolean;
}

interface DynamicTableHeightReturn {
  /** Calculated table height */
  tableHeight: number;
  /** Available container height */
  containerHeight: number;
  /** Current viewport height */
  viewportHeight: number;
  /** Whether the calculation is ready */
  isReady: boolean;
  /** Recalculate height manually */
  recalculate: () => void;
}

// Layout constants based on research and screenshot analysis
const LAYOUT_CONSTANTS = {
  APP_SHELL_HEADER: 70,          
  // Pagination height when enabled
BOTTOM_MARGIN: 5,        
  

// Extra margin for better appearance
MOBILE_BREAKPOINT: 768,              
  




// Navbar width when expanded
NAVBAR_COLLAPSED: 80,                
  






// Mobile breakpoint
NAVBAR_EXPANDED: 200,                
  





// AppShell header height
PAGE_LAYOUT_HEADER: 80,             
  



// PageLayout header height (approximate)
PAGE_PADDING: 64,        
  


// Search bar height when enabled
PAGINATION: 60,          
  
// PageLayout padding (32px top + 32px bottom)
SEARCH_BAR: 60,          // Navbar width when collapsed
} as const;

export function useDynamicTableHeight(config: DynamicTableHeightConfig = {}): DynamicTableHeightReturn {
  const {
    hasSearch = true,
    hasPagination = true,
    additionalOffset = 0,
    minHeight = 300,
    maxHeight = Infinity,
    containerSelector,
    debounceDelay = 150,
  } = config;

  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );
  
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  const [containerHeight, setContainerHeight] = useState(0);
  // Set isReady to true initially since we calculate height immediately
  const [isReady, setIsReady] = useState(true);
  const debounceTimerRef = useRef<number | undefined>(undefined);

  const calculateHeight = useCallback(() => {
    let availableHeight: number;

    if (containerSelector && typeof window !== 'undefined') {
      // Use custom container for precise calculation
      const container = document.querySelector(containerSelector);
      if (container) {
        const rect = container.getBoundingClientRect();
        availableHeight = rect.height;
        setContainerHeight(availableHeight);
      } else {
        // Fallback to viewport calculation
        availableHeight = viewportHeight;
        setContainerHeight(0);
      }
    } else {
      // Calculate based on layout structure - optimized for better space usage
      let totalOffset = 
        LAYOUT_CONSTANTS.APP_SHELL_HEADER +
        LAYOUT_CONSTANTS.PAGE_LAYOUT_HEADER +
        LAYOUT_CONSTANTS.PAGE_PADDING +
        LAYOUT_CONSTANTS.BOTTOM_MARGIN +
        additionalOffset;

      // Add component-specific offsets
      if (hasSearch) totalOffset += LAYOUT_CONSTANTS.SEARCH_BAR;
      if (hasPagination) totalOffset += LAYOUT_CONSTANTS.PAGINATION;

      // Mobile adjustments
      if (viewportWidth < LAYOUT_CONSTANTS.MOBILE_BREAKPOINT) {
        // On mobile, reduce offsets for more space
        totalOffset -= 60; // Further increased to maximize table space
      } else {
        // On desktop, be much more aggressive to match Users page behavior
        totalOffset -= 100; // Further increased to use almost all available space
      }

      availableHeight = viewportHeight - totalOffset;
      setContainerHeight(viewportHeight);
    }

    // Apply min/max constraints
    const constrainedHeight = Math.min(
      Math.max(availableHeight, minHeight),
      maxHeight
    );

    return constrainedHeight;
  }, [
    viewportHeight,
    viewportWidth,
    hasSearch,
    hasPagination,
    additionalOffset,
    minHeight,
    maxHeight,
    containerSelector,
  ]);

  // Initialize with calculated height instead of minHeight to prevent jump
  const [tableHeight, setTableHeight] = useState(() => {
    // Calculate initial height immediately without debounce
    if (typeof window === 'undefined') return minHeight;
    
    // Use the same calculation logic as calculateHeight but inline
    let totalOffset = 
      LAYOUT_CONSTANTS.APP_SHELL_HEADER +
      LAYOUT_CONSTANTS.PAGE_LAYOUT_HEADER +
      LAYOUT_CONSTANTS.PAGE_PADDING +
      LAYOUT_CONSTANTS.BOTTOM_MARGIN +
      additionalOffset;

    if (hasSearch) totalOffset += LAYOUT_CONSTANTS.SEARCH_BAR;
    if (hasPagination) totalOffset += LAYOUT_CONSTANTS.PAGINATION;

    const viewportHeightInit = window.innerHeight;
    const viewportWidthInit = window.innerWidth;
    
    if (viewportWidthInit < LAYOUT_CONSTANTS.MOBILE_BREAKPOINT) {
      totalOffset -= 60;
    } else {
      totalOffset -= 100;
    }

    const availableHeight = viewportHeightInit - totalOffset;
    return Math.min(Math.max(availableHeight, minHeight), maxHeight);
  });

  const debouncedCalculate = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      const newHeight = calculateHeight();
      setTableHeight(newHeight);
      setIsReady(true);
    }, debounceDelay);
  }, [calculateHeight, debounceDelay]);

  const recalculate = useCallback(() => {
    const newHeight = calculateHeight();
    setTableHeight(newHeight);
    setIsReady(true);
  }, [calculateHeight]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setViewportHeight(window.innerHeight);
      setViewportWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Recalculate when dependencies change
  useEffect(() => {
    debouncedCalculate();
  }, [debouncedCalculate]);


  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Handle navbar toggle (if we can detect it)
  useEffect(() => {
    const handleNavbarToggle = () => {
      // Small delay to allow navbar animation to complete
      window.setTimeout(recalculate, 300);
    };

    // Listen for navbar toggle events (if available)
    window.addEventListener('navbar-toggle', handleNavbarToggle);
    return () => window.removeEventListener('navbar-toggle', handleNavbarToggle);
  }, [recalculate]);

  // Observer for dynamic content changes
  useEffect(() => {
    if (!containerSelector || typeof window === 'undefined') return;

    const container = document.querySelector(containerSelector);
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      debouncedCalculate();
    });

    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, [containerSelector, debouncedCalculate]);

  return {
    containerHeight,
    isReady,
    recalculate,
    tableHeight,
    viewportHeight,
  };
}

// Convenience hooks for common table configurations
export function usePageTableHeight(additionalOffset = 0) {
  return useDynamicTableHeight({
    additionalOffset,
    hasPagination: true,
    hasSearch: true,
    minHeight: 400, // Increase minimum for better UX
  });
}

export function useSimpleTableHeight(minHeight = 200) {
  return useDynamicTableHeight({
    hasPagination: false,
    hasSearch: false,
    minHeight,
  });
}

export function useModalTableHeight(maxHeight = 400) {
  return useDynamicTableHeight({
    debounceDelay: 50,
    hasPagination: false,
    hasSearch: true,
    maxHeight,
    minHeight: 200, // Faster response for modals
  });
}