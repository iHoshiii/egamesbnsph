import { getCurrentSessionUser } from "@/services/auth.service";
import { getUnreadCounts } from "@/services/messaging-read.service";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { SidebarNav } from "./sidebar-nav";

export async function AppSidebar() {
  const user = await getCurrentSessionUser();
  const isAdmin = Boolean(user?.roles.some((r) => r.role === "ADMIN"));
  const unreadCounts = user
    ? await getUnreadCounts(user.id)
    : { direct: 0, transaction: 0 };
  const props = {
    userId: user?.id ?? null,
    isAuthenticated: Boolean(user),
    isAdmin,
    initialUnreadCounts: unreadCounts,
  };
  return (
    <>
      <SidebarNav {...props} />
      <MobileBottomNav {...props} />
    </>
  );
}
