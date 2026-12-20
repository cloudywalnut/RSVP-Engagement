"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Bow } from "../bow";
import { Music, type MusicHandle } from "./music";

type State = "closed" | "opening" | "open";

const COVER_ALT =
  "Engagement invitation card. Saturday, 16 January 2027 (9 Shaʿbān al-Karīm 1448H), 8:30 PM, " +
  "Mohammadi Hall, Yusufi Masjid Complex, Shabbirabad, Block B, Karachi.";

// The printed card is the cover, tied with a ribbon. Untying the bow slides the ribbon
// away and swings the cover open onto the inside page: the nazam and the RSVP.
export function Invitation({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>("closed");
  const insideRef = useRef<HTMLDivElement>(null);
  const musicRef = useRef<MusicHandle>(null);

  function untie() {
    if (state !== "closed") return;
    musicRef.current?.start();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setState("opening");
    window.setTimeout(() => {
      setState("open");
      insideRef.current?.focus({ preventScroll: true });
    }, reduced ? 0 : 3400);
  }

  return (
    <>
      <div className="invite" data-state={state}>
        <div className="inside" ref={insideRef} tabIndex={-1} inert={state === "closed"}>
          {children}
        </div>

        {state !== "open" && (
          <div className="cover">
            <Image
              className="cover-art"
              src="/art/card-cover.jpg"
              alt={COVER_ALT}
              width={1064}
              height={1600}
              sizes="(max-width: 600px) 100vw, 560px"
              priority
            />
            <div className="ribbon" aria-hidden="true">
              <span className="ribbon-half ribbon-left">
                <span className="ribbon-text">Tap the bow to open &rarr;</span>
              </span>
              <span className="ribbon-half ribbon-right" />
            </div>
            <button
              type="button"
              className="bow-btn"
              aria-label="Untie the bow to open the invitation"
              disabled={state !== "closed"}
              onClick={untie}
            >
              <Bow />
            </button>
          </div>
        )}
      </div>
      <p className="untie-hint" data-state={state} aria-hidden="true" onClick={untie}>
        Tap the bow to open
      </p>
      <Music ref={musicRef} />
    </>
  );
}
