import { z } from 'zod';

// Create license schema (for form validation, not including file)
export const createLicenseFormSchema = z.object({
  description: z.string().optional().nullable().transform(val => val || ''),
  file: z.instanceof(File).optional(),
  is_default: z.boolean().default(false),
  name: z.string()
    .min(1, 'License name is required')
    .max(100, 'License name must be less than 100 characters'),
});

// Create license schema for API request validation
export const createLicenseSchema = z.object({
  description: z.string().optional().nullable().transform(val => val || ''),
  file: z.instanceof(File),
  is_default: z.boolean().default(false),
  name: z.string()
    .min(1, 'License name is required')
    .max(100, 'License name must be less than 100 characters'),
});

export type CreateLicenseFormData = z.infer<typeof createLicenseFormSchema>;
export type CreateLicenseRequest = z.infer<typeof createLicenseSchema>;

// Update license schema
export const updateLicenseSchema = z.object({
  description: z.string().optional().nullable().transform(val => val || ''),
  is_default: z.boolean().optional(),
  name: z.string()
    .min(1, 'License name is required')
    .max(100, 'License name must be less than 100 characters')
    .optional(),
});

export type UpdateLicenseRequest = z.infer<typeof updateLicenseSchema>;

// License response schema matching OpenAPI specification
export const licenseSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable().transform(val => val || ''),
  stored_filename: z.string(),
  is_default: z.boolean(),
  created_time: z.string(),
  updated_time: z.string(),
  created_user: z.union([
    z.object({
      id: z.string(),
      username: z.string(),
    }),
    z.string().transform((id) => ({
      id: id,
      username: 'unknown',
    })),
  ]),
});

export type License = z.infer<typeof licenseSchema>;

// License list response
export const licensesListSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(licenseSchema),
});

export type LicensesList = z.infer<typeof licensesListSchema>;