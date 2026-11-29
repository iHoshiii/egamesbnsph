import { getCurrentSessionUser } from "@/services/auth.service";
import { SidebarNav } from "./sidebar-nav";

export async function AppSidebar() {
  const user = await getCurrentSessionUser();
  const isAdmin = Boolean(user?.roles.some((r) => r.role === "ADMIN"));
  return <SidebarNav isAuthenticated={Boolean(user)} isAdmin={isAdmin} />;
}
