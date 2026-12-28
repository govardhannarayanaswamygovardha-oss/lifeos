import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { transactionCreateSchema } from "@/lib/validators/schemas";
import {
  createTransactionAndCheckBudgets,
  listTransactions,
} from "@/services/finance.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") || undefined;
    const transactions = await listTransactions(auth.supabase, auth.user.id, month);
    return NextResponse.json({ transactions });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load transactions"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = transactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid transaction payload", 400, parsed.error.flatten());
    }

    const { data: profile } = await auth.supabase
      .from("profiles")
      .select("timezone, currency")
      .eq("id", auth.user.id)
      .maybeSingle();

    const result = await createTransactionAndCheckBudgets(
      auth.supabase,
      auth.user.id,
      {
        ...parsed.data,
        currency: parsed.data.currency || profile?.currency || "INR",
      },
      profile?.timezone || "Asia/Kolkata"
    );

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create transaction"), 500);
  }
}
