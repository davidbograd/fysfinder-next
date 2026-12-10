// Updated: 2026-12-09 - Admin signup email is sent once, after the address is confirmed.
// Server-only. Do not import this from client components.

import { createClient as createServiceClient } from "@supabase/supabase-js";
import { sendNewUserSignupNotificationToAdmins } from "@/lib/email";

const createServiceRoleClient = () =>
  createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

const readFullName = (value: unknown, email: string) => {
  if (typeof value === "string" && value.trim()) return value.trim();
  const localPart = email.split("@")[0];
  return localPart || email;
};

/**
 * Email admins that a user verified their address.
 * Skips unconfirmed users and anyone we have already notified.
 */
export const notifyAdminsOfVerifiedSignup = async (
  userId: string
): Promise<{ success: boolean; error?: string }> => {
  if (!userId) return { success: true };

  try {
    const supabase = createServiceRoleClient();
    const { data: authData, error: authError } =
      await supabase.auth.admin.getUserById(userId);

    const authUser = authData?.user;
    if (authError || !authUser?.email || !authUser.email_confirmed_at) {
      return { success: true };
    }

    const { data: claimed, error: claimError } = await supabase
      .from("user_profiles")
      .update({ admin_signup_notified_at: new Date().toISOString() })
      .eq("id", userId)
      .is("admin_signup_notified_at", null)
      .select("full_name, email, admin_signup_notified_at")
      .maybeSingle();

    if (claimError) {
      console.error("Failed to claim admin signup notification:", claimError);
      return { success: false, error: claimError.message };
    }

    if (!claimed) return { success: true };

    const email = claimed.email || authUser.email;
    const emailResult = await sendNewUserSignupNotificationToAdmins({
      full_name: readFullName(claimed.full_name, email),
      email,
    });

    if (!emailResult.success) {
      console.error(
        "Failed to send admin signup notification:",
        emailResult.error
      );
      const { error: releaseError } = await supabase
        .from("user_profiles")
        .update({ admin_signup_notified_at: null })
        .eq("id", userId)
        .eq("admin_signup_notified_at", claimed.admin_signup_notified_at);

      if (releaseError) {
        console.error(
          "Failed to release admin signup notification claim:",
          releaseError
        );
      }

      return {
        success: false,
        error: emailResult.error || "Failed to send admin signup notification",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Unexpected error in notifyAdminsOfVerifiedSignup:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
};
