import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { format, parseISO } from "date-fns";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { categories, paymentMethods } from "@/lib/constants";
import { addExpense, updateExpense } from "@/services/expenseService";
import type { Transaction } from "@/types";

export const transactionFormSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(100),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  category: z.string().min(1),
  type: z.enum(["income", "expense"]),
  date: z.string().min(1),
  paymentMethod: z.string().min(1),
  description: z.string().max(500),
});
type Values = z.input<typeof transactionFormSchema>;
type OutputValues = z.output<typeof transactionFormSchema>;
const initial: Values = {
  title: "",
  amount: 0,
  category: "Food",
  type: "expense",
  date: new Date().toISOString().slice(0, 10),
  paymentMethod: "cash",
  description: "",
};

export function TransactionForm({
  transaction,
  defaultType,
  onSaved,
}: {
  transaction?: Transaction;
  defaultType?: "income" | "expense";
  onSaved?: (item: Transaction) => void;
}) {
  const initialValues = { ...initial, type: defaultType ?? initial.type };
  const form = useForm<Values, unknown, OutputValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: transaction
      ? {
          ...transaction,
          amount: transaction.amount,
          date: transaction.date.slice(0, 10),
          description: transaction.description || "",
        }
      : initialValues,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const values = form.watch();
  const submit = form.handleSubmit(async (value) => {
    setBusy(true);
    setError("");
    try {
      const saved = transaction
        ? await updateExpense(transaction._id, value)
        : await addExpense(value);
      onSaved?.(saved);
      toast.success(transaction ? "Transaction updated" : "Transaction added");
      if (!transaction) form.reset(initialValues);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save transaction",
      );
    } finally {
      setBusy(false);
    }
  });
  return (
    <form className="grid gap-4" onSubmit={submit}>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm font-medium">Transaction type</legend>
        {(["expense", "income"] as const).map((type) => (
          <Button
            key={type}
            type="button"
            variant={values.type === type ? "default" : "outline"}
            onClick={() => form.setValue("type", type)}
          >
            {type === "expense" ? "Expense" : "Income"}
          </Button>
        ))}
      </fieldset>
      <Field data-invalid={!!form.formState.errors.title}>
        <FieldLabel htmlFor="transaction-title">Title</FieldLabel>
        <Input
          id="transaction-title"
          maxLength={100}
          {...form.register("title")}
        />
        {form.formState.errors.title && (
          <FieldError errors={[form.formState.errors.title]} />
        )}
      </Field>
      <Field data-invalid={!!form.formState.errors.amount}>
        <FieldLabel htmlFor="transaction-amount">Amount (INR)</FieldLabel>
        <div className="flex items-center gap-2">
          <span aria-hidden="true">₹</span>
          <Input
            id="transaction-amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            {...form.register("amount")}
          />
        </div>
        {form.formState.errors.amount && (
          <FieldError errors={[form.formState.errors.amount]} />
        )}
      </Field>
      <Field>
        <FieldLabel htmlFor="transaction-category">Category</FieldLabel>
        <Select
          value={values.category}
          onValueChange={(category) => form.setValue("category", category)}
        >
          <SelectTrigger id="transaction-category">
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
        <FieldLabel htmlFor="transaction-date">Date</FieldLabel>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              id="transaction-date"
              type="button"
              variant="outline"
              className="justify-start font-normal"
            >
              {values.date
                ? format(parseISO(values.date), "PPP")
                : "Choose a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={values.date ? parseISO(values.date) : undefined}
              onSelect={(date) =>
                form.setValue("date", date ? format(date, "yyyy-MM-dd") : "")
              }
            />
          </PopoverContent>
        </Popover>
      </Field>
      <Field>
        <FieldLabel htmlFor="transaction-payment">Payment method</FieldLabel>
        <Select
          value={values.paymentMethod}
          onValueChange={(paymentMethod) =>
            form.setValue("paymentMethod", paymentMethod)
          }
        >
          <SelectTrigger id="transaction-payment">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {paymentMethods.map((method) => (
              <SelectItem key={method} value={method}>
                {method.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="transaction-description">Description</FieldLabel>
        <Textarea
          id="transaction-description"
          maxLength={500}
          {...form.register("description")}
        />
        <span className="text-muted-foreground text-right text-xs">
          {(values.description || "").length}/500
        </span>
      </Field>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : transaction ? "Save changes" : "Add transaction"}
      </Button>
    </form>
  );
}
