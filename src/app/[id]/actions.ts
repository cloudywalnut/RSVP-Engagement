"use server";

import { findGuest } from "@/lib/guests";
import { PEOPLE, total, type Counts } from "@/lib/people";
import { responses, type RsvpResponse } from "@/lib/responses";

export type RsvpInput = Counts & { attending: boolean };

export async function submitRsvp(
  id: string,
  input: RsvpInput,
): Promise<{ response: RsvpResponse } | { error: string }> {
  const guest = await findGuest(id);
  if (!guest) return { error: "We couldn't find this invitation." };

  const counts = { gents: 0, ladies: 0, children: 0 };
  if (input.attending) {
    for (const { key } of PEOPLE) {
      const value = input[key];
      // The invited counts are a hard ceiling, whatever the browser sends.
      if (!Number.isInteger(value) || value < 0 || value > guest[key]) {
        return { error: "That's more guests than this invitation includes." };
      }
      counts[key] = value;
    }
    if (total(counts) === 0) return { error: "Please choose at least one guest." };
  }

  const response = { attending: !!input.attending, ...counts, updatedAt: new Date().toISOString() };
  try {
    await responses.set(id, response);
  } catch (error) {
    console.error("Could not save RSVP", error);
    return { error: "We couldn't save that just now. Please try again." };
  }
  return { response };
}
