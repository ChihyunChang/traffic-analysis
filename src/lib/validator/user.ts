import { z } from 'zod';

// User groups - matching API exactly
export const userGroupsSchema = z.array(z.enum(['admin', 'operator']));
export type UserGroups = z.infer<typeof userGroupsSchema>;

// For backwards compatibility
export const userRoleSchema = z.enum(['admin', 'operator']);
export type UserRole = z.infer<typeof userRoleSchema>;

export const selfSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string(),
  groups: userGroupsSchema.optional(),
  date_joined: z.string().nullish(),
  is_superuser: z.boolean().nullish(),
  is_owner: z.boolean().nullish(),
  is_active: z.boolean().nullish(),
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  expiry_time: z.string().nullish(),
});
export type Self = z.infer<typeof selfSchema>;

// Create user schema
export const createUserSchema = z.object({
  email: z.string()
    .email('Invalid email address')
    .max(100, 'Email must be less than 100 characters'),
  groups: userGroupsSchema,
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      'Password must contain uppercase, lowercase, number and special character'),
  password2: z.string(),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must be less than 50 characters')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens'),
}).refine((data) => data.password === data.password2, {
  message: "Passwords don't match",
  path: ["password2"],
});

export type CreateUserRequest = z.infer<typeof createUserSchema>;

// Update user schema
export const updateUserSchema = z.object({
  groups: userGroupsSchema.optional(),
  is_active: z.boolean().optional(),
});

export type UpdateUserRequest = z.infer<typeof updateUserSchema>;

// User response schema - matching API structure
export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string(),
  groups: userGroupsSchema,
  is_superuser: z.boolean().optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  is_active: z.boolean().optional(),
  date_joined: z.string().optional(),
  is_owner: z.boolean().optional(),
  expiry_time: z.string().nullable().optional(),
});

export type User = z.infer<typeof userSchema>;

// Users list response
export const usersListSchema = z.object({
  count: z.number(),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  results: z.array(userSchema),
});

export type UsersList = z.infer<typeof usersListSchema>;