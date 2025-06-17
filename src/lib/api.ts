import axios, { type AxiosRequestConfig } from "axios";

import type { LoginRequest, LoginResponse } from "../types/api";
import type { Self } from "./validator/user";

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
  async login(body: LoginRequest, config?: AxiosRequestConfig<unknown>): Promise<LoginResponse> {
    const { data } = await clients.v1.public.post<LoginResponse>("/auth/login", body, config);
    return data;
  },
  async logout(config?: AxiosRequestConfig<unknown>) {
    await clients.v1.private.post("/auth/logout", undefined, config);
    return;
  },
};

export const userService = {
  async getSelf(config?: AxiosRequestConfig<unknown>): Promise<Self> {
    const { data } = await clients.v1.private.get<Self>("/users/self", config);
    return data;
  },
};

// Export services from their modules
export { licenseService } from "./api/license-service";
export { modelService } from "./api/model-service";
export { recipeService } from "./api/recipe-service";
export { taskService } from "./api/task-service";
export { userService as userManagementService } from "./api/user-service";

// Export ApiError and api from the api module
export { api,ApiError } from "./api/index";
