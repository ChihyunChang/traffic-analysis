import { Button } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icons } from '@/components/icons';
import { LicenseCreateDialog, LicenseEditDialog } from '@/components/license';
import { PageLayout } from '@/components/page-layout/page-layout';
import { usePagination } from '@/hooks/use-pagination';
import { usePageTableHeight } from '@/lib/hooks';
import { useLicensesPaginated } from '@/lib/queries/license';
import { Can } from '@/lib/rbac';
import type { License as ValidatorLicense } from '@/lib/validator/license';
import type { UILicense } from '@/types/api';

import { LicensesTablePaginated } from './licenses-table-paginated';

// Map UILicense to ValidatorLicense format (now they have the same structure)
function mapUILicenseToValidatorLicense(uiLicense: UILicense): ValidatorLicense {
  return {
    created_time: uiLicense.created_time,
    created_user: uiLicense.created_user || { id: '', username: 'unknown' },
    description: uiLicense.description || '',
    id: uiLicense.id,
    is_default: uiLicense.is_default,
    name: uiLicense.name,
    stored_filename: uiLicense.stored_filename,
    updated_time: uiLicense.updated_time,
  };
}

export function LicensesPagePaginated() {
  const { t } = useTranslation(['licenses', 'common']);
  const { tableHeight } = usePageTableHeight();
  const [opened, { open, close }] = useDisclosure(false);
  const [editingLicense, setEditingLicense] = useState<UILicense | null>(null);
  
  // Use pagination hook with license-specific search fields
  const {
    page,
    pageSize,
    debouncedSearchTerm,
    ordering,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    onSortingChange,
    onFilterChange,
    getFilterValue,
    queryParams,
  } = usePagination(10, ['name']); // Licenses use 'name' field for search

  // Use paginated licenses query
  const { data: licensesData, isLoading, refetch } = useLicensesPaginated(queryParams);
  
  // Map the response to UILicense format (now UILicense matches API License structure)
  const licenses: UILicense[] = licensesData?.results.map(license => {
    return {
      created_time: license.created_time,
      created_user: license.created_user || { id: '', username: 'unknown' },
      description: license.description || '',
      id: license.id,
      is_default: license.is_default,
      name: license.name,
      stored_filename: license.stored_filename,
      updated_time: license.updated_time,
    } as UILicense;
  }) || [];

  // Default empty data if loading
  const paginatedData = {
    count: licensesData?.count || 0,
    next: licensesData?.next || null,
    previous: licensesData?.previous || null,
    results: licenses,
  };

  const handleEditLicense = (license: UILicense) => {
    setEditingLicense(license);
  };

  return (
    <>
      <PageLayout
        title={t('licenses:page.title')}
        description={t('licenses:page.description')}
        actions={
          <Can perform="create" on="licenses" yes={
            <Button leftSection={<Icons.Plus size={16} />} onClick={open} color="blue">
              {t('licenses:actions.uploadLicense')}
            </Button>
          } />
        }
      >
        {/* Licenses Table with Server-side Pagination */}
        <LicensesTablePaginated
          data={paginatedData}
          isLoading={isLoading}
          onEdit={handleEditLicense}
          height={tableHeight}
          currentPage={page}
          pageSize={pageSize}
          searchTerm={debouncedSearchTerm}
          ordering={ordering}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          onSearchChange={onSearchChange}
          onSearchClear={onSearchClear}
          onSortingChange={onSortingChange}
          onFilterChange={onFilterChange}
          getFilterValue={getFilterValue}
        />
      </PageLayout>

      <LicenseCreateDialog 
        opened={opened} 
        onClose={() => {
          close();
          refetch(); // Refresh data after create
        }} 
      />

      {editingLicense && (
        <LicenseEditDialog
          license={mapUILicenseToValidatorLicense(editingLicense)}
          opened={!!editingLicense}
          onClose={() => {
            setEditingLicense(null);
            refetch(); // Refresh data after edit
          }}
          onSuccess={() => {
            setEditingLicense(null);
            refetch(); // Refresh data after success
          }}
        />
      )}
    </>
  );
}