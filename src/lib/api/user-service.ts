import type { 
  CreateUserRequest, 
  UpdateUserRequest, 
  User, 
  UsersResponse 
} from '../../types/api';
import { api } from './index';

export const userService = {
  
  // Change user groups
  changeUserGroups: async (id: string, groups: string[]): Promise<User> => {
    return userService.updateUser(id, { groups });
  },

  // Create a new user
  createUser: async (data: CreateUserRequest): Promise<User> => {
    const response = await api.post<User>('/users', data);
    return response.data;
  },

  // Delete a user
  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  // Get a single user by ID - Note: API doesn't have this endpoint
  // You might need to fetch from the users list instead
  getUser: async (id: string): Promise<User> => {
    // Since there's no GET /users/{id} endpoint, we'll need to get from the list
    // This is not ideal for performance, but matches the API
    const response = await api.get<UsersResponse>('/users', { 
      params: { page_size: 'all' } 
    });
    const user = response.data.results.find(u => u.id === id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  },

  // Get all users
  getUsers: async (params?: { page?: string; page_size?: string }): Promise<UsersResponse> => {
    const response = await api.get<UsersResponse>('/users', { params });
    return response.data;
  },

  // Get users with pagination and search
  getUsersPaginated: async (params?: { 
    page?: string; 
    page_size?: string;
    username?: string;
    email?: string;
    group?: string;
    ordering?: string;
  }): Promise<UsersResponse> => {
    const response = await api.get<UsersResponse>('/users', { params });
    return response.data;
  },

  // Toggle user active status
  toggleUserStatus: async (id: string, active: boolean): Promise<User> => {
    return userService.updateUser(id, { is_active: active });
  },

  // Update a user
  updateUser: async (id: string, data: UpdateUserRequest): Promise<User> => {
    const response = await api.patch<User>(`/users/${id}`, data);
    return response.data;
  },
};