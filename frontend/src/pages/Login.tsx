import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Wallet } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { usePageTitle } from "@/hooks/use-page-title";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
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

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
  remember: z.boolean(),
});
type Values = z.infer<typeof schema>;
export default function Login() {
  usePageTitle("Sign in");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login, loading, isAuthenticated } = useAuth();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", remember: true },
  });
  const defaultPage =
    getPreferences().defaultPage === "transactions"
      ? "/transactions"
      : "/dashboard";
  if (isAuthenticated) {
    const requested = params.get("redirect");
    return (
      <Navigate
        to={requested?.startsWith("/") ? requested : defaultPage}
        replace
      />
    );
  }
  const submit = form.handleSubmit(async ({ email, password, remember }) => {
    try {
      await login(email.trim(), password, remember);
      toast.success("Welcome back");
      const target = params.get("redirect");
      navigate(target?.startsWith("/") ? target : defaultPage, {
        replace: true,
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Login failed";
      setError(message);
      toast.error(message);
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
            Manage your money. Track your future.
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>
              Enter your credentials to access your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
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
                    type={visible ? "text" : "password"}
                    autoComplete="current-password"
                    className="pr-10"
                    aria-invalid={Boolean(form.formState.errors.password)}
                    {...form.register("password")}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute right-1 top-0"
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
                {form.formState.errors.password?.message && (
                  <p className="text-destructive text-xs" role="alert">
                    {form.formState.errors.password.message}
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
                    Signing in…
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>
              <p className="text-muted-foreground text-center text-sm">
                No account?{" "}
                <Link className="text-primary font-medium" to="/register">
                  Create one
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
