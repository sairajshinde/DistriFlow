import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiResponse, AuthSession } from "../types/api";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

let accessToken: string | null = null;
let onAuthFailure: (() => void) | null = null;
let onTokenRefreshed: ((session: AuthSession) => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function registerAuthCallbacks(callbacks: {
  onFailure: () => void;
  onRefresh: (session: AuthSession) => void;
}): void {
  onAuthFailure = callbacks.onFailure;
  onTokenRefreshed = callbacks.onRefresh;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Separate axios instance for refresh so interceptors never recurse
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null): void {
  for (const waiter of pendingQueue) {
    if (error || !token) {
      waiter.reject(error);
    } else {
      waiter.resolve(token);
    }
  }
  pendingQueue = [];
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as RetriableConfig | undefined;
    const url = originalRequest?.url ?? "";

    const shouldSkipRefresh =
      !originalRequest ||
      originalRequest._retry ||
      error.response?.status !== 401 ||
      url.includes("/auth/login") ||
      url.includes("/auth/signup") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout");

    if (shouldSkipRefresh) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({
          resolve: (newToken: string) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            resolve(apiClient(originalRequest));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { data } = await refreshClient.post<ApiResponse<AuthSession>>("/auth/refresh");
      const session = data.data;
      setAccessToken(session.accessToken);
      onTokenRefreshed?.(session);
      processQueue(null, session.accessToken);
      originalRequest.headers.Authorization = `Bearer ${session.accessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      setAccessToken(null);
      processQueue(refreshError, null);
      onAuthFailure?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export function extractErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; details?: Record<string, string[]> }
      | undefined;
    if (data?.details && typeof data.details === "object") {
      const firstFieldErr = Object.entries(data.details).find(([, msgs]) => msgs?.length);
      if (firstFieldErr) {
        return `${firstFieldErr[0]}: ${firstFieldErr[1][0]}`;
      }
    }
    if (data?.message) return data.message;
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

