import z from 'zod';

// Task-specific schema for base task types (not recipe-specific)
const baseTaskTypeSchema = z.enum(['traffic_statistics', 'train_detection']);

export const taskStatusSchema = z.enum([
  'pending',
  'queued',
  'running',
  'completed',
  'failed',
  'stopped',
  'cancelled'
]);

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const taskPrioritySchema = z.enum(['low', 'medium', 'high']);

export const taskSchema = z.object({
  completedAt: z.string().optional(),
  createdAt: z.string(),
  description: z.string().optional(),
  duration: z.number().optional(),
  endTime: z.string().optional(),
  error: z.string().optional(),
  id: z.string(),
  localPath: z.string().optional(),
  metrics: z.record(z.any()).optional(),
  name: z.string(),
  priority: taskPrioritySchema.optional().default('medium'),
  progress: z.number().min(0).max(100),
  recipeId: z.string(),
  recipeName: z.string().optional(),
  resultType: baseTaskTypeSchema.optional(),
  resultsCount: z.number().optional(),
  startTime: z.string().optional(),
  startedAt: z.string().optional(),
  status: taskStatusSchema,
  taskType: baseTaskTypeSchema,
  thumbnail: z.string().optional(),
  userId: z.string().optional().default('user-1'),
  userName: z.string().optional(),
  videoId: z.string().optional(),
  videoName: z.string().optional(),
  videoStreamUrl: z.string().optional(),
  videoUrl: z.string().optional()
});

export type Task = z.infer<typeof taskSchema>;

export const tasksListSchema = z.array(taskSchema);
export type TasksListResponse = z.infer<typeof tasksListSchema>;

export interface TaskMetrics {
  objectsCounted?: number;
  detectionRate?: number;
  processingFps?: number;
  totalObjects?: Record<string, number>;
}