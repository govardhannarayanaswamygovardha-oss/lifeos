import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { budgetUpdateSchema } from "@/lib/validators/schemas";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid budget ID", 400);
    const body = await request.json();
    const parsed = budgetUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid budget update", 400, parsed.error.flatten());
    }

    const { data, error } = await auth.supabase
      .from("budgets")
      .update(parsed.data)
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({
      budget: {
        ...data,
        amount_limit: Number(data.amount_limit),
        current_saved: Number(data.current_saved),
      },
    });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update budget"), 500);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid budget ID", 400);
    const { error } = await auth.supabase
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.user.id);

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete budget"), 500);
  }
}
