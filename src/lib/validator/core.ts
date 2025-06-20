import { z } from 'zod';

// CPU information schema (matches API response)
export const CPUInfoSchema = z.object({
  
physical_cores: z.number().positive(),
  
// CPU usage as decimal (0.2 = 20%)
total_cores: z.number().positive(), 
  unit: z.string(),
  used: z.number().nonnegative(),
});

// Memory information schema (matches API response)
export const MemoryInfoSchema = z.object({
  // Memory used in MB
total: z.number().positive(),
  
unit: z.string(), 
  used: z.number().nonnegative(), // Total memory in MB
});

// GPU information schema (matches API response)
export const GPUInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  // GPU memory used in MB
total: z.number().positive(),
  
unit: z.string(), 
  used: z.number().nonnegative(), // Total GPU memory in MB
});

// Complete system information schema
export const SystemInfoSchema = z.object({
  cpu: CPUInfoSchema,
  gpu: z.array(GPUInfoSchema),
  memory: MemoryInfoSchema, // GPU is an array
  timestamp: z.string().datetime().optional(), // When the data was collected
});

// Type exports
export type CPUInfo = z.infer<typeof CPUInfoSchema>;
export type MemoryInfo = z.infer<typeof MemoryInfoSchema>;
export type GPUInfo = z.infer<typeof GPUInfoSchema>;
export type SystemInfo = z.infer<typeof SystemInfoSchema>;

// API response schema for the system info endpoint
export const SystemInfoResponseSchema = z.object({
  cpu: CPUInfoSchema,
  gpu: z.array(GPUInfoSchema),
  memory: MemoryInfoSchema,
  timestamp: z.string().optional(),
});

export type SystemInfoResponse = z.infer<typeof SystemInfoResponseSchema>;