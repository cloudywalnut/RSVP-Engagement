"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin, signIn, signOut } from "@/lib/auth";
import { getGuests, saveGuests, type Guest } from "@/lib/guests";
import { PEOPLE, total, type Counts } from "@/lib/people";
import { responses } from "@/lib/responses";

export async function login(_state: string | null, form: FormData) {
  const ok = await signIn(String(form.get("username") ?? ""), String(form.get("password") ?? ""));
  if (!ok) return "That username or password isn't right.";
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin");
}

export type GuestInput = Counts & { name: string };
type Result = { error?: string; id?: string };

const MAX_PER_INVITE = 50;
const SAVE_ERROR = "We couldn't save that just now. Please try again.";

function validCount(value: number) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_PER_INVITE;
}

// Returns a cleaned-up guest, or an error message to show the family.
function clean(input: GuestInput, others: Guest[]): GuestInput | string {
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim();
  if (!name || name.length > 100) return "Please enter the guest's name.";
  if (PEOPLE.some(({ key }) => !validCount(input[key]))) {
    return `Gents, ladies and children must be whole numbers from 0 to ${MAX_PER_INVITE}.`;
  }
  const counts = { gents: input.gents, ladies: input.ladies, children: input.children };
  if (total(counts) === 0) return "An invitation needs at least one person.";
  if (others.some((guest) => guest.name.toLowerCase() === name.toLowerCase())) {
    return `${name} is already on the guest list.`;
  }
  return { name, ...counts };
}

export async function addGuest(input: GuestInput): Promise<Result> {
  if (!(await isAdmin())) return { error: "Please sign in again." };
  const guests = await getGuests();
  const details = clean(input, guests);
  if (typeof details === "string") return { error: details };

  const id = randomBytes(16).toString("base64url");
  try {
    await saveGuests([...guests, { id, ...details }]);
  } catch (error) {
    console.error("Could not add guest", error);
    return { error: SAVE_ERROR };
  }
  revalidatePath("/admin");
  return { id };
}

export async function updateGuest(id: string, input: GuestInput): Promise<Result> {
  if (!(await isAdmin())) return { error: "Please sign in again." };
  const guests = await getGuests();
  if (!guests.some((guest) => guest.id === id)) return { error: "That guest no longer exists." };
  const details = clean(input, guests.filter((guest) => guest.id !== id));
  if (typeof details === "string") return { error: details };

  try {
    await saveGuests(guests.map((guest) => (guest.id === id ? { id, ...details } : guest)));
    // A saved RSVP must never be left above the new invited numbers.
    const response = await responses.get(id);
    if (response && PEOPLE.some(({ key }) => response[key] > details[key])) {
      const counts = {
        gents: Math.min(response.gents, details.gents),
        ladies: Math.min(response.ladies, details.ladies),
        children: Math.min(response.children, details.children),
      };
      // Nobody left on a confirmed RSVP means they need to answer again.
      if (response.attending && total(counts) === 0) await responses.remove(id);
      else await responses.set(id, { ...response, ...counts });
    }
  } catch (error) {
    console.error("Could not update guest", error);
    return { error: SAVE_ERROR };
  }
  revalidatePath("/admin");
  return { id };
}

export async function deleteGuest(id: string): Promise<Result> {
  if (!(await isAdmin())) return { error: "Please sign in again." };
  const guests = await getGuests();
  try {
    await saveGuests(guests.filter((guest) => guest.id !== id));
    await responses.remove(id);
  } catch (error) {
    console.error("Could not delete guest", error);
    return { error: SAVE_ERROR };
  }
  revalidatePath("/admin");
  return {};
}
