import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient,useSuspenseQuery } from '@tanstack/react-query';

import { userService } from '../api';
import { userService as userManagementService } from '../api/user-service';
import type { CreateUserRequest, UpdateUserRequest, UsersList } from '../validator/user';

export const userKeys = {
  all: ['user'] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  list: (params?: { page?: number; size?: number }) => [...userKeys.lists(), params] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  self: () => [...userKeys.all, 'self'] as const,
};

export function useSelf() {
  return useQuery({
    queryFn: ({ signal }) => userService.getSelf({ signal }),
    queryKey: userKeys.self(),
    retry: 1,
  });
}

export function useSuspenseSelf() {
  return useSuspenseQuery({
    queryFn: ({ signal }) => userService.getSelf({ signal }),
    queryKey: userKeys.self(),
    retry: 1,
  });
}

// Get users list with pagination
export function useUsers(params?: { page?: number; size?: number }) {
  return useQuery({
    queryFn: async () => {
      return userManagementService.getUsers({
        page: params?.page?.toString(),
        page_size: params?.size?.toString()
      });
    },
    queryKey: userKeys.list(params),
  });
}

// Get single user details
export function useUserDetails(id: string) {
  return useQuery({
    enabled: !!id,
    queryFn: async () => {
      return userManagementService.getUser(String(id));
    },
    queryKey: userKeys.detail(id),
  });
}

// Create user mutation
export function useCreateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateUserRequest) => userManagementService.createUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      notifications.show({
        color: 'green',
        message: 'User created successfully',
        title: 'Success',
      });
    },
  });
}

// Update user mutation
export function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserRequest }) => 
      userManagementService.updateUser(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      notifications.show({
        color: 'green',
        message: 'User updated successfully',
        title: 'Success',
      });
    },
  });
}

// Toggle user status mutation
export function useToggleUserStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => 
      userManagementService.toggleUserStatus(id, active),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
    },
  });
}

// Delete user mutation
export function useDeleteUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => userManagementService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
    },
  });
}

// Get users with server-side pagination and filters
export function useUsersPaginated(params: Record<string, string>) {
  return useQuery({
    queryFn: async () => {
      const apiResponse = await userManagementService.getUsersPaginated(params);
      
      // Map API response to validator type, ensuring email is always present
      const result: UsersList = {
        count: apiResponse.count,
        next: apiResponse.next,
        previous: apiResponse.previous,
        results: apiResponse.results.map(user => ({
          ...user,
          email: user.email || '', // Ensure email is always a string
          groups: (user.groups || []) as ('admin' | 'operator')[]
        }))
      };
      
      return result;
    },
    queryKey: userKeys.list(params),
  });
}