import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { usePageTitle } from "@/hooks/use-page-title";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { useTheme } from "@/app/ThemeProvider";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import {
  getPreferences,
  savePreferences,
  type Preferences,
} from "@/lib/preferences";
import API from "@/services/api";
import type { User } from "@/types";

const accountSchema = z.object({
  name: z.string().trim().min(1).max(100),
  profileImage: z.union([z.literal(""), z.string().url().max(2048)]),
});
const securitySchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6).max(128),
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
type AccountValues = z.infer<typeof accountSchema>;
type SecurityValues = z.infer<typeof securitySchema>;
export default function Profile() {
  usePageTitle("Profile");
  const { user, logout } = useAuth();
  const { setTheme } = useTheme();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [password, setPassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const [dangerOpen, setDangerOpen] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>(getPreferences);
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: async () =>
      (await API.get<{ user: User & { createdAt?: string } }>("/auth/profile"))
        .data.user,
  });
  const account = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    values: {
      name: profile.data?.name || user?.name || "",
      profileImage: profile.data?.profileImage || user?.profileImage || "",
    },
  });
  const security = useForm<SecurityValues>({
    resolver: zodResolver(securitySchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const updateAccount = useMutation({
    mutationFn: async (values: AccountValues) =>
      API.patch("/auth/profile", values),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated");
    },
  });
  const updatePassword = useMutation({
    mutationFn: async (values: SecurityValues) =>
      API.patch("/auth/password", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      security.reset();
      toast.success("Password updated");
    },
  });
  const deleteAccount = async () => {
    await API.delete("/auth/account", { data: { password } });
    await client.clear();
    logout();
    navigate("/register", { replace: true });
  };
  const savePreferenceChanges = () => {
    savePreferences(preferences);
    setTheme(preferences.theme);
    toast.success("Preferences saved");
  };
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-muted-foreground text-sm">
          Account, security, and preferences.
        </p>
      </header>
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          <AvatarImage src={profile.data?.profileImage || user?.profileImage} />
          <AvatarFallback>
            {(profile.data?.name || user?.name || "U")
              .slice(0, 1)
              .toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold">{profile.data?.name || user?.name}</h2>
          <p className="text-muted-foreground text-sm">
            {profile.data?.email || user?.email}
          </p>
        </div>
      </div>
      <Tabs defaultValue="account">
        <TabsList className="flex-wrap">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="danger">Danger zone</TabsTrigger>
        </TabsList>
        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>Account details</CardTitle>
              <CardDescription>
                Update your display name and avatar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="grid max-w-lg gap-4"
                onSubmit={account.handleSubmit((values) =>
                  updateAccount.mutate(values),
                )}
              >
                <div className="grid gap-2">
                  <Label htmlFor="profile-name">Name</Label>
                  <Input id="profile-name" {...account.register("name")} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input
                    id="profile-email"
                    value={profile.data?.email || user?.email || ""}
                    readOnly
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="profile-image">Avatar image URL</Label>
                  <Input
                    id="profile-image"
                    type="url"
                    {...account.register("profileImage")}
                  />
                </div>
                <Button disabled={updateAccount.isPending}>Save profile</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Change password</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="grid max-w-lg gap-4"
                onSubmit={security.handleSubmit((values) =>
                  updatePassword.mutate(values),
                )}
              >
                <div className="grid gap-2">
                  <Label htmlFor="current-password">Current password</Label>
                  <Input
                    id="current-password"
                    type="password"
                    {...security.register("currentPassword")}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    {...security.register("newPassword")}
                  />
                  <p className="text-muted-foreground text-xs">
                    Strength:{" "}
                    {security.watch("newPassword").length >= 12
                      ? "Strong"
                      : "Add more characters"}
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    {...security.register("confirmPassword")}
                  />
                </div>
                <Button disabled={updatePassword.isPending}>
                  Update password
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>
                Set your currency, locale, default page, and theme.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid max-w-lg gap-4">
              <Label htmlFor="currency">Currency</Label>
              <Select
                value={preferences.currency}
                onValueChange={(currency) =>
                  setPreferences({
                    ...preferences,
                    currency: currency as Preferences["currency"],
                  })
                }
              >
                <SelectTrigger id="currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["INR", "USD", "EUR", "GBP"] as const).map((code) => (
                    <SelectItem key={code} value={code}>
                      {code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label htmlFor="locale">Locale</Label>
              <Select
                value={preferences.locale}
                onValueChange={(locale) =>
                  setPreferences({
                    ...preferences,
                    locale: locale as Preferences["locale"],
                  })
                }
              >
                <SelectTrigger id="locale">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-IN">English (India)</SelectItem>
                  <SelectItem value="en-US">English (United States)</SelectItem>
                  <SelectItem value="en-GB">
                    English (United Kingdom)
                  </SelectItem>
                </SelectContent>
              </Select>
              <Label htmlFor="default-page">Default page</Label>
              <Select
                value={preferences.defaultPage}
                onValueChange={(defaultPage) =>
                  setPreferences({
                    ...preferences,
                    defaultPage: defaultPage as Preferences["defaultPage"],
                  })
                }
              >
                <SelectTrigger id="default-page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dashboard">Dashboard</SelectItem>
                  <SelectItem value="transactions">Transactions</SelectItem>
                </SelectContent>
              </Select>
              <Label htmlFor="preferred-theme">Theme</Label>
              <Select
                value={preferences.theme}
                onValueChange={(theme) =>
                  setPreferences({
                    ...preferences,
                    theme: theme as Preferences["theme"],
                  })
                }
              >
                <SelectTrigger id="preferred-theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={savePreferenceChanges}>Save preferences</Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="danger">
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive">Delete account</CardTitle>
              <CardDescription>
                This permanently deletes your account and its financial records.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog open={dangerOpen} onOpenChange={setDangerOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete account</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Confirm account deletion
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Type your account email and password to permanently delete
                      this account and its records.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="grid gap-3">
                    <Label htmlFor="delete-email">
                      Type your email address
                    </Label>
                    <Input
                      id="delete-email"
                      value={confirmDelete}
                      onChange={(event) => setConfirmDelete(event.target.value)}
                    />
                    <Label htmlFor="delete-password">Password</Label>
                    <Input
                      id="delete-password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        disabled={
                          !profile.data?.email ||
                          confirmDelete !== profile.data.email ||
                          !password
                        }
                        onClick={() => void deleteAccount()}
                      >
                        Permanently delete account
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
