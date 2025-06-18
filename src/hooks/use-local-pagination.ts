import { useCallback, useEffect, useMemo, useState } from 'react';

import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '../types/pagination';

/**
 * Custom hook for managing pagination state locally without URL synchronization
 * Use this for embedded tables that shouldn't affect the URL (e.g., inside forms)
 */
export function useLocalPagination(defaultPageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [filters, setFilters] = useState<Record<string, string | null>>({});

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset page when search term changes
  useEffect(() => {
    if (debouncedSearchTerm !== '') {
      setPage(DEFAULT_PAGE);
    }
  }, [debouncedSearchTerm]);

  const onPageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const onPageSizeChange = useCallback((newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(DEFAULT_PAGE); // Reset to first page when page size changes
  }, []);

  const onSearchChange = useCallback((newSearchTerm: string) => {
    setSearchTerm(newSearchTerm);
  }, []);

  const onSearchClear = useCallback(() => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
  }, []);

  const onFilterChange = useCallback((key: string, value: string | null) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
    setPage(DEFAULT_PAGE); // Reset to first page when filters change
  }, []);

  const getFilterValue = useCallback((key: string) => {
    return filters[key] || null;
  }, [filters]);

  const clearFilters = useCallback(() => {
    setFilters({});
  }, []);

  // Build query params for API calls
  const queryParams = useMemo(() => {
    const params: Record<string, string | number> = {
      page,
      page_size: pageSize,
    };

    if (debouncedSearchTerm) {
      params.name = debouncedSearchTerm;
    }

    // Add all active filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params[key] = value;
      }
    });

    return params;
  }, [page, pageSize, debouncedSearchTerm, filters]);

  const resetPagination = useCallback(() => {
    setPage(DEFAULT_PAGE);
    setPageSize(defaultPageSize);
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setFilters({});
  }, [defaultPageSize]);

  return {
    
    clearFilters,
    
debouncedSearchTerm,
    

filters,
    


getFilterValue,
    


onFilterChange,
    
    
    
// Actions
onPageChange,
    
onPageSizeChange,
    
onSearchChange,
    
onSearchClear,
    // State
page,
    pageSize,
    // Computed
queryParams,
    
resetPagination,
    
    
    searchTerm,
  };
}