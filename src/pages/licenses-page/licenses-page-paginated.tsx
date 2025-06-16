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

// Map UILicense to ValidatorLicense format
function mapUILicenseToValidatorLicense(uiLicense: UILicense): ValidatorLicense {
  return {
    created_time: uiLicense.created_time || '',
    created_user: uiLicense.created_user || { id: '', username: 'unknown' },
    description: uiLicense.description,
    expires_at: uiLicense.expires_at,
    file_name: uiLicense.file_name || uiLicense.stored_filename || '',
    file_size: uiLicense.file_size || 0,
    id: uiLicense.id,
    is_default: uiLicense.is_default,
    name: uiLicense.name,
    status: uiLicense.status || 'active',
    stored_filename: uiLicense.stored_filename || '',
    updated_time: uiLicense.updated_time || '',
    uploaded_at: uiLicense.uploaded_at || uiLicense.created_time,
    uploaded_by: uiLicense.uploaded_by || uiLicense.created_user?.username || 'unknown',
  };
}

export function LicensesPagePaginated() {
  const { t } = useTranslation(['licenses', 'common']);
  const { tableHeight } = usePageTableHeight();
  const [opened, { open, close }] = useDisclosure(false);
  const [editingLicense, setEditingLicense] = useState<UILicense | null>(null);
  
  // Use pagination hook
  const {
    page,
    pageSize,
    searchTerm,
    onPageChange,
    onPageSizeChange,
    onSearchChange,
    onSearchClear,
    queryParams,
  } = usePagination();

  // Use paginated licenses query
  const { data: licensesData, isLoading, refetch } = useLicensesPaginated(queryParams);
  
  // Map the response to UILicense format
  const licenses: UILicense[] = licensesData?.results.map(license => {
    // Check if it's already in UILicense format (from mock)
    if ('file_name' in license && 'uploaded_at' in license) {
      return license as unknown as UILicense;
    }
    
    // Otherwise map from API License format
    const apiLicense = license as {
      id: number;
      name: string;
      description?: string;
      stored_filename?: string;
      is_default: boolean;
      created_time: string;
      updated_time: string;
      created_user?: { username: string };
      expires_at?: string | null;
    };
    return {
      created_time: apiLicense.created_time,
      created_user: apiLicense.created_user,
      description: apiLicense.description || '',
      expires_at: apiLicense.expires_at || null,
      file_name: apiLicense.stored_filename || '',
      file_size: 0,
      id: apiLicense.id,
      is_default: apiLicense.is_default,
      name: apiLicense.name,
      // UI specific fields
      status: (apiLicense.expires_at && new Date(apiLicense.expires_at) < new Date() ? 'expired' : 'active') as 'active' | 'expired' | 'invalid',
      stored_filename: apiLicense.stored_filename || '',
      updated_time: apiLicense.updated_time,
      uploaded_at: apiLicense.created_time,
      uploaded_by: apiLicense.created_user?.username || 'unknown'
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
          searchTerm={searchTerm}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          onSearchChange={onSearchChange}
          onSearchClear={onSearchClear}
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