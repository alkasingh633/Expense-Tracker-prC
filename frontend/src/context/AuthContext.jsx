import {
  createContext,
  useContext,
  useState,
} from "react";

import API from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("token") || null;
  });

  const [loading, setLoading] = useState(false);

  // Save user and token after successful authentication
  const saveAuthData = (data) => {
    const authToken = data.token || data.data?.token;
    const authUser = data.user || data.data?.user;

    if (!authToken) {
      throw new Error("Authentication token was not received.");
    }

    localStorage.setItem("token", authToken);
    setToken(authToken);

    if (authUser) {
      localStorage.setItem("user", JSON.stringify(authUser));
      setUser(authUser);
    }
  };

  // Register new user
  const register = async (formData) => {
    setLoading(true);

    try {
      const { confirmPassword, ...userData } = formData;

      const response = await API.post(
        "/auth/register",
        userData
      );

      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Login existing user
  const login = async (email, password) => {
    setLoading(true);

    try {
      const response = await API.post("/auth/login", {
        email,
        password,
      });

      saveAuthData(response.data);

      return response.data;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Logout user
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        register,
        login,
        logout,
        isAuthenticated: Boolean(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
};