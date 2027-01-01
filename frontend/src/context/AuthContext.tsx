import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  apiClient,
  registerAuthCallbacks,
  setAccessToken,
} from "../lib/api-client";
import type { ApiResponse, AuthSession, User } from "../types/api";

interface SignupPayload {
  name: string;
  email: string;
  password: string;
  role: "dealer" | "distributor";
  companyName?: string;
  phone?: string;
  region?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (payload: SignupPayload) => Promise<string>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthCallbacks({
      onFailure: clearSession,
      onRefresh: (session) => {
        setAccessToken(session.accessToken);
        setUser(session.user);
      },
    });

    // Silently attempt HTTP-only refresh cookie hydration on startup
    const hydrate = async () => {
      try {
        const { data } = await apiClient.post<ApiResponse<AuthSession>>("/auth/refresh");
        setAccessToken(data.data.accessToken);
        setUser(data.data.user);
      } catch {
        clearSession();
      } finally {
        setIsLoading(false);
      }
    };

    void hydrate();
  }, [clearSession]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const { data } = await apiClient.post<ApiResponse<AuthSession>>("/auth/login", {
      email,
      password,
    });
    setAccessToken(data.data.accessToken);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  const signup = useCallback(async (payload: SignupPayload): Promise<string> => {
    const { data } = await apiClient.post<ApiResponse<{ message: string; user: User }>>(
      "/auth/signup",
      payload
    );
    return data.data.message;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout");
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

