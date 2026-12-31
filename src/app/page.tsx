import { redirect } from "next/navigation";
import { adminNeedsCredentials, getCurrentUser, getPersonForUser, hasAdmin } from "@/lib/auth";

export default async function HomePage() {
  if (!hasAdmin() || adminNeedsCredentials()) redirect("/setup");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.isAdmin) redirect("/admin");
  const person = getPersonForUser(user.id);
  redirect(person?.canUpdateSubtree ? "/my-team" : "/chart");
}
