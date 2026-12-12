import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categories } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import API from "@/services/api";
import type { Budget } from "@/types";
import { toast } from "sonner";

type BudgetStatus = {
  category: string;
  limit: number;
  spent: number;
  percentage: number;
};
export default function Budgets() {
  usePageTitle("Budgets");
  const client = useQueryClient();
  const month = new Date().toISOString().slice(0, 7);
  const [category, setCategory] = useState("Food");
  const [limit, setLimit] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const budgets = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => (await API.get<Budget[]>("/budgets")).data,
  });
  const status = useQuery({
    queryKey: ["budget-status", month],
    queryFn: async () =>
      (await API.get<BudgetStatus[]>("/budgets/status", { params: { month } }))
        .data,
  });
  const save = useMutation({
    mutationFn: async () =>
      editing
        ? API.patch(`/budgets/${editing._id}`, {
            category,
            monthlyLimit: Number(limit),
          })
        : API.post("/budgets", { category, monthlyLimit: Number(limit) }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["budgets"] });
      await client.invalidateQueries({ queryKey: ["budget-status"] });
      setOpen(false);
      setLimit("");
      setEditing(null);
      toast.success("Budget saved");
    },
    onError: () => toast.error("Unable to save budget"),
  });
  const remove = useMutation({
    mutationFn: async (budget: Budget) => API.delete(`/budgets/${budget._id}`),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["budgets"] });
      await client.invalidateQueries({ queryKey: ["budget-status"] });
      setDeleting(null);
      toast.success("Budget deleted");
    },
    onError: () => toast.error("Unable to delete budget"),
  });
  const existing = budgets.data || [];
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Budgets</h1>
          <p className="text-muted-foreground text-sm">
            Monthly limits and category spending.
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
                setCategory("Food");
                setLimit("");
              }}
            >
              Set budget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit monthly budget" : "Set a monthly budget"}
              </DialogTitle>
            </DialogHeader>
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <Field>
                <FieldLabel>Category</FieldLabel>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(({ name }) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="budget-limit">Monthly limit</FieldLabel>
                <Input
                  id="budget-limit"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={limit}
                  onChange={(event) => setLimit(event.target.value)}
                  required
                />
              </Field>
              <Button disabled={save.isPending || !limit}>
                {editing ? "Save changes" : "Save budget"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {status.data?.map((item) => {
          const percent = Math.min(100, item.percentage);
          const destructive = item.percentage >= 100;
          const configured = existing.find(
            (budget) => budget.category === item.category,
          );
          return (
            <Card key={item.category}>
              <CardHeader>
                <CardTitle className="flex justify-between text-base">
                  {item.category}
                  {configured && (
                    <span className="ml-auto flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${item.category} budget`}
                        onClick={() => {
                          setEditing(configured);
                          setCategory(configured.category);
                          setLimit(String(configured.monthlyLimit));
                          setOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${item.category} budget`}
                        onClick={() => setDeleting(configured)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </span>
                  )}
                  <span
                    className={
                      destructive ? "text-destructive" : "text-muted-foreground"
                    }
                  >
                    {Math.round(item.percentage)}%
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Progress
                  value={percent}
                  aria-label={`${item.category} budget used`}
                />
                <p className="text-sm">
                  {formatCurrency(item.spent)}{" "}
                  <span className="text-muted-foreground">
                    of {formatCurrency(item.limit)}
                  </span>
                </p>
                <p className="text-muted-foreground text-xs">
                  {destructive
                    ? "Over budget"
                    : `${formatCurrency(Math.max(0, item.limit - item.spent))} remaining`}
                </p>
              </CardContent>
            </Card>
          );
        })}
        {status.data?.length === 0 && (
          <Card className="sm:col-span-2 lg:col-span-3">
            <CardContent className="text-muted-foreground py-12 text-center">
              No budgets yet. Set one to track category spending.
            </CardContent>
          </Card>
        )}
      </section>
      <AlertDialog
        open={!!deleting}
        onOpenChange={(value) => {
          if (!value) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this budget?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the monthly limit for {deleting?.category}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={() => deleting && remove.mutate(deleting)}
            >
              Delete budget
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {existing.length > 0 && (
        <p className="text-muted-foreground text-xs">
          Showing {existing.length} configured budgets for {month}.
        </p>
      )}
    </div>
  );
}
