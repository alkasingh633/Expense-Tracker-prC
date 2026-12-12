import axios, { type AxiosError } from "axios";
import { toast } from "sonner";

export const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let sessionRedirecting = false;
API.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    if (
      error.response?.status === 401 &&
      !sessionRedirecting &&
      window.location.pathname !== "/login"
    ) {
      sessionRedirecting = true;
      localStorage.removeItem("user");
      toast.error("Your session has expired. Please sign in again.");
      window.location.assign(
        `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`,
      );
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong",
) {
  if (axios.isAxiosError<{ message?: string }>(error))
    return error.response?.data?.message || fallback;
  return error instanceof Error ? error.message : fallback;
}

export default API;
