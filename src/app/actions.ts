"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  adminNeedsCredentials,
  authenticateUser,
  clearSession,
  consumePasswordReset,
  createAdmin,
  createPasswordReset,
  createSession,
  createUserWithCredentials,
  getAdminUser,
  getCurrentUser,
  getPersonForUser,
  hasAdmin,
  homePathForUser,
  markPasswordResetUsed,
  parsePassword,
  setInviteeCredentials,
  setUserCredentials,
  setUserPassword,
} from "@/lib/auth";
import { isValidEmail, normalizeEmail } from "@/lib/crypto";
import { addAllowedEmail, addAllowedEmails, readEmailListFile } from "@/lib/emails";
import {
  acceptInvite,
  addDirectReport,
  canManageTeam,
  createJobTitle,
  createPasswordResetForPerson,
  createRootPerson,
  deleteJobTitle,
  deleteSubtree,
  forceRemoveAllowedEmail,
  getPerson,
  markInviteAccepted,
  refreshInvite,
  setDirectReportLoginEnabled,
  setPersonJobTitle,
  setPersonPhoto,
  updateJobTitle,
} from "@/lib/org";
import { deletePhotoFile, savePersonPhoto } from "@/lib/photos";
import type { ActionState } from "@/lib/types";

function fail(error: unknown): ActionState {
  return { error: error instanceof Error ? error.message : "Something went wrong." };
}

function revalidateAll() {
  revalidatePath("/", "layout");
}

function titlesListPath(formData: FormData) {
  const search = new URLSearchParams();
  const q = String(formData.get("q") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const page = String(formData.get("page") ?? "").trim();
  if (q) search.set("q", q);
  if (status && status !== "all") search.set("status", status);
  if (page && page !== "1") search.set("page", page);
  const query = search.toString();
  return query ? `/admin/titles?${query}` : "/admin/titles";
}

export async function setupAdminAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (hasAdmin()) return { error: "Admin is already set up." };
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!name) return { error: "Name is required." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  try {
    parsePassword(password, confirmPassword);
    const admin = createAdmin(email, name, username, password);
    await createSession(admin.id);
  } catch (error) {
    return fail(error);
  }
  redirect("/admin/titles");
}

export async function completeAdminCredentialsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!adminNeedsCredentials()) {
    return { error: "Admin credentials are already set." };
  }
  const admin = getAdminUser();
  if (!admin) return { error: "Admin account was not found." };
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  try {
    parsePassword(password, confirmPassword);
    const updated = setUserCredentials(admin.id, username, password);
    await createSession(updated.id);
  } catch (error) {
    return fail(error);
  }
  redirect("/admin");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!username.trim() || !password) {
    return { error: "Enter your email or username and password." };
  }
  const user = authenticateUser(username, password);
  if (!user) {
    return { error: "Invalid email, username, or password." };
  }
  await createSession(user.id);
  redirect(homePathForUser(user));
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function acceptInviteAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  try {
    parsePassword(password, confirmPassword);
    const { invite, person } = acceptInvite(token);
    const user = createUserWithCredentials(
      invite.email,
      person.name,
      password,
    );
    markInviteAccepted(invite.id, person.id, user.id);
    await createSession(user.id);
    revalidateAll();
    redirect(homePathForUser(user));
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return fail(error);
  }
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const token = String(formData.get("token") ?? "");
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  try {
    parsePassword(password, confirmPassword);
    const { reset, user } = consumePasswordReset(token);
    const updated = user.username
      ? setUserPassword(user.id, password)
      : user.isAdmin
        ? setUserCredentials(user.id, username, password)
        : setInviteeCredentials(user.id, password);
    markPasswordResetUsed(reset.id);
    await createSession(updated.id);
    revalidateAll();
    redirect(homePathForUser(updated));
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return fail(error);
  }
}

export async function createTitleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin) return { error: "Admin access is required." };
    const result = createJobTitle(
      String(formData.get("name") ?? ""),
      formData.get("canUpdateSubtree") === "on",
    );
    revalidateAll();
    return {
      message: `Added ${result.name}. ${result.total} job title${result.total === 1 ? "" : "s"} on the list.`,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function updateTitleAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.isAdmin) redirect("/login");
  try {
    updateJobTitle(
      String(formData.get("id") ?? ""),
      String(formData.get("name") ?? ""),
      formData.get("canUpdateSubtree") === "on",
    );
  } catch {
    redirect(titlesListPath(formData));
  }
  revalidateAll();
}

