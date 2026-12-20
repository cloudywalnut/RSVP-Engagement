"use client";

import { useState, useTransition } from "react";
import type { Guest } from "@/lib/guests";
import { PEOPLE, describe, type PersonKey } from "@/lib/people";
import { addGuest, deleteGuest, updateGuest } from "./actions";

type Props = {
  guests: Guest[];
  copied: string;
  onCopy: (guest: Guest) => void;
};

const BLANK: Record<PersonKey, string> = { gents: "0", ladies: "0", children: "0" };

export function Invitees({ guests, copied, onCopy }: Props) {
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [counts, setCounts] = useState(BLANK);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [justAddedId, setJustAddedId] = useState("");
  const [pending, startTransition] = useTransition();

  const justAdded = guests.find((guest) => guest.id === justAddedId);
  const visible = guests.filter((guest) => guest.name.toLowerCase().includes(query.trim().toLowerCase()));

  function clearMessages() {
    setError("");
    setNotice("");
    setJustAddedId("");
  }

  function resetForm() {
    setEditingId("");
    setName("");
    setCounts(BLANK);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    clearMessages();
    const input = {
      name,
      gents: Number(counts.gents),
      ladies: Number(counts.ladies),
      children: Number(counts.children),
    };
    startTransition(async () => {
      const result = editingId ? await updateGuest(editingId, input) : await addGuest(input);
      if (result.error) {
        setError(result.error);
        return;
      }
      setNotice(editingId ? `${name.trim()} is updated. Their link stays the same.` : `${name.trim()} is added.`);
      if (!editingId) setJustAddedId(result.id ?? "");
      resetForm();
    });
  }

  function edit(guest: Guest) {
    clearMessages();
    setEditingId(guest.id);
    setName(guest.name);
    setCounts({ gents: String(guest.gents), ladies: String(guest.ladies), children: String(guest.children) });
    document.querySelector(".add-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function remove(guest: Guest) {
    if (!window.confirm(`Delete ${guest.name}? Their link will stop working and any RSVP will be deleted.`)) return;
    clearMessages();
    startTransition(async () => {
      const result = await deleteGuest(guest.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (editingId === guest.id) resetForm();
      setNotice(`${guest.name} is deleted.`);
    });
  }

  return (
    <>
      <form className="add-form" onSubmit={submit}>
        <label className="add-name">
          Guest name
          <input value={name} maxLength={100} required onChange={(event) => setName(event.target.value)} />
        </label>
        {PEOPLE.map(({ key, label }) => (
          <label key={key}>
            {label}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={50}
              required
              value={counts[key]}
              onChange={(event) => setCounts((current) => ({ ...current, [key]: event.target.value }))}
            />
          </label>
        ))}
        <div className="add-buttons">
          <button className="btn btn-primary add-submit" disabled={pending}>
            {pending ? "Saving…" : editingId ? "Save changes" : "Add invitee"}
          </button>
          {editingId && (
            <button type="button" className="btn btn-ghost add-submit" disabled={pending} onClick={() => { clearMessages(); resetForm(); }}>
              Cancel
            </button>
          )}
        </div>
        {error && <p className="form-error add-message" role="alert">{error}</p>}
        {notice && (
          <p className="add-notice add-message" role="status">
            {notice}
            {justAdded && (
              <button type="button" className="text-btn" onClick={() => onCopy(justAdded)}>
                {copied === justAdded.id ? "Copied ✓" : "Copy their message"}
              </button>
            )}
          </p>
        )}
      </form>

      <div className="filters filters-single">
        <input
          type="search"
          placeholder="Search by name"
          aria-label="Search invitees by name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="result-count" aria-live="polite">Showing {visible.length} of {guests.length}</p>

      <ul className="rows">
        {visible.map((guest) => (
          <li key={guest.id} className="row row-manage">
            <div className="row-name">
              {guest.name}
              <small>{describe(guest)}</small>
            </div>
            <button type="button" className="btn btn-small btn-ghost" disabled={pending} onClick={() => edit(guest)}>
              Edit
            </button>
            <button type="button" className="btn btn-small btn-ghost btn-danger" disabled={pending} onClick={() => remove(guest)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="empty">No guests match that search.</p>}
    </>
  );
}
