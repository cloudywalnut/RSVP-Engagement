// Shared by the server and the browser: who an invitation is for, and how to say it.

export const PEOPLE = [
  { key: "gents", label: "Gents", one: "gent", many: "gents" },
  { key: "ladies", label: "Ladies", one: "lady", many: "ladies" },
  { key: "children", label: "Children", one: "child", many: "children" },
] as const;

export type PersonKey = (typeof PEOPLE)[number]["key"];
export type Counts = Record<PersonKey, number>;

export function total(counts: Counts) {
  return counts.gents + counts.ladies + counts.children;
}

// "2 gents, 2 ladies and 1 child"
export function describe(counts: Counts) {
  const parts = PEOPLE.filter(({ key }) => counts[key] > 0).map(
    ({ key, one, many }) => `${counts[key]} ${counts[key] === 1 ? one : many}`,
  );
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "";
}

// Notes like "(Maid)" are for the family, not for the guest's own card or message.
export function greetingName(name: string) {
  return name.replace(/\s*\(.*?\)\s*/g, " ").trim();
}

// The WhatsApp message the family sends each guest: their own link, then the invitation
// in the family's usual wording, with who on their invitation is invited.
export function inviteMessage(counts: Counts, link: string) {
  const invites = PEOPLE.filter(({ key }) => counts[key] > 0)
    .map(({ key, label }) => `${label} (${counts[key]})`)
    .join(" ");
  return [
    link,
    "",
    "Salaam Jameel",
    "",
    "Aapne Ma'al Ikraam hamara ghar na nisbat na khushi na darees ane jaman nu izan araz karye che.",
    "Aap zarur padhari ne hamari Khushi ma shamil thajo.",
    "",
    "- Date: 16 January 2027",
    "- 9mi Shaban ul Karim 1448H",
    "        Saturday (8:30 pm)",
    "",
    "- Venue: Mohammadi Hall, Yusufi Masjid Complex, Shabbirabad, Block B, Karachi",
    "",
    `- Invites - ${invites}`,
    "",
    "Kindly RSVP on the link above.",
    "",
    "Shukran Jazeelan",
  ].join("\n");
}
