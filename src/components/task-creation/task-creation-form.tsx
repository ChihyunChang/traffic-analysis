import type { Task } from "@/lib/validator/task";

import { TaskForm } from "./task-form";

interface TaskCreationFormProps {
  editTask?: Task;
  preSelectedRecipeId?: string;
}

export function TaskCreationForm({ editTask, preSelectedRecipeId }: TaskCreationFormProps) {
  if (editTask) {
    return <TaskForm mode="edit" task={editTask} />;
  }
  
  return <TaskForm mode="create" preSelectedRecipeId={preSelectedRecipeId} />;
}