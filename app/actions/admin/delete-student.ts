"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { requireAdmin } from "@/lib/admin/access";
import { logAdminAction } from "@/lib/admin/audit";
import { getStudentByIdAdmin } from "@/lib/admin/students";
import { getCurrentAuthUser } from "@/lib/students";
import { createServiceClient } from "@/lib/supabase/service";

const unknownResult =
  "We could not confirm the deletion. Refresh the student list before trying again.";

export async function adminDeleteStudent(
  studentId: string,
  expectedSignedIn: boolean,
  confirmationEmail: string
): Promise<{ error: string }> {
  const { actorStudent } = await requireAdmin();
  if (process.env.NODE_ENV === "test" || studentId === actorStudent.id) {
    return { error: "This account cannot be deleted." };
  }
  if (
    typeof studentId !== "string" ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(studentId) ||
    typeof expectedSignedIn !== "boolean" ||
    typeof confirmationEmail !== "string" ||
    !confirmationEmail.trim()
  ) {
    return { error: "Check the student profile and enter the full email address." };
  }

  try {
    // Recheck the login with Auth before calling the privileged database function.
    const { user, error: authError } = await getCurrentAuthUser();
    if (authError || !user || user.id !== actorStudent.auth_user_id) {
      return { error: "Sign in again before deleting a student." };
    }
    const student = await getStudentByIdAdmin(studentId);
    if (!student) return { error: "This profile no longer exists. Refresh the student list." };
    if (student.auth_user_id === user.id || ![1, 2].includes(student.access_level)) {
      return { error: "Administrator accounts cannot be deleted here." };
    }
    const email = confirmationEmail.trim().toLowerCase();
    if (email !== student.email.toLowerCase()) {
      return { error: "The email address does not match this student." };
    }

    const { data, error } = await createServiceClient().rpc("delete_student_account", {
      p_actor_auth_id: user.id,
      p_student_id: student.id,
      p_confirmation_email: email,
      p_expected_signed_in: expectedSignedIn,
    });
    if (error) {
      console.error("student.delete_failed", { code: error.code, studentId });
      return { error: unknownResult };
    }
    if (data?.success !== true || data.student_id !== student.id) {
      switch (data?.reason) {
        case "linked_content":
          return { error: "This account owns shared files or exam questions. Contact support before deleting it." };
        case "not_found":
        case "changed":
          return { error: "The account details have changed. Reload the profile and check the login and email address." };
        case "protected":
        case "forbidden":
          return { error: "You cannot delete this account." };
        default:
          return { error: unknownResult };
      }
    }
  } catch {
    console.error("student.delete_unconfirmed", { studentId });
    return { error: unknownResult };
  }

  logAdminAction("student.deleted", {
    actorStudentId: actorStudent.id,
    targetStudentId: studentId,
  });
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  redirect("/admin/students?deleted=1", RedirectType.replace);
}