export async function deleteTitleAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.isAdmin) redirect("/login");
  try {
    deleteJobTitle(String(formData.get("id") ?? ""));
  } catch {
    redirect(titlesListPath(formData));
  }
  revalidateAll();
}

async function applyPhoto(personId: string, formData: FormData) {
  const file = formData.get("photo");
  if (file instanceof File && file.size > 0) {
    const photoPath = await savePersonPhoto(personId, file);
    setPersonPhoto(personId, photoPath);
  }
  if (formData.get("removePhoto") === "on") {
    const person = getPerson(personId);
    deletePhotoFile(person?.photoPath ?? null);
    setPersonPhoto(personId, null);
  }
}

export async function addEmailAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin) return { error: "Admin access is required." };
    const result = addAllowedEmail(String(formData.get("email") ?? ""));
    revalidateAll();
    return {
      message: `Added ${result.email}. ${result.total} approved email${result.total === 1 ? "" : "s"} on the list.`,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function uploadEmailListAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin) return { error: "Admin access is required." };
    const file = formData.get("emailList");
    if (!(file instanceof File)) {
      return { error: "Choose a CSV or TXT file of email addresses." };
    }
    const emails = await readEmailListFile(file);
    const result = addAllowedEmails(emails);
    revalidateAll();
    if (result.added === 0) {
      return {
        message: `No new emails were added. ${result.total} approved email${result.total === 1 ? "" : "s"} on the list.`,
      };
    }
    return {
      message: `Added ${result.added} email${result.added === 1 ? "" : "s"}. ${result.total} approved email${result.total === 1 ? "" : "s"} on the list.`,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function removeEmailAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin) return { error: "Admin access is required." };
    const result = forceRemoveAllowedEmail(String(formData.get("email") ?? ""));
    revalidateAll();
    if (result.removedRoot) {
      return {
        message: `Force removed ${result.email}. ${result.personName} and everyone on the chart were removed. ${result.total} approved email${result.total === 1 ? "" : "s"} on the list.`,
      };
    }
    if (result.removedFromChart) {
      return {
        message: `Force removed ${result.email}. ${result.personName} was removed from the chart. ${result.total} approved email${result.total === 1 ? "" : "s"} on the list.`,
      };
    }
    return {
      message: `Removed ${result.email}. ${result.total} approved email${result.total === 1 ? "" : "s"} on the list.`,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function inviteRootAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin) return { error: "Admin access is required." };
    const { personId, token } = createRootPerson({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      jobTitleId: String(formData.get("jobTitleId") ?? ""),
      invitedByUserId: user.id,
    });
    await applyPhoto(personId, formData);
    revalidateAll();
    const { getBaseUrl } = await import("@/lib/auth");
    return {
      message: "Root person invited. Copy this link and share it.",
      link: `${await getBaseUrl()}/invite/${token}`,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function refreshInviteAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.isAdmin) redirect("/login");
  refreshInvite(String(formData.get("personId") ?? ""), user.id);
  revalidateAll();
}

export async function createPasswordResetAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user?.isAdmin) redirect("/login");
  const userId = createPasswordResetForPerson(String(formData.get("personId") ?? ""));
  createPasswordReset(userId);
  revalidateAll();
}

async function requireSelfUpdater() {
  const user = await getCurrentUser();
  const person = user ? getPersonForUser(user.id) : null;
  if (!user || !person?.canUpdateSubtree) return null;
  return { user, person };
}

export async function updateSelfPhotoAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const actor = await requireSelfUpdater();
    if (!actor) return { error: "You cannot update the org chart." };
    const file = formData.get("photo");
    if (!(file instanceof File) || file.size === 0) {
      return { error: "Choose a picture to upload." };
    }
    const photoPath = await savePersonPhoto(actor.person.id, file);
    setPersonPhoto(actor.person.id, photoPath);
    revalidateAll();
    return {};
  } catch (error) {
    return fail(error);
  }
}

export async function removeSelfPhotoAction(
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  try {
    const actor = await requireSelfUpdater();
    if (!actor) return { error: "You cannot update the org chart." };
    deletePhotoFile(actor.person.photoPath);
    setPersonPhoto(actor.person.id, null);
    revalidateAll();
    return {};
  } catch (error) {
    return fail(error);
  }
}

