import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";

import {
  MOCK_CREDENTIALS,
  MOCK_USER,
  MOCK_USERS,
  USE_MOCK_API,
} from "./config/mock-config";
import type { LoginPayload } from "./validator/auth";
import { loginResponseSchema } from "./validator/auth";
import { selfSchema } from "./validator/user";

export function createPrivateClient() {
  const client = axios.create();

  client.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }

    return config;
  });

  return client;
}

export const clients = {
  v1: {
    private: (() => {
      const client = createPrivateClient();
      client.defaults.baseURL = "/api/v1";
      return client;
    })(),
    public: axios.create({
      baseURL: "/api/v1",
    }),
  },
};

export const authService = {
  async login(body: LoginPayload, config?: AxiosRequestConfig<unknown>) {
    if (USE_MOCK_API) {
      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Check if credentials match any mock credentials
      const validCredentials = MOCK_CREDENTIALS.find(
        (cred) => cred.email === body.email && cred.password === body.password
      );

      if (!validCredentials) {
        throw new axios.AxiosError(
          "Invalid email or password",
          "ERR_BAD_REQUEST",
          undefined,
          undefined,
          {
            config: config as AxiosRequestConfig,
            data: { message: "Invalid email or password" },
            headers: {},
            status: 401,
            statusText: "Unauthorized",
          } as AxiosResponse
        );
      }

      // Generate mock token and store the user info
      const token = `mock_token_${Date.now()}_${Math.random().toString(36).substring(2)}`;
      
      // Store which user logged in for getSelf to return correct user
      localStorage.setItem("mockUserId", validCredentials.user.id);

      return loginResponseSchema.parse({ token });
    }

    const { data } = await clients.v1.public.post("/auth/login", body, config);
    return loginResponseSchema.parse(data);
  },
  async logout(config?: AxiosRequestConfig<unknown>) {
    if (USE_MOCK_API) {
      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 300));
      // Clear mock user info
      localStorage.removeItem("mockUserId");
      return;
    }

    await clients.v1.private.post("/auth/logout", undefined, config);
    return;
  },
};

export const userService = {
  async getSelf(config?: AxiosRequestConfig<unknown>) {
    if (USE_MOCK_API) {
      // Check if user is authenticated (has token)
      const token = localStorage.getItem("token");
      if (!token) {
        throw new axios.AxiosError(
          "Unauthorized",
          "ERR_UNAUTHORIZED",
          undefined,
          undefined,
          {
            config: config as AxiosRequestConfig,
            data: { message: "Unauthorized" },
            headers: {},
            status: 401,
            statusText: "Unauthorized",
          } as AxiosResponse
        );
      }

      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Get the logged in user based on stored ID
      const mockUserId = localStorage.getItem("mockUserId");
      const mockUser = mockUserId 
        ? Object.values(MOCK_USERS).find(user => user.id === mockUserId) || MOCK_USER
        : MOCK_USER;

      return selfSchema.parse(mockUser);
    }

    const { data } = await clients.v1.private.get("/users/self", config);
    return selfSchema.parse(data);
  },
};

// Export services from their modules
export { modelService } from "./api/model-service";
export { settingsService } from "./api/settings-service";
export { userService as userManagementService } from "./api/user-service";
export { taskService } from "./api/task-service";
export { licenseService } from "./api/license-service";
export { recipeService } from "./api/recipe-service";

// Export ApiError and api from the api module
export { ApiError, api } from "./api/index";
