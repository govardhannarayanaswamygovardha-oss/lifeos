import type { SupabaseClient } from "@supabase/supabase-js";
import { getMonthStringInTimezone } from "@/lib/date";
import type { Budget, Transaction } from "@/types/database";

export async function listTransactions(
  supabase: SupabaseClient,
  userId: string,
  month?: string
): Promise<Transaction[]> {
  let query = supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    const startDate = `${month}-01`;
    const endDate = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    query = query.gte("transaction_date", startDate).lte("transaction_date", endDate);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as Transaction[]).map((t) => ({
    ...t,
    amount: Number(t.amount),
  }));
}

export async function listBudgets(
  supabase: SupabaseClient,
  userId: string
): Promise<Budget[]> {
  const { data, error } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as Budget[]).map((b) => ({
    ...b,
    amount_limit: Number(b.amount_limit),
    current_saved: Number(b.current_saved),
  }));
}

export async function createTransactionAndCheckBudgets(
  supabase: SupabaseClient,
  userId: string,
  payload: Partial<Transaction>,
  timeZone = "Asia/Kolkata"
): Promise<{ transaction: Transaction; budgetAlert: string | null }> {
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: userId,
      type: payload.type,
      amount: payload.amount,
      currency: payload.currency ?? "INR",
      category: payload.category,
      description: payload.description,
      merchant: payload.merchant ?? "",
      transaction_date: payload.transaction_date,
      payment_method: payload.payment_method ?? "UPI",
      is_recurring: payload.is_recurring ?? false,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  const transaction = {
    ...(data as Transaction),
    amount: Number((data as Transaction).amount),
  };

  let budgetAlert: string | null = null;

  if (transaction.type === "expense") {
    const txMonth =
      transaction.transaction_date.slice(0, 7) ||
      getMonthStringInTimezone(new Date(), timeZone);

    const { data: matchingBudgets } = await supabase
      .from("budgets")
      .select("*")
      .eq("user_id", userId)
      .eq("kind", "category_budget")
      .eq("category", transaction.category)
      .eq("month", txMonth);

    if (matchingBudgets && matchingBudgets.length > 0) {
      const budget = matchingBudgets[0] as Budget;
      const monthTx = await listTransactions(supabase, userId, txMonth);
      const spent = monthTx
        .filter((t) => t.type === "expense" && t.category === transaction.category)
        .reduce((acc, t) => acc + t.amount, 0);

      const pct = Math.round((spent / Number(budget.amount_limit)) * 100);
      if (pct >= budget.alert_threshold) {
        budgetAlert = `${transaction.category} budget reached ${pct}% (${spent.toFixed(
          0
        )} / ${Number(budget.amount_limit).toFixed(0)})`;

        await supabase.from("reminders").insert({
          user_id: userId,
          title: `Budget Alert: ${transaction.category}`,
          message: budgetAlert,
          remind_at: new Date().toISOString(),
          source_type: "budget",
          source_id: budget.id,
        });
      }
    }
  }

  return { transaction, budgetAlert };
}
