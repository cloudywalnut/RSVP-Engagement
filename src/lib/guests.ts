import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import guestList from "../../data/guests.json";
import type { Counts } from "./people";
import { blobStore } from "./storage";

export type Guest = { id: string; name: string } & Counts;

const guestFile = path.join(process.cwd(), "data", "guests.json");
const BLOB_KEY = "guests";

const count = (value: unknown) => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : 0);

// Only the fields the app uses, so older entries (with groups or adults) can't break it.
function tidy(raw: Record<string, unknown>[]): Guest[] {
  return raw.map((entry) => ({
    id: String(entry.id),
    name: String(entry.name),
    gents: count(entry.gents),
    ladies: count(entry.ladies),
    children: count(entry.children),
  }));
}

// There is one guest list. Locally it is data/guests.json itself. A live Netlify site
// can't write to its own files, so there the list starts from that file and saves to
// a single blob once it has been changed from the admin panel.
export async function getGuests(): Promise<Guest[]> {
  const store = blobStore("rsvp-guests");
  if (store) return tidy((await store.get(BLOB_KEY, { type: "json" })) ?? guestList);
  return tidy(JSON.parse(await readFile(guestFile, "utf8")));
}

export async function saveGuests(guests: Guest[]) {
  const store = blobStore("rsvp-guests");
  if (store) {
    await store.setJSON(BLOB_KEY, guests);
    return;
  }
  await writeFile(guestFile, JSON.stringify(guests, null, 2) + "\n");
}

export async function findGuest(id: string) {
  return (await getGuests()).find((guest) => guest.id === id);
}
