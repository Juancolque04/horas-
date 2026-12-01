import { redirect } from "next/navigation";
import { getCurrentUser, postAuthPath } from "@/lib/auth/session";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentUser();
  if (session?.profile.is_active) {
    redirect(postAuthPath(session.profile));
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">{children}</div>
  );
}
