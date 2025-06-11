import type { User, UsersList } from '../../lib/validator/user';

// Mock users data
export const MOCK_USERS: User[] = [
  {
    date_joined: "2024-01-15T08:00:00Z",
    email: "admin@winedge.com",
    groups: ["admin"],
    id: "1",
    is_active: true,
    username: "admin",
  },
  {
    date_joined: "2024-02-10T10:00:00Z",
    email: "john.operator@winedge.com",
    groups: ["operator"],
    id: "2",
    is_active: true,
    username: "john.operator",
  },
  {
    date_joined: "2024-02-15T11:30:00Z",
    email: "jane.smith@winedge.com",
    groups: ["operator"],
    id: "3",
    is_active: true,
    username: "jane.smith",
  },
  {
    date_joined: "2024-03-01T09:00:00Z",
    email: "robert.williams@winedge.com",
    groups: ["operator"],
    id: "4",
    is_active: false,
    username: "robert.williams",
  },
  {
    date_joined: "2024-03-12T14:20:00Z",
    email: "emily.johnson@winedge.com",
    groups: ["operator"],
    id: "5",
    is_active: true,
    username: "emily.johnson",
  },
  {
    date_joined: "2024-03-20T13:45:00Z",
    email: "michael.brown@winedge.com",
    groups: ["admin"],
    id: "6",
    is_active: false,
    username: "michael.brown",
  },
  {
    date_joined: "2024-04-05T10:15:00Z",
    email: "sarah.davis@winedge.com",
    groups: ["operator"],
    id: "7",
    is_active: true,
    username: "sarah.davis",
  },
  {
    date_joined: "2024-04-18T16:30:00Z",
    email: "david.wilson@winedge.com",
    groups: ["operator"],
    id: "8",
    is_active: true,
    username: "david.wilson",
  },
  {
    date_joined: "2024-05-02T08:45:00Z",
    email: "lisa.anderson@winedge.com",
    groups: ["operator"],
    id: "9",
    is_active: true,
    username: "lisa.anderson",
  },
  {
    date_joined: "2024-05-15T12:00:00Z",
    email: "james.taylor@winedge.com",
    groups: ["admin"],
    id: "10",
    is_active: true,
    username: "james.taylor",
  },
  {
    date_joined: "2024-05-20T09:30:00Z",
    email: "patricia.martin@winedge.com",
    groups: ["operator"],
    id: "11",
    is_active: true,
    username: "patricia.martin",
  },
  {
    date_joined: "2024-06-01T14:00:00Z",
    email: "christopher.garcia@winedge.com",
    groups: ["operator"],
    id: "12",
    is_active: true,
    username: "christopher.garcia",
  },
  {
    date_joined: "2024-06-10T11:45:00Z",
    email: "linda.martinez@winedge.com",
    groups: ["admin"],
    id: "13",
    is_active: false,
    username: "linda.martinez",
  },
  {
    date_joined: "2024-06-15T08:20:00Z",
    email: "daniel.rodriguez@winedge.com",
    groups: ["operator"],
    id: "14",
    is_active: true,
    username: "daniel.rodriguez",
  },
  {
    date_joined: "2024-06-25T13:10:00Z",
    email: "nancy.lewis@winedge.com",
    groups: ["operator"],
    id: "15",
    is_active: true,
    username: "nancy.lewis",
  },
  {
    date_joined: "2024-07-05T10:30:00Z",
    email: "matthew.lee@winedge.com",
    groups: ["operator"],
    id: "16",
    is_active: true,
    username: "matthew.lee",
  },
  {
    date_joined: "2024-07-12T15:45:00Z",
    email: "karen.walker@winedge.com",
    groups: ["admin"],
    id: "17",
    is_active: true,
    username: "karen.walker",
  },
  {
    date_joined: "2024-07-20T09:00:00Z",
    email: "paul.hall@winedge.com",
    groups: ["operator"],
    id: "18",
    is_active: false,
    username: "paul.hall",
  },
  {
    date_joined: "2024-07-28T12:20:00Z",
    email: "betty.allen@winedge.com",
    groups: ["operator"],
    id: "19",
    is_active: true,
    username: "betty.allen",
  },
  {
    date_joined: "2024-08-05T14:30:00Z",
    email: "kevin.young@winedge.com",
    groups: ["operator"],
    id: "20",
    is_active: true,
    username: "kevin.young",
  },
  {
    date_joined: "2024-08-10T08:45:00Z",
    email: "sandra.hernandez@winedge.com",
    groups: ["admin"],
    id: "21",
    is_active: true,
    username: "sandra.hernandez",
  },
  {
    date_joined: "2024-08-18T11:00:00Z",
    email: "brian.king@winedge.com",
    groups: ["operator"],
    id: "22",
    is_active: true,
    username: "brian.king",
  },
  {
    date_joined: "2024-08-25T16:15:00Z",
    email: "donna.wright@winedge.com",
    groups: ["operator"],
    id: "23",
    is_active: false,
    username: "donna.wright",
  },
  {
    date_joined: "2024-09-02T10:00:00Z",
    email: "george.lopez@winedge.com",
    groups: ["operator"],
    id: "24",
    is_active: true,
    username: "george.lopez",
  },
  {
    date_joined: "2024-09-10T13:30:00Z",
    email: "carol.hill@winedge.com",
    groups: ["admin"],
    id: "25",
    is_active: true,
    username: "carol.hill",
  },
];

// Helper function to get paginated users
export function getMockUsers(page: number = 1, size: number = 10): UsersList {
  const startIndex = (page - 1) * size;
  const endIndex = startIndex + size;
  const paginatedUsers = MOCK_USERS.slice(startIndex, endIndex);
  
  return {
    count: MOCK_USERS.length,
    next: endIndex < MOCK_USERS.length ? `/api/v1/user?page=${page + 1}&size=${size}` : null,
    previous: page > 1 ? `/api/v1/user?page=${page - 1}&size=${size}` : null,
    results: paginatedUsers,
  };
}

// Helper function to get a single user
export function getMockUser(id: string): User | undefined {
  return MOCK_USERS.find(user => user.id === id);
}

// Helper function to create a new user
export function createMockUser(data: Partial<User> & { username: string; email: string; groups: ("admin" | "operator")[] }): User {
  const newUser: User = {
    date_joined: new Date().toISOString(),
    email: data.email,
    groups: data.groups,
    id: String(Math.max(...MOCK_USERS.map(u => parseInt(u.id))) + 1),
    is_active: true,
    username: data.username,
  };
  
  MOCK_USERS.push(newUser);
  return newUser;
}

// Helper function to update a user
export function updateMockUser(id: string, data: Partial<User>): User | undefined {
  const userIndex = MOCK_USERS.findIndex(u => u.id === id);
  if (userIndex === -1) return undefined;
  
  MOCK_USERS[userIndex] = {
    ...MOCK_USERS[userIndex],
    ...data,
  };
  
  return MOCK_USERS[userIndex];
}

// Helper function to delete a user
export function deleteMockUser(id: string): boolean {
  const userIndex = MOCK_USERS.findIndex(u => u.id === id);
  if (userIndex === -1) return false;
  
  MOCK_USERS.splice(userIndex, 1);
  return true;
}