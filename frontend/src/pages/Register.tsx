import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Wallet } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { usePageTitle } from "@/hooks/use-page-title";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { getPreferences } from "@/lib/preferences";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(100),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(6, "Use at least 6 characters"),
    confirmPassword: z.string(),
    remember: z.boolean(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
type Values = z.infer<typeof schema>;
export default function Register() {
  usePageTitle("Create account");
  const navigate = useNavigate();
  const { register, loading, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      remember: true,
    },
  });
  const defaultPage =
    getPreferences().defaultPage === "transactions"
      ? "/transactions"
      : "/dashboard";
  if (isAuthenticated) return <Navigate to={defaultPage} replace />;
  const submit = form.handleSubmit(async ({ name, email, password }) => {
    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      navigate(defaultPage, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration failed");
    }
  });
  return (
    <main className="bg-muted/40 flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 grid justify-items-center gap-2">
          <span className="bg-primary text-primary-foreground grid size-12 place-items-center rounded-xl">
            <Wallet />
          </span>
          <h1 className="text-2xl font-bold">Expense Tracker</h1>
          <p className="text-muted-foreground text-sm">
            Create an account to get started.
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Create account</CardTitle>
            <CardDescription>
              Enter your details to start managing your expenses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  autoFocus
                  aria-invalid={Boolean(form.formState.errors.name)}
                  {...form.register("name")}
                />
                {form.formState.errors.name?.message && (
                  <p className="text-destructive text-xs" role="alert">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={Boolean(form.formState.errors.email)}
                  {...form.register("email")}
                />
                {form.formState.errors.email?.message && (
                  <p className="text-destructive text-xs" role="alert">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="pr-10"
                    aria-invalid={Boolean(form.formState.errors.password)}
                    {...form.register("password")}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-1 top-0"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
                {form.formState.errors.password?.message && (
                  <p className="text-destructive text-xs" role="alert">
                    {form.formState.errors.password.message}
                  </p>
                )}
                <p className="text-muted-foreground text-xs">
                  Strength:{" "}
                  {form.watch("password").length >= 12
                    ? "Strong"
                    : form.watch("password").length >= 8
                      ? "Good"
                      : "Add more characters"}
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmation ? "text" : "password"}
                    autoComplete="new-password"
                    className="pr-10"
                    aria-invalid={Boolean(
                      form.formState.errors.confirmPassword,
                    )}
                    {...form.register("confirmPassword")}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={
                      showConfirmation
                        ? "Hide confirmation"
                        : "Show confirmation"
                    }
                    className="absolute right-1 top-0"
                    onClick={() => setShowConfirmation(!showConfirmation)}
                  >
                    {showConfirmation ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
                {form.formState.errors.confirmPassword?.message && (
                  <p className="text-destructive text-xs" role="alert">
                    {form.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={form.watch("remember")}
                  onCheckedChange={(checked) =>
                    form.setValue("remember", checked === true)
                  }
                />
                Remember me
              </label>
              {error && (
                <p role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              )}
              <Button disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Creating account…
                  </>
                ) : (
                  "Create account"
                )}
              </Button>
              <p className="text-muted-foreground text-center text-sm">
                Already registered?{" "}
                <Link className="text-primary font-medium" to="/login">
                  Sign in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
