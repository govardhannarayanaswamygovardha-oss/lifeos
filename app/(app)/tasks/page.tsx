import { Suspense } from "react";
import { TasksClient } from "@/components/tasks/TasksClient";
import { ListPageSkeleton } from "@/components/common/LoadingSkeletons";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export default async function TasksPage() {
  const { user, supabase, configured } = await getAuthenticatedUser();
  let timezone = "Asia/Kolkata";

  if (configured && supabase && user) {
    const { data } = await supabase
      .from("profiles")
      .select("timezone")
      .eq("id", user.id)
      .maybeSingle();
    if (data?.timezone) timezone = data.timezone;
  }

  return (
    <Suspense fallback={<ListPageSkeleton />}>
      <TasksClient timezone={timezone} supabaseConfigured={configured} />
    </Suspense>
  );
}
