import { redirect } from "next/navigation";
import { getCurrentUser, postAuthPath } from "@/lib/auth/session";

export default async function HomePage() {
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login");
  }
  redirect(postAuthPath(session.profile));
}
