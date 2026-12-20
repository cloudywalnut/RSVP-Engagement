"use client";

import { useState, useTransition } from "react";
import { PEOPLE, describe, total, type Counts } from "@/lib/people";
import type { RsvpResponse } from "@/lib/responses";
import { submitRsvp, type RsvpInput } from "./actions";

type Props = {
  id: string;
  invited: Counts;
  initial: RsvpResponse | null;
};

const NONE: Counts = { gents: 0, ladies: 0, children: 0 };

function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (next: number) => void }) {
  return (
    <div className="stepper">
      <div className="stepper-label">
        {label}
        <small>{max} invited</small>
      </div>
      <div className="stepper-controls">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
          &minus;
        </button>
        <output aria-live="polite" aria-label={label}>{value}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

export function RsvpForm({ id, invited, initial }: Props) {
  const [response, setResponse] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [counting, setCounting] = useState(false);
  const [counts, setCounts] = useState<Counts>(
    initial?.attending ? { gents: initial.gents, ladies: initial.ladies, children: initial.children } : invited,
  );
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const shown = PEOPLE.filter(({ key }) => invited[key] > 0);

  function send(input: RsvpInput) {
    setError("");
    startTransition(async () => {
      const result = await submitRsvp(id, input);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setResponse(result.response);
      setEditing(false);
      setCounting(false);
    });
  }

  const decline = () => send({ attending: false, ...NONE });

  function accept() {
    // A one-person invitation has nothing to count.
    if (total(invited) === 1) send({ attending: true, ...invited });
    else setCounting(true);
  }

  const errorNote = error ? <p className="form-error" role="alert">{error}</p> : null;

  if (response && !editing) {
    return (
      <section className="rsvp" aria-live="polite">
        <div className={`seal ${response.attending ? "" : "seal-muted"}`} aria-hidden="true">
          {response.attending ? "✓" : "♡"}
        </div>
        <h2>{response.attending ? "Your RSVP is saved" : "You will be missed"}</h2>
        <p>
          {response.attending
            ? "We look forward to celebrating with you."
            : "Thank you for letting us know. You'll be in our thoughts on the day."}
        </p>
        {response.attending && (
          <div className="tiles">
            {shown.map(({ key, label }) => (
              <div className="tile" key={key}>
                <span>{label}</span>
                <strong>{response[key]}</strong>
              </div>
            ))}
          </div>
        )}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setEditing(true);
            setCounting(response.attending && total(invited) > 1);
          }}
        >
          {response.attending ? "Edit RSVP" : "Change my response"}
        </button>
      </section>
    );
  }

  if (counting) {
    return (
      <section className="rsvp">
        <h2>Who will be attending?</h2>
        <p>Lower the numbers if not everyone can make it.</p>
        <div className="steppers">
          {shown.map(({ key, label }) => (
            <Stepper
              key={key}
              label={label}
              value={counts[key]}
              max={invited[key]}
              onChange={(value) => setCounts((current) => ({ ...current, [key]: value }))}
            />
          ))}
        </div>
        {errorNote}
        <div className="actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || total(counts) === 0}
            onClick={() => send({ attending: true, ...counts })}
          >
            {pending ? "Saving…" : "Confirm RSVP"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={pending}
            onClick={() => (response ? decline() : setCounting(false))}
          >
            {response ? "We can't attend" : "Back"}
          </button>
        </div>
        {response && (
          <button type="button" className="text-btn" disabled={pending} onClick={() => setEditing(false)}>
            Keep my current RSVP
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="rsvp">
      <h2>Will you join us?</h2>
      <p>This invitation is for {describe(invited)}.</p>
      {errorNote}
      <div className="actions">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={accept}>
          {pending ? "Saving…" : "Accept with joy"}
        </button>
        <button type="button" className="btn btn-ghost" disabled={pending} onClick={decline}>
          Unable to attend
        </button>
      </div>
      {response && (
        <button type="button" className="text-btn" disabled={pending} onClick={() => setEditing(false)}>
          Keep my current RSVP
        </button>
      )}
    </section>
  );
}
