import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import {
  getAdminStatsAction,
  listUsersAction,
} from "@/features/admin/actions";
import { AdminClient } from "./admin-client";

export const metadata: Metadata = {
  title: "Administración",
};

export default async function AdministracionPage() {
  await requireAdmin();
  const [users, stats] = await Promise.all([
    listUsersAction(),
    getAdminStatsAction(),
  ]);

  return <AdminClient users={users} stats={stats} />;
}
