import { z } from 'zod';

// Create license schema (for form validation, not including file)
export const createLicenseSchema = z.object({
  is_default: z.boolean().default(false),
  name: z.string()
    .min(1, 'License name is required')
    .max(100, 'License name must be less than 100 characters'),
});

export type CreateLicenseRequest = z.infer<typeof createLicenseSchema>;

// Update license schema
export const updateLicenseSchema = z.object({
  is_default: z.boolean().optional(),
  name: z.string()
    .min(1, 'License name is required')
    .max(100, 'License name must be less than 100 characters')
    .optional(),
});

export type UpdateLicenseRequest = z.infer<typeof updateLicenseSchema>;

// License response schema matching real API
export const licenseSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().optional(),
  stored_filename: z.string(),
  is_default: z.boolean(),
  created_time: z.string(),
  updated_time: z.string(),
  created_user: z.object({
    id: z.string(),
    username: z.string(),
  }),
  // Support legacy fields for mock data compatibility
  expires_at: z.string().nullable().optional(),
  file_name: z.string().optional(),
  file_size: z.number().optional(),
  status: z.enum(['active', 'expired', 'invalid']).optional(),
  uploaded_at: z.string().optional(),
  uploaded_by: z.string().optional(),
}).transform((data) => ({
  // Map to our expected interface for backward compatibility
  id: data.id,
  name: data.name,
  description: data.description,
  file_name: data.stored_filename || data.file_name || '',
  file_size: data.file_size || 0,
  is_default: data.is_default,
  status: data.status || (data.expires_at && new Date(data.expires_at) < new Date() ? 'expired' : 'active') as 'active' | 'expired' | 'invalid',
  uploaded_at: data.created_time || data.uploaded_at || '',
  uploaded_by: data.created_user?.username || data.uploaded_by || '',
  // Keep original fields for new functionality
  expires_at: data.expires_at,
  stored_filename: data.stored_filename,
  created_time: data.created_time,
  updated_time: data.updated_time,
  created_user: data.created_user,
}));

export type License = z.infer<typeof licenseSchema>;

// License list response
export const licensesListSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(licenseSchema),
});

export type LicensesList = z.infer<typeof licensesListSchema>;