function managerForReportAction(user: { id: string; isAdmin: boolean }, formData: FormData) {
  const requestedManagerId = String(formData.get("managerId") ?? "").trim();
  if (user.isAdmin) {
    const manager = getPerson(requestedManagerId);
    if (!manager?.canUpdateSubtree) return null;
    return manager;
  }
  const person = getPersonForUser(user.id);
  if (!person?.canUpdateSubtree) return null;
  if (!requestedManagerId || requestedManagerId === person.id) return person;
  if (!canManageTeam(person.id, requestedManagerId)) return null;
  return getPerson(requestedManagerId);
}

function canManageDirectReport(
  user: { id: string; isAdmin: boolean },
  targetPersonId: string,
) {
  const target = getPerson(targetPersonId);
  if (!target?.managerId) return false;
  if (user.isAdmin) {
    const manager = getPerson(target.managerId);
    return Boolean(manager?.canUpdateSubtree);
  }
  const actor = getPersonForUser(user.id);
  return Boolean(
    actor?.canUpdateSubtree &&
      actor.id !== targetPersonId &&
      canManageTeam(actor.id, target.managerId),
  );
}

export async function addReportAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: "You cannot update the org chart." };
    }
    const manager = managerForReportAction(user, formData);
    if (!manager) {
      return { error: "You cannot update the org chart." };
    }
    const loginEnabled = formData.get("allowSignIn") === "on";
    const { personId, token } = addDirectReport({
      managerId: manager.id,
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      jobTitleId: String(formData.get("jobTitleId") ?? ""),
      invitedByUserId: user.id,
      loginEnabled,
    });
    await applyPhoto(personId, formData);
    revalidateAll();
    if (!token) {
      return { message: "Direct report added with sign-in disabled." };
    }
    return { message: "Direct report added." };
  } catch (error) {
    return fail(error);
  }
}

export async function setReportJobTitleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    const personId = String(formData.get("personId") ?? "");
    const jobTitleId = String(formData.get("jobTitleId") ?? "");
    if (!user) {
      return { error: "You cannot update the org chart." };
    }
    const target = getPerson(personId);
    if (!target) {
      return { error: "Person was not found." };
    }
    const actor = getPersonForUser(user.id);
    if (actor && personId === actor.id) {
      return { error: "You cannot change your own job title." };
    }
    if (!target.managerId) {
      if (!user.isAdmin) {
        return { error: "Only admin can change the root person's job title." };
      }
    } else if (!canManageDirectReport(user, personId)) {
      return {
        error: user.isAdmin
          ? "You can only update the job title for direct reports of a person who can update a subtree."
          : "You can only update the job title for people on teams you manage.",
      };
    }
    setPersonJobTitle({ personId, jobTitleId });
    revalidateAll();
    return { message: "Job title updated." };
  } catch (error) {
    return fail(error);
  }
}

export async function setReportLoginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const user = await getCurrentUser();
    const personId = String(formData.get("personId") ?? "");
    if (!user || !canManageDirectReport(user, personId)) {
      return {
        error: user?.isAdmin
          ? "You can only update sign-in for direct reports of a person who can update a subtree."
          : "You can only update sign-in for people on teams you manage.",
      };
    }
    const actor = getPersonForUser(user.id);
    if (actor && personId === actor.id) {
      return { error: "You cannot change your own sign-in." };
    }
    const loginEnabled = formData.get("allowSignIn") === "on";
    const token = setDirectReportLoginEnabled({
      personId,
      loginEnabled,
      invitedByUserId: user.id,
    });
    revalidateAll();
    if (!loginEnabled) {
      return { message: "Sign-in is disabled." };
    }
    if (!token) return { message: "Sign-in is allowed." };
    const report = getPerson(personId);
    const { getBaseUrl } = await import("@/lib/auth");
    return {
      message: "Sign-in is allowed. Open the invite email or copy the link to share it.",
      link: `${await getBaseUrl()}/invite/${token}`,
      inviteeName: report?.name,
      inviteeEmail: report?.email,
    };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteReportAction(formData: FormData) {
  const user = await getCurrentUser();
  const personId = String(formData.get("personId") ?? "");
  if (!user || !canManageDirectReport(user, personId)) {
    redirect(user?.isAdmin ? "/admin" : "/chart");
  }
  const actor = getPersonForUser(user.id);
  if (actor && personId === actor.id) redirect("/my-team");
  const managerId = getPerson(personId)?.managerId ?? null;
  deleteSubtree(personId);
  revalidateAll();
  if (user.isAdmin && managerId) redirect(`/admin/team/${managerId}`);
  if (managerId && actor && managerId !== actor.id) redirect(`/my-team/${managerId}`);
}
