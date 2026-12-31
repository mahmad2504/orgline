import { redirect } from "next/navigation";
import {
  adminNeedsCredentials,
  getCurrentUser,
  getPersonForUser,
  hasAdmin,
} from "./auth";

export async function requireSetupComplete() {
  if (!hasAdmin() || adminNeedsCredentials()) redirect("/setup");
}

export async function requireUser() {
  await requireSetupComplete();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/chart");
  return user;
}

export async function requireUpdater() {
  const user = await requireUser();
  const person = getPersonForUser(user.id);
  if (!person?.canUpdateSubtree) redirect("/chart");
  return { user, person };
}
