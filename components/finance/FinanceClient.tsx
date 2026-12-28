"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Edit2,
  Loader2,
  PiggyBank,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ListPageSkeleton } from "@/components/common/LoadingSkeletons";
import { formatCurrency } from "@/lib/currency";
import { getDateStringInTimezone, getMonthStringInTimezone } from "@/lib/date";
import type {
  Budget,
  BudgetKind,
  Transaction,
  TransactionType,
} from "@/types/database";

const EXPENSE_CATEGORIES = [
  "Groceries",
  "Dining",
  "Housing",
  "Transport",
  "Utilities",
  "Subscriptions",
  "Healthcare",
  "Shopping",
  "Entertainment",
  "Education",
  "Other",
];

const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investments",
  "Gift",
  "Refund",
  "Other",
];

const CHART_COLORS = [
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#0ea5e9",
  "#f43f5e",
  "#6366f1",
  "#ec4899",
];

export function FinanceClient({
  currency = "INR",
  timezone = "Asia/Kolkata",
  openaiConfigured,
  supabaseConfigured = true,
}: {
  currency?: string;
  timezone?: string;
  openaiConfigured: boolean;
  supabaseConfigured?: boolean;
}) {
  const currentMonth = getMonthStringInTimezone(new Date(), timezone);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");

  // Transaction dialog
  const [txDialogOpen, setTxDialogOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deleteTxTarget, setDeleteTxTarget] = useState<Transaction | null>(null);
  const [savingTx, setSavingTx] = useState(false);

  const [txType, setTxType] = useState<TransactionType>("expense");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("Groceries");
  const [txDescription, setTxDescription] = useState("");
  const [txMerchant, setTxMerchant] = useState("");
  const [txDate, setTxDate] = useState(() =>
    getDateStringInTimezone(new Date(), timezone)
  );
  const [txPayment, setTxPayment] = useState("UPI");

  // Budget / Savings dialog
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deleteBudgetTarget, setDeleteBudgetTarget] = useState<Budget | null>(
    null
  );
  const [savingBudget, setSavingBudget] = useState(false);

  const [bKind, setBKind] = useState<BudgetKind>("category_budget");
  const [bName, setBName] = useState("");
  const [bCategory, setBCategory] = useState("Groceries");
  const [bLimit, setBLimit] = useState("");
  const [bSaved, setBSaved] = useState("0");
  const [bThreshold, setBThreshold] = useState("80");

  // AI Finance Analysis
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchFinance = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [monthRes, allRes, budRes] = await Promise.all([
        fetch(`/api/finance/transactions?month=${selectedMonth}`),
        fetch("/api/finance/transactions"),
        fetch("/api/finance/budgets"),
      ]);
      if (!monthRes.ok || !budRes.ok) throw new Error("Failed to load finance");
      const mJson = await monthRes.json();
      const aJson = await allRes.json();
      const bJson = await budRes.json();
      setTransactions(mJson.transactions ?? []);
      setAllTransactions(aJson.transactions ?? []);
      setBudgets(bJson.budgets ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load finance");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, supabaseConfigured]);

  useEffect(() => {
    fetchFinance();
  }, [fetchFinance]);

  const openNewTx = (presetType: TransactionType = "expense") => {
    setEditingTx(null);
    setTxType(presetType);
    setTxAmount("");
    setTxCategory(presetType === "income" ? "Salary" : "Groceries");
    setTxDescription("");
    setTxMerchant("");
    setTxDate(getDateStringInTimezone(new Date(), timezone));
    setTxPayment(presetType === "income" ? "Bank Transfer" : "UPI");
    setTxDialogOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxAmount(String(tx.amount));
    setTxCategory(tx.category);
    setTxDescription(tx.description);
    setTxMerchant(tx.merchant || "");
    setTxDate(tx.transaction_date);
    setTxPayment(tx.payment_method || "UPI");
    setTxDialogOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(txAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Please enter a valid positive amount");
      return;
    }
    setSavingTx(true);
    try {
      const payload = {
        type: txType,
        amount: numericAmount,
        currency,
        category: txCategory,
        description: txDescription.trim(),
        merchant: txMerchant.trim(),
        transaction_date: txDate,
        payment_method: txPayment,
      };
      const res = await fetch(
        editingTx
          ? `/api/finance/transactions/${editingTx.id}`
          : "/api/finance/transactions",
        {
          method: editingTx ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save transaction");

      toast.success(editingTx ? "Transaction updated" : "Transaction recorded");
      if (json.budgetAlert) {
        toast.warning(json.budgetAlert);
      }
      setTxDialogOpen(false);
      fetchFinance();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingTx(false);
    }
  };

  const confirmDeleteTx = async () => {
    if (!deleteTxTarget) return;
    try {
      const res = await fetch(`/api/finance/transactions/${deleteTxTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete transaction");
      toast.success("Transaction deleted");
      setDeleteTxTarget(null);
      fetchFinance();
    } catch {
      toast.error("Could not delete transaction");
    }
  };

  const openNewBudget = (kind: BudgetKind = "category_budget") => {
    setEditingBudget(null);
    setBKind(kind);
    setBName("");
    setBCategory(kind === "savings_goal" ? "Savings" : "Groceries");
    setBLimit("");
    setBSaved("0");
    setBThreshold("80");
    setBudgetDialogOpen(true);
  };

  const openEditBudget = (b: Budget) => {
    setEditingBudget(b);
    setBKind(b.kind);
    setBName(b.name);
    setBCategory(b.category);
    setBLimit(String(b.amount_limit));
    setBSaved(String(b.current_saved));
    setBThreshold(String(b.alert_threshold));
    setBudgetDialogOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limit = Number(bLimit);
    if (!Number.isFinite(limit) || limit <= 0) {
      toast.error("Amount must be greater than zero");
      return;
    }
    setSavingBudget(true);
    try {
      const payload = {
        kind: bKind,
        name: bName.trim(),
        category: bCategory,
        amount_limit: limit,
        current_saved: Number(bSaved) || 0,
        month: bKind === "savings_goal" ? "savings" : selectedMonth,
        alert_threshold: Number(bThreshold) || 80,
      };
      const res = await fetch(
        editingBudget
          ? `/api/finance/budgets/${editingBudget.id}`
          : "/api/finance/budgets",
        {
          method: editingBudget ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error("Failed to save budget");
      toast.success(editingBudget ? "Updated" : "Saved");
      setBudgetDialogOpen(false);
      fetchFinance();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingBudget(false);
    }
  };

  const confirmDeleteBudget = async () => {
    if (!deleteBudgetTarget) return;
    try {
      const res = await fetch(`/api/finance/budgets/${deleteBudgetTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Removed");
      setDeleteBudgetTarget(null);
      fetchFinance();
    } catch {
      toast.error("Could not delete");
    }
  };

  const runAiSpendingAnalysis = async () => {
    if (!openaiConfigured) {
      toast.error("Configure OPENAI_API_KEY in .env.local for AI financial analysis.");
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "finance" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      setAiAnalysis(json.insight);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI analysis failed");
    } finally {
      setAiLoading(false);
    }
  };

  // Monthly aggregates
  const monthIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [transactions]
  );
  const monthExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    [transactions]
  );
  const netBalance = monthIncome - monthExpense;
  const savingsRate =
    monthIncome > 0 ? Math.round((netBalance / monthIncome) * 100) : 0;

  // Spending by category chart
  const spendingByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of transactions) {
      if (t.type === "expense") {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  // 6-month Income vs Expense chart
  const monthlyCashflow = useMemo(() => {
    const map = new Map<string, { month: string; income: number; expense: number }>();
    for (const t of allTransactions) {
      const m = t.transaction_date.slice(0, 7);
      const entry = map.get(m) ?? { month: m, income: 0, expense: 0 };
      if (t.type === "income") entry.income += t.amount;
      else entry.expense += t.amount;
      map.set(m, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [allTransactions]);

  const categoryBudgets = budgets.filter(
    (b) => b.kind === "category_budget" && b.month === selectedMonth
  );
  const savingsGoals = budgets.filter((b) => b.kind === "savings_goal");

  const filteredTx = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !t.description.toLowerCase().includes(q) &&
          !t.category.toLowerCase().includes(q) &&
          !(t.merchant || "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [transactions, typeFilter, search]);

  if (loading) return <ListPageSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Finance</h1>
          <p className="text-sm text-muted-foreground">
            Track cashflow, monthly budgets, and savings goals in{" "}
            <span className="font-semibold">{currency}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-40"
          />
          <Button
            variant="outline"
            onClick={runAiSpendingAnalysis}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-4 w-4 text-primary" />
            )}
            AI Spending Advisor
          </Button>
          <Button variant="outline" onClick={() => openNewTx("income")}>
            <ArrowDownLeft className="mr-1.5 h-4 w-4 text-emerald-400" />
            Add Income
          </Button>
          <Button onClick={() => openNewTx("expense")}>
            <ArrowUpRight className="mr-1.5 h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Monthly Report Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Monthly Income</p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">
              {formatCurrency(monthIncome, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Monthly Expenses</p>
            <p className="mt-1 text-2xl font-bold text-rose-400">
              {formatCurrency(monthExpense, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Net Cashflow</p>
            <p
              className={`mt-1 text-2xl font-bold ${
                netBalance >= 0 ? "text-foreground" : "text-destructive"
              }`}
            >
              {formatCurrency(netBalance, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Savings Rate</p>
            <p className="mt-1 text-2xl font-bold">{savingsRate}%</p>
          </CardContent>
        </Card>
      </div>

      {aiAnalysis && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Spending Analysis & Budget Advice
            </CardTitle>
            <CardDescription>
              Read-only advisory analysis — LifeOS AI never executes financial transfers.
            </CardDescription>
          </CardHeader>
          <CardContent className="prose-lifeos text-sm text-muted-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {aiAnalysis}
            </ReactMarkdown>
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Income vs Expenses</CardTitle>
            <CardDescription>Monthly cashflow comparison</CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {monthlyCashflow.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Add transactions to view income vs expense trends.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyCashflow}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                    }}
                  />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expense"
                    fill="#8b5cf6"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Spending Breakdown ({selectedMonth})
            </CardTitle>
            <CardDescription>Expenses grouped by category</CardDescription>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            {spendingByCategory.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No expenses recorded for {selectedMonth}.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spendingByCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {spendingByCategory.map((_, index) => (
                      <Cell
                        key={index}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val), currency)}
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="transactions">
        <TabsList>
          <TabsTrigger value="transactions">
            Transactions ({transactions.length})
          </TabsTrigger>
          <TabsTrigger value="budgets">
            Monthly Budgets ({categoryBudgets.length})
          </TabsTrigger>
          <TabsTrigger value="savings">
            Savings Goals ({savingsGoals.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transactions" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as "all" | TransactionType)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income Only</SelectItem>
                <SelectItem value="expense">Expenses Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filteredTx.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No transactions in this period"
              description="Record income or expenses to track your monthly cashflow."
              action={
                <Button onClick={() => openNewTx("expense")}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Transaction
                </Button>
              }
            />
          ) : (
            <Card>
              <CardContent className="p-0 divide-y divide-border/60">
                {filteredTx.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          tx.type === "income"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {tx.type === "income" ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-sm">
                          {tx.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-[10px]">
                            {tx.category}
                          </Badge>
                          <span>{tx.transaction_date}</span>
                          {tx.merchant && <span>• {tx.merchant}</span>}
                          <span>• {tx.payment_method}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-semibold text-sm ${
                          tx.type === "income"
                            ? "text-emerald-400"
                            : "text-foreground"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount, tx.currency || currency)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditTx(tx)}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 hover:text-destructive"
                        onClick={() => setDeleteTxTarget(tx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="budgets" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => openNewBudget("category_budget")}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add Monthly Budget
            </Button>
          </div>

          {categoryBudgets.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No monthly budgets set"
              description={`Create spending caps for ${selectedMonth} to receive budget alerts.`}
              action={
                <Button onClick={() => openNewBudget("category_budget")}>
                  Create Budget
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {categoryBudgets.map((b) => {
                const spent = transactions
                  .filter((t) => t.type === "expense" && t.category === b.category)
                  .reduce((s, t) => s + t.amount, 0);
                const pct = Math.min(
                  100,
                  Math.round((spent / b.amount_limit) * 100)
                );
                const isAlert = pct >= b.alert_threshold;

                return (
                  <Card
                    key={b.id}
                    className={isAlert ? "border-amber-500/50" : ""}
                  >
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{b.name}</h3>
                            {isAlert && (
                              <Badge variant="warning" className="text-[10px]">
                                {pct >= 100 ? "Exceeded" : "Near Limit"}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {b.category} • Alert at {b.alert_threshold}%
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEditBudget(b)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:text-destructive"
                            onClick={() => setDeleteBudgetTarget(b)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <Progress
                        value={pct}
                        indicatorClassName={
                          pct >= 100
                            ? "from-rose-500 to-red-500"
                            : isAlert
                            ? "from-amber-500 to-orange-400"
                            : undefined
                        }
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Spent: {formatCurrency(spent, currency)}</span>
                        <span>
                          Limit: {formatCurrency(b.amount_limit, currency)} ({pct}%)
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="savings" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => openNewBudget("savings_goal")}>
              <Plus className="mr-1.5 h-4 w-4" />
              New Savings Goal
            </Button>
          </div>

          {savingsGoals.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="No savings goals yet"
              description="Track emergency funds, travel reserves, or investment milestones."
              action={
                <Button onClick={() => openNewBudget("savings_goal")}>
                  Create Savings Goal
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savingsGoals.map((sg) => {
                const pct = Math.min(
                  100,
                  Math.round((sg.current_saved / sg.amount_limit) * 100)
                );
                return (
                  <Card key={sg.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold">{sg.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {sg.category}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEditBudget(sg)}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 hover:text-destructive"
                            onClick={() => setDeleteBudgetTarget(sg)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <Progress value={pct} />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>
                          Saved: {formatCurrency(sg.current_saved, currency)}
                        </span>
                        <span>
                          Target: {formatCurrency(sg.amount_limit, currency)} ({pct}%)
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Transaction Dialog */}
      <Dialog open={txDialogOpen} onOpenChange={setTxDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingTx ? "Edit Transaction" : "Add Transaction"}
            </DialogTitle>
            <DialogDescription>
              Amounts are stored in {currency}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTx} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={txType}
                  onValueChange={(v) => {
                    const next = v as TransactionType;
                    setTxType(next);
                    setTxCategory(
                      next === "income"
                        ? INCOME_CATEGORIES[0]
                        : EXPENSE_CATEGORIES[0]
                    );
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-amt">Amount ({currency})</Label>
                <Input
                  id="tx-amt"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="1500"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={txCategory} onValueChange={setTxCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(txType === "income"
                      ? INCOME_CATEGORIES
                      : EXPENSE_CATEGORIES
                    ).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tx-date">Date</Label>
                <Input
                  id="tx-date"
                  type="date"
                  required
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-desc">Description</Label>
              <Input
                id="tx-desc"
                required
                value={txDescription}
                onChange={(e) => setTxDescription(e.target.value)}
                placeholder="e.g. Weekly groceries"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tx-merchant">Merchant / Source</Label>
                <Input
                  id="tx-merchant"
                  value={txMerchant}
                  onChange={(e) => setTxMerchant(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <Select value={txPayment} onValueChange={setTxPayment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["UPI", "Credit Card", "Debit Card", "Bank Transfer", "Cash"].map(
                      (p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTxDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingTx}>
                {savingTx && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Transaction
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Budget / Savings Goal Dialog */}
      <Dialog open={budgetDialogOpen} onOpenChange={setBudgetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {bKind === "savings_goal"
                ? editingBudget
                  ? "Edit Savings Goal"
                  : "New Savings Goal"
                : editingBudget
                ? "Edit Monthly Budget"
                : "New Monthly Budget"}
            </DialogTitle>
            <DialogDescription>
              Track spending caps and savings milestones.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveBudget} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="b-name">Name</Label>
              <Input
                id="b-name"
                required
                value={bName}
                onChange={(e) => setBName(e.target.value)}
                placeholder={
                  bKind === "savings_goal"
                    ? "e.g. Emergency Fund"
                    : "e.g. Groceries Monthly Cap"
                }
              />
            </div>

            {bKind === "category_budget" && (
              <div className="space-y-1.5">
                <Label>Expense Category</Label>
                <Select value={bCategory} onValueChange={setBCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="b-limit">
                  {bKind === "savings_goal" ? "Target Amount" : "Monthly Limit"} (
                  {currency})
                </Label>
                <Input
                  id="b-limit"
                  type="number"
                  min="1"
                  required
                  value={bLimit}
                  onChange={(e) => setBLimit(e.target.value)}
                />
              </div>

              {bKind === "savings_goal" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="b-saved">Current Saved ({currency})</Label>
                  <Input
                    id="b-saved"
                    type="number"
                    min="0"
                    value={bSaved}
                    onChange={(e) => setBSaved(e.target.value)}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="b-alert">Alert Threshold (%)</Label>
                  <Input
                    id="b-alert"
                    type="number"
                    min="1"
                    max="100"
                    value={bThreshold}
                    onChange={(e) => setBThreshold(e.target.value)}
                  />
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBudgetDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingBudget}>
                {savingBudget && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTxTarget)}
        onOpenChange={(o) => !o && setDeleteTxTarget(null)}
        title="Delete Transaction"
        description={`Delete "${deleteTxTarget?.description}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteTx}
      />

      <ConfirmDialog
        open={Boolean(deleteBudgetTarget)}
        onOpenChange={(o) => !o && setDeleteBudgetTarget(null)}
        title="Delete Item"
        description={`Delete "${deleteBudgetTarget?.name}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteBudget}
      />
    </div>
  );
}
