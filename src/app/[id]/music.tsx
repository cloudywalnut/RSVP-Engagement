"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

// The madeh at public/audio/madeh.mp3. If the file is missing or can't play,
// the button never shows and the card works exactly as before.
const SRC = "/audio/madeh.mp3";
const VOLUME = 0.3;
const FADE_MS = 2500;
const PREF_KEY = "invite-music-muted";

export type MusicHandle = { start: () => void };

export const Music = forwardRef<MusicHandle>(function Music(_, ref) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRef = useRef<number>(0);
  const [ready, setReady] = useState(false); // shown once the guest has opened the card
  const [broken, setBroken] = useState(false);
  const [muted, setMuted] = useState(false);

  function fadeTo(target: number, then?: () => void) {
    const audio = audioRef.current;
    if (!audio) return;
    cancelAnimationFrame(fadeRef.current);
    const from = audio.volume;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / FADE_MS);
      audio.volume = Math.min(1, Math.max(0, from + (target - from) * t));
      if (t < 1) fadeRef.current = requestAnimationFrame(step);
      else then?.();
    };
    fadeRef.current = requestAnimationFrame(step);
  }

  function play() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0;
    audio.play().then(() => fadeTo(VOLUME), () => (audio.error ? setBroken(true) : setMuted(true)));
  }

  useImperativeHandle(ref, () => ({
    // Called from the untie click, so browsers allow the sound to start.
    start() {
      // The error event can fire before hydration, so ask the element as well.
      if (broken || audioRef.current?.error) return setBroken(true);
      const wantsQuiet = localStorage.getItem(PREF_KEY) === "1";
      setMuted(wantsQuiet);
      setReady(true);
      if (!wantsQuiet) play();
    },
  }));

  function toggle() {
    const next = !muted;
    setMuted(next);
    localStorage.setItem(PREF_KEY, next ? "1" : "0");
    if (next) fadeTo(0, () => audioRef.current?.pause());
    else play();
  }

  // Go quiet when the guest switches away; carry on when they come back.
  useEffect(() => {
    function onVisibility() {
      const audio = audioRef.current;
      if (!audio || !ready || muted) return;
      if (document.hidden) audio.pause();
      else audio.play().catch(() => {});
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [ready, muted]);

  useEffect(() => {
    if (audioRef.current?.error) setBroken(true);
    return () => cancelAnimationFrame(fadeRef.current);
  }, []);

  return (
    <>
      <audio ref={audioRef} src={SRC} loop preload="metadata" onError={() => setBroken(true)} />
      {ready && !broken && (
        <button
          type="button"
          className="music-btn"
          aria-pressed={!muted}
          aria-label={muted ? "Play music" : "Mute music"}
          title={muted ? "Play music" : "Mute music"}
          onClick={toggle}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 17.5V5.5l10-2v12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <ellipse cx="6.6" cy="17.6" rx="2.6" ry="2" fill="currentColor" />
            <ellipse cx="16.6" cy="15.6" rx="2.6" ry="2" fill="currentColor" />
            {muted && <path d="M3.5 3.5l17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
          </svg>
        </button>
      )}
    </>
  );
});
