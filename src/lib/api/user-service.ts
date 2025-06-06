import type { 
  CreateUserRequest, 
  UpdateUserRequest, 
  User, 
  UsersList 
} from '../validator/user';
import { 
  createUserSchema, 
  updateUserSchema, 
  userSchema, 
  usersListSchema 
} from '../validator/user';
import { api } from './index';

export const userService = {
  
  // Change user groups
changeUserGroups: async (id: string, groups: UpdateUserRequest['groups']): Promise<User> => {
    return userService.updateUser(id, { groups });
  },

  
  


// Create a new user
createUser: async (data: CreateUserRequest): Promise<User> => {
    const validatedData = createUserSchema.parse(data);
    const response = await api.post('/users', validatedData);
    return userSchema.parse(response.data);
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
    const response = await api.get('/users');
    const users = Array.isArray(response.data) ? response.data : response.data.results || [];
    const user = users.find((u: any) => u.id === id);
    if (!user) {
      throw new Error('User not found');
    }
    return userSchema.parse(user);
  },

  
  

// Get all users
getUsers: async (params?: { page?: number; size?: number | 'all' }): Promise<UsersList> => {
    const response = await api.get('/users', { params });
    // Handle both array response and paginated response
    if (Array.isArray(response.data)) {
      // If API returns array directly, wrap it in our expected format
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data.map((user: any) => userSchema.parse(user))
      };
    }
    return usersListSchema.parse(response.data);
  },

  
  

// Toggle user active status
toggleUserStatus: async (id: string, active: boolean): Promise<User> => {
    return userService.updateUser(id, { is_active: active });
  },

  
  
// Update a user
updateUser: async (id: string, data: UpdateUserRequest): Promise<User> => {
    const validatedData = updateUserSchema.parse(data);
    const response = await api.patch(`/users/${id}`, validatedData);
    return userSchema.parse(response.data);
  },
};