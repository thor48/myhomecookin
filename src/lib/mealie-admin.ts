import "server-only";
import { MealieAuthError, MealieError, mealieJson, mealieJsonBody, type Family, type Invite } from "./mealie";

/**
 * The few things only a Mealie admin may do, done with the app's own admin
 * token (MEALIE_ADMIN_TOKEN, an API token made in Mealie under Profile → API
 * Tokens). This is the only file that reads it, and it never reaches the
 * browser. Every caller checks the signed-in person first: this file trusts
 * whatever ids it is given.
 *
 * Without the token, families still work, but new families can't be started
 * from the app and new members can't invite until an admin ticks "Can invite"
 * in Mealie.
 */

export function familiesEnabled() {
  return Boolean(process.env.MEALIE_ADMIN_TOKEN);
}

/** Thrown when the name is already used by another family. */
export class FamilyNameTaken extends Error {}

async function asAdmin<T>(path: string, init?: RequestInit): Promise<T> {
  const token = process.env.MEALIE_ADMIN_TOKEN;
  if (!token) throw new MealieError("Families need MEALIE_ADMIN_TOKEN set on the app.", 503);
  try {
    return await mealieJson<T>(path, token, init);
  } catch (e) {
    // A bad admin token must not sign the person out (that's what MealieAuthError does).
    if (e instanceof MealieAuthError || (e instanceof MealieError && e.status === 403)) {
      throw new MealieError("The app's Mealie admin token isn't working. Ask whoever runs the cookbook.", 503);
    }
    throw e;
  }
}

type AdminFamily = Family & {
  groupId: string;
  preferences?: Record<string, unknown> | null;
  users?: { id: string; fullName?: string | null }[];
};

function getFamily(familyId: string) {
  return asAdmin<AdminFamily>(`/api/admin/households/${encodeURIComponent(familyId)}`);
}

/** Family names are unique (people are moved between families by name in Mealie). */
async function nameTaken(name: string, exceptId?: string) {
  const all = (await asAdmin<{ items: Family[] }>("/api/admin/households?perPage=-1")).items;
  const wanted = name.trim().toLowerCase();
  return all.some((f) => f.id !== exceptId && f.name.trim().toLowerCase() === wanted);
}

/** Start a new family in the cookbook (`groupId` is the signed-in person's). */
export async function createFamily(name: string, groupId: string): Promise<Family> {
  if (await nameTaken(name)) throw new FamilyNameTaken();
  const f = await asAdmin<AdminFamily>("/api/admin/households", { method: "POST", ...mealieJsonBody({ name, groupId }) });
  return { id: f.id, name: f.name, slug: f.slug };
}

/** An invite link into a given family (the inviter's own invite only reaches their own family). */
export function createFamilyInvite(familyId: string, uses: number) {
  return asAdmin<Invite>("/api/households/invitations", {
    method: "POST",
    ...mealieJsonBody({ uses, householdId: familyId }),
  });
}

/** Rename a family. Its slug (the /families/... address) may change, so use the returned one. */
export async function renameFamily(familyId: string, name: string): Promise<Family> {
  if (await nameTaken(name, familyId)) throw new FamilyNameTaken();
  const f = await getFamily(familyId);
  const updated = await asAdmin<AdminFamily>(`/api/admin/households/${encodeURIComponent(familyId)}`, {
    method: "PUT",
    ...mealieJsonBody({ id: f.id, groupId: f.groupId, name, preferences: f.preferences }),
  });
  return { id: updated.id, name: updated.name, slug: updated.slug };
}

/** Everyone in a family, by name. */
export async function familyMembers(familyId: string) {
  const f = await getFamily(familyId);
  return (f.users ?? [])
    .map((u) => ({ id: u.id, name: u.fullName || "Someone" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

type AdminUser = { id: string; household: string; canInvite: boolean; [key: string]: unknown };

async function updateUser(userId: string, change: (u: AdminUser) => AdminUser) {
  const path = `/api/admin/users/${encodeURIComponent(userId)}`;
  const user = await asAdmin<AdminUser>(path);
  await asAdmin(path, { method: "PUT", ...mealieJsonBody(change(user)) });
}

/** Let someone make invite links (everyone in the cookbook may invite). */
export function allowInvites(userId: string) {
  return updateUser(userId, (u) => ({ ...u, canInvite: true }));
}

/** Move someone (and the recipes they added) to another family. */
export async function moveToFamily(userId: string, familyId: string) {
  const family = await getFamily(familyId);
  await updateUser(userId, (u) => ({ ...u, household: family.name }));
}
