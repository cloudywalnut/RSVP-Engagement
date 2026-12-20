"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Guest } from "@/lib/guests";
import { PEOPLE, inviteMessage, total } from "@/lib/people";
import type { RsvpResponse } from "@/lib/responses";
import { logout } from "./actions";
import { Invitees } from "./invitees";

type Props = {
  guests: Guest[];
  responses: Record<string, RsvpResponse>;
  origin: string;
};

type Status = "confirmed" | "declined" | "awaiting";

const STATUS_LABEL: Record<Status, string> = {
  confirmed: "Confirmed",
  declined: "Declined",
  awaiting: "Awaiting",
};

function statusOf(response?: RsvpResponse): Status {
  if (!response) return "awaiting";
  return response.attending ? "confirmed" : "declined";
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Older phones and non-https pages have no clipboard API.
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

// A spreadsheet of every guest, whatever the filters are showing.
async function downloadResponses(guests: Guest[], responses: Props["responses"]) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const header = [
    "ID", "Name", "Status",
    ...PEOPLE.flatMap(({ label }) => [`${label} invited`, `${label} coming`]),
    "Last updated",
  ];
  const rows = guests.map((guest) => {
    const response = responses[guest.id];
    return [
      guest.id,
      guest.name,
      STATUS_LABEL[statusOf(response)],
      ...PEOPLE.flatMap(({ key }) => [guest[key], response ? response[key] : null]),
      response ? new Date(response.updatedAt).toLocaleString() : null,
    ];
  });
  const widths = [26, 34, 12, 13, 13, 13, 13, 15, 15, 24];

  await writeExcelFile(
    [header.map((value) => ({ value, fontWeight: "bold" as const })), ...rows],
    { columns: widths.map((width) => ({ width })) },
  ).toFile("rsvp-responses.xlsx");
}

export function Dashboard({ guests, responses, origin }: Props) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [tab, setTab] = useState<"responses" | "invitees">("responses");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status | "all">("all");
  const [copied, setCopied] = useState("");

  const totals = useMemo(() => {
    const t = { invited: 0, gents: 0, ladies: 0, children: 0, confirmed: 0, declined: 0, awaiting: 0 };
    for (const guest of guests) {
      const response = responses[guest.id];
      t.invited += total(guest);
      t[statusOf(response)]++;
      if (response?.attending) {
        t.gents += response.gents;
        t.ladies += response.ladies;
        t.children += response.children;
      }
    }
    return t;
  }, [guests, responses]);

  const visible = guests.filter((guest) => {
    if (status !== "all" && statusOf(responses[guest.id]) !== status) return false;
    return guest.name.toLowerCase().includes(query.trim().toLowerCase());
  });

  async function copyMessage(guest: Guest) {
    await copyText(inviteMessage(guest, `${origin}/${guest.id}`));
    setCopied(guest.id);
    setTimeout(() => setCopied((current) => (current === guest.id ? "" : current)), 2000);
  }

  const share = (part: number) => `${(part / guests.length) * 100}%`;

  return (
    <main className="admin">
      <header className="admin-head">
        <div>
          <p className="eyebrow">Saturday, 16 January 2027</p>
          <h1>RSVP dashboard</h1>
        </div>
        <div className="admin-head-actions">
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={() => downloadResponses(guests, responses)}
          >
            Download
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            disabled={refreshing}
            onClick={() => startRefresh(() => router.refresh())}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => logout()}>
            Sign out
          </button>
        </div>
      </header>

      <section className="stats" aria-label="Totals">
        <div className="stat stat-main">
          <span>Guests attending</span>
          <strong>{totals.gents + totals.ladies + totals.children}</strong>
          <small>of {totals.invited} people invited</small>
        </div>
        {PEOPLE.map(({ key, label }) => (
          <div className="stat" key={key}>
            <span>{label}</span>
            <strong>{totals[key]}</strong>
          </div>
        ))}
        <div className="stat stat-wide">
          <span>{guests.length} invitations</span>
          <div className="bar" aria-hidden="true">
            <i className="confirmed" style={{ width: share(totals.confirmed) }} />
            <i className="declined" style={{ width: share(totals.declined) }} />
          </div>
          <ul className="legend">
            <li><i className="confirmed" />{totals.confirmed} confirmed</li>
            <li><i className="declined" />{totals.declined} declined</li>
            <li><i className="awaiting" />{totals.awaiting} awaiting</li>
          </ul>
        </div>
      </section>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "responses"} onClick={() => setTab("responses")}>
          Responses
        </button>
        <button type="button" role="tab" aria-selected={tab === "invitees"} onClick={() => setTab("invitees")}>
          Invitees
        </button>
      </div>

      {tab === "invitees" ? (
        <Invitees guests={guests} copied={copied} onCopy={copyMessage} />
      ) : (
        <>
          <div className="filters">
            <input
              type="search"
              placeholder="Search by name"
              aria-label="Search by name"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <select
              aria-label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value as Status | "all")}
            >
              <option value="all">All responses</option>
              <option value="confirmed">Confirmed</option>
              <option value="declined">Declined</option>
              <option value="awaiting">Awaiting</option>
            </select>
          </div>
          <p className="result-count" aria-live="polite">Showing {visible.length} of {guests.length}</p>

          <ul className="rows">
            <li className="row row-labels" aria-hidden="true">
              <span>Guest</span><span>Status</span>
              {PEOPLE.map(({ key, label }) => <span key={key}>{label}</span>)}
              <span>Last updated</span><span />
            </li>
            {visible.map((guest) => {
              const response = responses[guest.id];
              const current = statusOf(response);
              const link = `${origin}/${guest.id}`;
              return (
                <li
                  key={guest.id}
                  className="row row-open"
                  title="Open their invitation"
                  onClick={(event) => {
                    // Anywhere on the row opens their invitation, except the buttons and the link itself.
                    if ((event.target as HTMLElement).closest("button, a")) return;
                    window.open(link, "_blank", "noopener");
                  }}
                >
                  <a className="row-name" href={link} target="_blank" rel="noopener">
                    {guest.name}
                  </a>
                  <span className={`pill ${current}`}>{STATUS_LABEL[current]}</span>
                  {PEOPLE.map(({ key, label }) => (
                    <span className="count" data-label={label} key={key}>
                      {response ? response[key] : "–"}<small> / {guest[key]}</small>
                    </span>
                  ))}
                  <span className="updated" suppressHydrationWarning>
                    {response
                      ? new Date(response.updatedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
                      : ""}
                  </span>
                  <button type="button" className="btn btn-small btn-primary copy" onClick={() => copyMessage(guest)}>
                    {copied === guest.id ? "Copied ✓" : "Copy message"}
                  </button>
                </li>
              );
            })}
          </ul>
          {visible.length === 0 && <p className="empty">No guests match those filters.</p>}
        </>
      )}
    </main>
  );
}
