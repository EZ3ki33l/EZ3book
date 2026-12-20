"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const motionAllowed = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Intro() {
  const allowed = useSyncExternalStore(subscribe, motionAllowed, () => false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const skip = () => setDone(true);
    window.addEventListener("keydown", skip);
  }, []);

  if (!allowed || done) return null;
  return (
    <div
      role="presentation"
      aria-hidden="true"
      className="intro"
      onClick={() => setDone(true)}
      onAnimationEnd={() => setDone(true)}
    >
      EZ3KI33L
    </div>
  );
}
