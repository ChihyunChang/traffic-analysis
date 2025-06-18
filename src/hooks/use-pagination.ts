import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '../types/pagination';

interface SearchFields {
  [key: string]: string;
}

/**
 * Custom hook for managing pagination state with URL synchronization and search debouncing
 * @param defaultPageSize - Default page size
 * @param searchFields - Array of field names that can be searched (e.g., ['name'], ['username', 'email'])
 */
export function usePagination(
  defaultPageSize = DEFAULT_PAGE_SIZE,
  searchFields: string[] = ['name']
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerms, setSearchTerms] = useState<SearchFields>({});
  const [debouncedSearchTerms, setDebouncedSearchTerms] = useState<SearchFields>({});

  // Get initial values from URL params
  const page = parseInt(searchParams.get('page') || String(DEFAULT_PAGE), 10);
  const pageSize = parseInt(searchParams.get('page_size') || String(defaultPageSize), 10);
  const ordering = searchParams.get('ordering') || undefined;

  // Initialize search terms from URL params on mount
  useEffect(() => {
    const currentParams = new URLSearchParams(window.location.search);
    const needsPageSize = !currentParams.has('page_size');
    const needsPage = !currentParams.has('page');
    
    // Initialize search terms from URL
    const initialSearchTerms: SearchFields = {};
    searchFields.forEach(field => {
      const value = currentParams.get(field);
      if (value) {
        initialSearchTerms[field] = value;
      }
    });
    setSearchTerms(initialSearchTerms);
    setDebouncedSearchTerms(initialSearchTerms);
    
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

  // Debounce search terms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerms(searchTerms);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerms]);

  // Update URL when search terms change (and reset page to 1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    
    // Update search parameters
    let hasSearchTerms = false;
    searchFields.forEach(field => {
      const value = debouncedSearchTerms[field];
      if (value && value.trim()) {
        params.set(field, value);
        hasSearchTerms = true;
      } else {
        params.delete(field);
      }
    });
    
    // Reset to first page when searching
    if (hasSearchTerms) {
      params.set('page', '1');
    }
    
    // Ensure both page_size and page are always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    if (!params.has('page')) {
      params.set('page', String(DEFAULT_PAGE));
    }
    
    // Use replaceState to prevent excessive navigation
    const newURL = `${window.location.pathname}?${params.toString()}`;
    if (window.location.search !== `?${params.toString()}`) {
      window.history.replaceState({}, '', newURL);
    }
  }, [debouncedSearchTerms, pageSize, searchFields]);

  // Page change handler
  const onPageChange = useCallback((newPage: number) => {
    const params = new URLSearchParams(window.location.search);
    params.set('page', String(newPage));
    // Ensure page_size is always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    setSearchParams(params);
  }, [setSearchParams, pageSize]);

  // Page size change handler
  const onPageSizeChange = useCallback((newPageSize: number) => {
    const params = new URLSearchParams(window.location.search);
    params.set('page_size', String(newPageSize));
    params.set('page', '1'); // Reset to first page when changing page size
    setSearchParams(params);
  }, [setSearchParams]);

  // Sorting change handler
  const onSortingChange = useCallback((field: string, direction?: 'asc' | 'desc') => {
    const params = new URLSearchParams(window.location.search);
    
    if (direction) {
      const orderingValue = direction === 'desc' ? `-${field}` : field;
      params.set('ordering', orderingValue);
    } else {
      params.delete('ordering');
    }
    
    // Ensure both page_size and page are always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    if (!params.has('page')) {
      params.set('page', String(page));
    }
    
    setSearchParams(params);
  }, [setSearchParams, pageSize, page]);

  // Search change handler (supports multiple fields)
  const onSearchChange = useCallback((term: string, field?: string) => {
    const targetField = field || searchFields[0]; // Default to first search field
    setSearchTerms(prev => ({
      ...prev,
      [targetField]: term
    }));
  }, [searchFields]);

  // Search clear handler
  const onSearchClear = useCallback((field?: string) => {
    if (field) {
      // Clear specific field
      setSearchTerms(prev => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
      setDebouncedSearchTerms(prev => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    } else {
      // Clear all search fields
      setSearchTerms({});
      setDebouncedSearchTerms({});
    }
    
    const params = new URLSearchParams(window.location.search);
    if (field) {
      params.delete(field);
    } else {
      searchFields.forEach(f => params.delete(f));
    }
    
    // Ensure both page_size and page are always included
    if (!params.has('page_size')) {
      params.set('page_size', String(pageSize));
    }
    if (!params.has('page')) {
      params.set('page', String(DEFAULT_PAGE));
    }
    setSearchParams(params);
  }, [setSearchParams, pageSize, searchFields]);

  // Filter change handler
  const onFilterChange = useCallback((key: string, value: string | undefined) => {
    const params = new URLSearchParams(window.location.search);
    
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
  }, [setSearchParams, pageSize]);

  // Clear all filters handler
  const onFiltersClear = useCallback(() => {
    // Keep only page and page_size, remove all filters and search
    const newParams = new URLSearchParams();
    newParams.set('page', '1');
    newParams.set('page_size', String(pageSize));
    
    setSearchParams(newParams);
    setSearchTerms({});
    setDebouncedSearchTerms({});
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

    // Add search parameters
    searchFields.forEach(field => {
      const value = debouncedSearchTerms[field];
      if (value && value.trim()) {
        params[field] = value;
      }
    });

    // Add ordering parameter
    if (ordering) {
      params.ordering = ordering;
    }

    // Add all other search params as filters
    searchParams.forEach((value, key) => {
      if (key !== 'page' && key !== 'page_size' && key !== 'ordering' && !searchFields.includes(key)) {
        params[key] = value;
      }
    });

    return params;
  }, [page, pageSize, debouncedSearchTerms, ordering, searchParams, searchFields]);

  // Helper to get current search term (for backward compatibility)
  const searchTerm = searchTerms[searchFields[0]] || '';
  const debouncedSearchTerm = debouncedSearchTerms[searchFields[0]] || '';

  return {
    
    debouncedSearchTerm,
    
debouncedSearchTerms,
    
    
    

// Helper functions
getFilterValue,
    






onFilterChange,
    
    
    







onFiltersClear,
    
    
    





// Event handlers
onPageChange,
    





onPageSizeChange,
    
    
    





onSearchChange,
    
    
    





onSearchClear,
    
    
    




onSortingChange,
    



// Sorting state
ordering,
    


// Pagination state
page,
    


pageSize,
    


// API query parameters
queryParams,
    


// Search state (for backward compatibility)
searchTerm,
    
// New search state
searchTerms,
  };
}