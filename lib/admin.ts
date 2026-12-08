// The single account allowed to manage StansTravel content.
// Keep this ID in sync with public.is_review_admin() and the RLS migration.
export const ADMIN_USER_ID = "441723f0-b588-4ac1-84b5-e2bce82ba52d";

export function isAdminUserId(userId: unknown): boolean {
  return typeof userId === "string" && userId === ADMIN_USER_ID;
}
