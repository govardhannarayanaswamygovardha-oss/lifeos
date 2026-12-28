import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { budgetCreateSchema } from "@/lib/validators/schemas";
import { listBudgets } from "@/services/finance.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const budgets = await listBudgets(auth.supabase, auth.user.id);
    return NextResponse.json({ budgets });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load budgets"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = budgetCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid budget payload", 400, parsed.error.flatten());
    }

    const { data, error } = await auth.supabase
      .from("budgets")
      .insert({
        user_id: auth.user.id,
        ...parsed.data,
      })
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500);
    return NextResponse.json(
      {
        budget: {
          ...data,
          amount_limit: Number(data.amount_limit),
          current_saved: Number(data.current_saved),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create budget"), 500);
  }
}
