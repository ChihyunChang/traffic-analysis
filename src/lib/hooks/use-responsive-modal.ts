import { useEffect, useState } from 'react';

interface ResponsiveModalConfig {
  /** Minimum modal height in pixels */
  minHeight?: number;
  /** Maximum modal height in pixels */
  maxHeight?: number;
  /** Padding from viewport edges in pixels */
  viewportPadding?: number;
  /** Modal size (Mantine size) */
  size?: string;
}

interface ResponsiveModalReturn {
  /** Modal size for Mantine Modal component */
  size: string;
  /** Whether modal should be centered */
  centered: boolean;
  /** Modal styles object */
  styles: {
    body: {
      maxHeight: string;
      overflow: string;
      padding: string;
    };
    content: {
      maxHeight: string;
      margin: string;
    };
    inner: {
      padding: string;
    };
  };
  /** Current viewport height */
  viewportHeight: number;
  /** Calculated modal height */
  modalHeight: number;
}

export function useResponsiveModal(config: ResponsiveModalConfig = {}): ResponsiveModalReturn {
  const {
    minHeight = 400,
    maxHeight = 800,
    viewportPadding = 32,
    size = 'xl',
  } = config;

  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  useEffect(() => {
    const handleResize = () => {
      setViewportHeight(window.innerHeight);
      setViewportWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Calculate available height (viewport - padding)
  const availableHeight = viewportHeight - (viewportPadding * 2);
  
  // Calculate modal height based on viewport
  const modalHeight = Math.min(
    Math.max(minHeight, availableHeight * 0.85), // 85% of available height
    maxHeight
  );

  // Determine modal size based on viewport width
  let responsiveSize = size;
  if (viewportWidth < 768) {
    responsiveSize = 'xs'; // Small screens
  } else if (viewportWidth < 1024) {
    responsiveSize = 'lg'; // Medium screens
  } else {
    responsiveSize = size; // Large screens - use provided size
  }

  return {
    centered: true,
    modalHeight,
    size: responsiveSize,
    styles: {
      body: {
        maxHeight: `${modalHeight - 120}px`, // Account for header and footer
        overflow: 'visible',
        padding: '0',
      },
      content: {
        margin: `${viewportPadding}px`,
        maxHeight: `${modalHeight}px`,
      },
      inner: {
        padding: `${viewportPadding}px`,
      },
    },
    viewportHeight,
  };
}