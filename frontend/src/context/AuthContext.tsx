import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import API, { getErrorMessage } from "../services/api";
import type { User } from "../types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  register: (formData: Record<string, string>) => Promise<unknown>;
  login: (email: string, password: string, remember: boolean) => Promise<unknown>;
  logout: () => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): User | null {
  try {
    const saved = localStorage.getItem("user");
    return saved ? (JSON.parse(saved) as User) : null;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    API.get<{ user: User }>("/auth/profile")
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem("user", JSON.stringify(data.user));
      })
      .catch(() => {
        setUser(null);
        localStorage.removeItem("user");
      })
      .finally(() => setVerified(true));
  }, []);

  const register = async (formData: Record<string, string>) => {
    setLoading(true);
    try {
      const { confirmPassword: _confirmPassword, ...userData } = formData;
      const { data } = await API.post("/auth/register", userData);
      setUser(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Registration failed"), {
        cause: error,
      });
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string, remember: boolean) => {
    setLoading(true);
    try {
      const { data } = await API.post("/auth/login", { email, password, remember });
      setUser(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Login failed"), { cause: error });
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    void API.post("/auth/logout");
    setUser(null);
    localStorage.removeItem("user");
  };

  const value = useMemo(
    () => ({
      user,
      loading: loading || !verified,
      isAuthenticated: Boolean(user && verified),
      register,
      login,
      logout,
    }),
    [user, loading, verified],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
