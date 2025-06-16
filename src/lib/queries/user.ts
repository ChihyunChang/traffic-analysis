import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient,useSuspenseQuery } from '@tanstack/react-query';

import { userService } from '../api';
import { userService as userManagementService } from '../api/user-service';
import { USE_MOCK_DATA } from '../config/mock-data';
import type { CreateUserRequest, UpdateUserRequest, User, UsersList } from '../validator/user';

// Mock data generation based on validator schema
const generateMockUsers = (): User[] => {
  const groups: Array<('admin' | 'operator')[]> = [['admin'], ['operator'], ['admin', 'operator']];
  const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily', 'James', 'Emma', 'Robert', 'Lisa'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor', 'Anderson'];
  
  return Array.from({ length: 25 }, (_, i) => {
    const firstName = firstNames[i % firstNames.length];
    const lastName = lastNames[Math.floor(i / firstNames.length) % lastNames.length];
    const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
    const userGroups = groups[i % 3];
    const is_active = i === 0 || Math.random() > 0.2; // 80% active, but first user always active
    
    const createdDate = new Date();
    createdDate.setDate(createdDate.getDate() - Math.floor(Math.random() * 365));
    
    const updatedDate = new Date(createdDate);
    updatedDate.setDate(updatedDate.getDate() + Math.floor(Math.random() * 30));
    
    const lastLoginDate = is_active ? new Date() : null;
    if (lastLoginDate) {
      lastLoginDate.setHours(lastLoginDate.getHours() - Math.floor(Math.random() * 720)); // Random within last 30 days
    }
    
    return {
      date_joined: createdDate.toISOString(),
      email: `${username}@winedge.com`,
      // First user is owner
expiry_time: null,
      
first_name: firstName,
      
groups: userGroups,
      
id: String(i + 1),
      
is_active,
      
is_owner: i === 0,
      
is_superuser: userGroups.includes('admin'),
      
last_name: lastName, 
      username,
    };
  });
};

// Create a persistent mock data store
const mockUsers = generateMockUsers();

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
export function useUsers(params?: { page?: number; size?: number }, useMockData = USE_MOCK_DATA.users) {
  return useQuery({
    queryFn: async () => {
      if (useMockData) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const page = params?.page || 1;
        const size = params?.size || 10;
        const start = (page - 1) * size;
        const end = start + size;
        
        const paginatedUsers = mockUsers.slice(start, end);
        
        const result: UsersList = {
          count: mockUsers.length,
          next: end < mockUsers.length ? `/api/v1/user?page=${page + 1}&size=${size}` : null,
          previous: page > 1 ? `/api/v1/user?page=${page - 1}&size=${size}` : null,
          results: paginatedUsers,
        };
        
        return result;
      }
      
      return userManagementService.getUsers({
        page: params?.page?.toString(),
        page_size: params?.size?.toString()
      });
    },
    queryKey: userKeys.list(params),
  });
}

// Get single user details
export function useUserDetails(id: string, useMockData = USE_MOCK_DATA.users) {
  return useQuery({
    enabled: !!id,
    queryFn: async () => {
      if (useMockData) {
        await new Promise(resolve => setTimeout(resolve, 500));
        const user = mockUsers.find(u => u.id === id);
        if (!user) throw new Error('User not found');
        return user;
      }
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
export function useUsersPaginated(params: Record<string, string>, useMockData = USE_MOCK_DATA.users) {
  return useQuery({
    queryFn: async () => {
      if (useMockData) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const page = parseInt(params.page || '1', 10);
        const size = parseInt(params.page_size || '10', 10);
        
        // Apply filters to mock data
        let filteredUsers = [...mockUsers];
        
        // Filter by search term (name or email)
        if (params.name) {
          const searchLower = params.name.toLowerCase();
          filteredUsers = filteredUsers.filter(user => 
            user.username.toLowerCase().includes(searchLower) ||
            user.email.toLowerCase().includes(searchLower) ||
            (user.first_name && user.first_name.toLowerCase().includes(searchLower)) ||
            (user.last_name && user.last_name.toLowerCase().includes(searchLower))
          );
        }
        
        
        // Calculate pagination
        const start = (page - 1) * size;
        const end = start + size;
        const paginatedUsers = filteredUsers.slice(start, end);
        
        const result: UsersList = {
          count: filteredUsers.length,
          next: end < filteredUsers.length ? `/api/v1/user?page=${page + 1}&size=${size}` : null,
          previous: page > 1 ? `/api/v1/user?page=${page - 1}&size=${size}` : null,
          results: paginatedUsers,
        };
        
        return result;
      }
      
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