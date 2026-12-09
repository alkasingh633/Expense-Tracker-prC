import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Wallet, Loader2, Eye, EyeOff } from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const { login, loading } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // Handle login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await login(
        formData.email.trim(),
        formData.password
      );

      toast.success("Login Successful!", {
        duration: 3000,
      });

      navigate("/dashboard");
    } catch (err) {
      const errorMessage =
        typeof err === "string"
          ? err
          : err.message || "Login failed. Please try again.";

      setError(errorMessage);
      toast.error(errorMessage);
    }
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-6 md:p-10">

      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="mb-6 flex flex-col items-center gap-2">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
            <Wallet className="h-7 w-7" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight">
            ExpenseTracker
          </h1>

          <p className="text-sm text-muted-foreground">
            Manage your money. Track your future.
          </p>

        </div>

        {/* Login Card */}
        <Card className="border shadow-xl">

          <CardHeader className="space-y-2">

            <CardTitle className="text-2xl text-center">
              Welcome Back!
            </CardTitle>

            <CardDescription className="text-center">
              Enter your credentials to access your account.
            </CardDescription>

          </CardHeader>

          <CardContent>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <div className="space-y-2">

                <Label htmlFor="email">
                  Email Address
                </Label>

                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />

              </div>

              {/* Password */}
              <div className="space-y-2">

                <div className="flex items-center justify-between">

                  <Label htmlFor="password">
                    Password
                  </Label>

                </div>

                <div className="relative">

                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    className="pr-10"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>

                </div>

              </div>

              {/* Error Message */}
              {error && (
                <div
                  className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {/* Login Button */}
              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >

                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  "Login"
                )}

              </Button>

              {/* Register Link */}
              <div className="text-center text-sm text-muted-foreground">

                Don't have an account?{" "}

                <Link
                  to="/register"
                  className="font-semibold text-primary hover:underline"
                >
                  Create Account
                </Link>

              </div>

            </form>

          </CardContent>

        </Card>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} ExpenseTracker. All rights reserved.
        </p>

      </div>

    </div>
  );
};

export default Login;