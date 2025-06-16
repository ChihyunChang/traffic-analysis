import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '../types/pagination';

/**
 * Custom hook for managing pagination state with URL synchronization and search debouncing
 */
export function usePagination(defaultPageSize = DEFAULT_PAGE_SIZE) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  // Get initial values from URL params
  const page = parseInt(searchParams.get('page') || String(DEFAULT_PAGE), 10);
  const pageSize = parseInt(searchParams.get('page_size') || String(defaultPageSize), 10);

  // Initialize URL params on mount
  useEffect(() => {
    const currentParams = new URLSearchParams(window.location.search);
    const needsPageSize = !currentParams.has('page_size');
    const needsPage = !currentParams.has('page');
    
    if (needsPageSize || needsPage) {
      if (needsPageSize) {
        currentParams.set('page_size', String(defaultPageSize));
      }
      
      if (needsPage) {
        currentParams.set('page', String(DEFAULT_PAGE));
      }
      
      // Use window.history.replaceState for immediate URL update
      const newURL = `${window.location.pathname}?${currentParams.toString()}`;
      window.history.replaceState({}, '', newURL);
    }
  }, []); // Empty dependency array - only run on mount

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Update URL when search term changes (and reset page to 1)
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    
    if (debouncedSearchTerm) {
      params.set('name', debouncedSearchTerm);
      params.set('page', '1'); // Reset to first page when searching
    } else {
      params.delete('name');
    }
    
    // Ensure both page_size and page are always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    if (!params.has('page')) {
      params.set('page', String(DEFAULT_PAGE));
    }
    
    setSearchParams(params);
  }, [debouncedSearchTerm, searchParams, setSearchParams, pageSize]);

  // Page change handler
  const onPageChange = useCallback((newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(newPage));
    // Ensure page_size is always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    setSearchParams(params);
  }, [searchParams, setSearchParams, pageSize]);

  // Page size change handler
  const onPageSizeChange = useCallback((newPageSize: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page_size', String(newPageSize));
    params.set('page', '1'); // Reset to first page when changing page size
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  // Search change handler
  const onSearchChange = useCallback((term: string) => {
    setSearchTerm(term);
  }, []);

  // Search clear handler
  const onSearchClear = useCallback(() => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
    const params = new URLSearchParams(searchParams);
    params.delete('name');
    // Ensure both page_size and page are always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    if (!params.has('page')) {
      params.set('page', String(DEFAULT_PAGE));
    }
    setSearchParams(params);
  }, [searchParams, setSearchParams, pageSize]);

  // Filter change handler
  const onFilterChange = useCallback((key: string, value: string | undefined) => {
    const params = new URLSearchParams(searchParams);
    
    if (value && value !== '') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    
    params.set('page', '1'); // Reset to first page when filtering
    // Ensure page_size is always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    setSearchParams(params);
  }, [searchParams, setSearchParams, pageSize]);

  // Clear all filters handler
  const onFiltersClear = useCallback(() => {
    // Keep only page and page_size, remove all filters and search
    const newParams = new URLSearchParams();
    newParams.set('page', '1');
    newParams.set('page_size', String(pageSize));
    
    setSearchParams(newParams);
    setSearchTerm('');
    setDebouncedSearchTerm('');
  }, [setSearchParams, pageSize]);

  // Get current filter values
  const getFilterValue = useCallback((key: string): string | undefined => {
    return searchParams.get(key) || undefined;
  }, [searchParams]);

  // Generate API query parameters
  const queryParams = useMemo(() => {
    const params: Record<string, string> = {
      page: String(page),
      page_size: String(pageSize),
    };

    // Add search parameter
    if (debouncedSearchTerm) {
      params.name = debouncedSearchTerm;
    }

    // Add all other search params as filters
    searchParams.forEach((value, key) => {
      if (key !== 'page' && key !== 'page_size' && key !== 'name') {
        params[key] = value;
      }
    });

    return params;
  }, [page, pageSize, debouncedSearchTerm, searchParams]);

  return {
    
    debouncedSearchTerm,
    

// Helper functions
getFilterValue,
    
    
    



onFilterChange,
    




onFiltersClear,
    
    
    


// Event handlers
onPageChange,
    


onPageSizeChange,
    


onSearchChange,
    


onSearchClear,
    

// Pagination state
page,
    

pageSize,
    
    
    
// API query parameters
queryParams,
    
    
    // Search state
searchTerm,
  };
}