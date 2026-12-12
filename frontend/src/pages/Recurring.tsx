import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { categories } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import API from "@/services/api";
import type { Transaction } from "@/types";

type Rule = Transaction & {
  frequency: "weekly" | "monthly" | "yearly";
  startDate: string;
  nextRunDate: string;
  active: boolean;
};
export default function Recurring() {
  usePageTitle("Recurring transactions");
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "Bills",
    type: "expense",
    frequency: "monthly",
    startDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "cash",
    description: "",
  });
  const rules = useQuery({
    queryKey: ["recurring"],
    queryFn: async () => (await API.get<Rule[]>("/recurring")).data,
  });
  const save = useMutation({
    mutationFn: async () =>
      editing
        ? API.patch(`/recurring/${editing._id}`, form)
        : API.post("/recurring", form),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["recurring"] });
      setOpen(false);
      setEditing(null);
      toast.success("Recurring rule saved");
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => API.delete(`/recurring/${id}`),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["recurring"] });
      toast.success("Recurring rule deleted");
    },
  });
  const setActive = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) =>
      API.patch(`/recurring/${id}`, { active }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["recurring"] }),
  });
  const beginEdit = (rule: Rule) => {
    setEditing(rule);
    setForm({
      title: rule.title,
      amount: String(rule.amount),
      category: rule.category,
      type: rule.type,
      frequency: rule.frequency,
      startDate: rule.startDate.slice(0, 10),
      paymentMethod: rule.paymentMethod,
      description: rule.description || "",
    });
    setOpen(true);
  };
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Recurring</h1>
          <p className="text-muted-foreground text-sm">
            Rules for scheduled transactions.
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(value) => {
            setOpen(value);
            if (!value) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                setEditing(null);
                setForm({
                  title: "",
                  amount: "",
                  category: "Bills",
                  type: "expense",
                  frequency: "monthly",
                  startDate: new Date().toISOString().slice(0, 10),
                  paymentMethod: "cash",
                  description: "",
                });
              }}
            >
              <Plus />
              Add rule
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit rule" : "Add recurring rule"}
              </DialogTitle>
            </DialogHeader>
            <form
              className="grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <label className="grid gap-1 text-sm">
                Title
                <Input
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  required
                  maxLength={100}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Amount
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: event.target.value })
                  }
                  required
                />
              </label>
              <label className="grid gap-1 text-sm">
                Category
                <Select
                  value={form.category}
                  onValueChange={(category) => setForm({ ...form, category })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(({ name }) => (
                      <SelectItem value={name} key={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-1 text-sm">
                Frequency
                <Select
                  value={form.frequency}
                  onValueChange={(frequency) => setForm({ ...form, frequency })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["weekly", "monthly", "yearly"].map((frequency) => (
                      <SelectItem value={frequency} key={frequency}>
                        {frequency}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="grid gap-1 text-sm">
                Start date
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(event) =>
                    setForm({ ...form, startDate: event.target.value })
                  }
                  required
                />
              </label>
              <Button disabled={save.isPending}>
                {editing ? "Save changes" : "Create rule"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Scheduled rules</CardTitle>
        </CardHeader>
        <CardContent>
          {rules.data?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rule</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Next run</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.data.map((rule) => (
                  <TableRow key={rule._id}>
                    <TableCell>
                      <strong>{rule.title}</strong>
                      <span className="text-muted-foreground block text-xs">
                        {rule.category} · {rule.type}
                      </span>
                    </TableCell>
                    <TableCell>{formatCurrency(rule.amount)}</TableCell>
                    <TableCell className="capitalize">
                      {rule.frequency}
                    </TableCell>
                    <TableCell>{formatDate(rule.nextRunDate)}</TableCell>
                    <TableCell>
                      <Switch
                        aria-label={`Pause ${rule.title}`}
                        checked={rule.active}
                        onCheckedChange={(active) =>
                          setActive.mutate({ id: rule._id, active })
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${rule.title}`}
                          onClick={() => beginEdit(rule)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${rule.title}`}
                          onClick={() => remove.mutate(rule._id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-muted-foreground py-10 text-center text-sm">
              No recurring rules yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
