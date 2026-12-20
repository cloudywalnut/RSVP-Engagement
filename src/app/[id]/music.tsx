"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

// The madeh at public/audio/madeh.mp3. If the file is missing or can't play,
// the button never shows and the card works exactly as before.
const SRC = "/audio/madeh.mp3";
const VOLUME = 0.3;
const FADE_MS = 2500;
const PREF_KEY = "invite-music-muted";
// Browsers only let sound start after the guest touches the page, so the music
// tries to play as soon as the card loads and otherwise starts on the first tap anywhere.
const UNLOCK_EVENTS = ["pointerdown", "touchend", "keydown"] as const;

export type MusicHandle = { start: () => void };

export const Music = forwardRef<MusicHandle>(function Music(_, ref) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRef = useRef<number>(0);
  const playingRef = useRef(false);
  const [broken, setBroken] = useState(false);
  const [playing, setPlaying] = useState(false);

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

  function setOn(on: boolean) {
    playingRef.current = on;
    setPlaying(on);
  }

  function play() {
    const audio = audioRef.current;
    if (!audio || playingRef.current) return;
    if (audio.error) return setBroken(true);
    audio.volume = 0;
    audio.play().then(
      () => {
        setOn(true);
        fadeTo(VOLUME);
      },
      () => audio.error && setBroken(true), // blocked until a tap: the unlock listeners retry
    );
  }

  const wantsQuiet = () => localStorage.getItem(PREF_KEY) === "1";

  useImperativeHandle(ref, () => ({
    // Called from the untie click; a no-op if the music is already playing.
    start() {
      if (!wantsQuiet()) play();
    },
  }));

  function toggle() {
    if (playingRef.current) {
      localStorage.setItem(PREF_KEY, "1");
      setOn(false);
      fadeTo(0, () => audioRef.current?.pause());
    } else {
      localStorage.setItem(PREF_KEY, "0");
      play();
    }
  }

  // Start right away if the browser allows it, else on the guest's first touch.
  // A tap on the music button itself is left to toggle().
  useEffect(() => {
    if (audioRef.current?.error) return setBroken(true);
    function unlock(event: Event) {
      if ((event.target as Element | null)?.closest?.(".music-btn")) return;
      if (!wantsQuiet()) play();
      if (playingRef.current || wantsQuiet()) stop();
    }
    function stop() {
      UNLOCK_EVENTS.forEach((name) => document.removeEventListener(name, unlock, true));
    }
    UNLOCK_EVENTS.forEach((name) => document.addEventListener(name, unlock, true));
    if (!wantsQuiet()) play();
    return () => {
      stop();
      cancelAnimationFrame(fadeRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Go quiet when the guest switches away; carry on when they come back.
  useEffect(() => {
    function onVisibility() {
      const audio = audioRef.current;
      if (!audio || !playing) return;
      if (document.hidden) audio.pause();
      else audio.play().catch(() => {});
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [playing]);

  return (
    <>
      <audio ref={audioRef} src={SRC} loop preload="auto" onError={() => setBroken(true)} />
      {!broken && (
        <button
          type="button"
          className="music-btn"
          aria-pressed={playing}
          aria-label={playing ? "Mute music" : "Play music"}
          title={playing ? "Mute music" : "Play music"}
          onClick={toggle}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 17.5V5.5l10-2v12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <ellipse cx="6.6" cy="17.6" rx="2.6" ry="2" fill="currentColor" />
            <ellipse cx="16.6" cy="15.6" rx="2.6" ry="2" fill="currentColor" />
            {!playing && <path d="M3.5 3.5l17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
          </svg>
        </button>
      )}
    </>
  );
});
