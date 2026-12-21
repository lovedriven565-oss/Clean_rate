"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import styles from "./hero-snowfall.module.css";

const HeroSnowfall = dynamic(
  () => import("@/components/home/HeroSnowfall").then((module) => module.HeroSnowfall),
  { ssr: false, loading: () => <StaticSnowfallGlow /> },
);

function StaticSnowfallGlow() {
  return (
    <div className={`${styles.root} ${styles.static}`} aria-hidden="true">
      <div className={styles.frost} />
    </div>
  );
}

/** Снег первого экрана только для desktop: на мобильных не тратим GPU/батарею, вместо снега там уже есть видео-витрина. */
export function HeroSnowfallLazy() {
  const [desktop, setDesktop] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    const update = () => {
      setDesktop(desktopQuery.matches);
      setMotionAllowed(!reducedMotionQuery.matches && !connection?.saveData);
    };

    update();
    desktopQuery.addEventListener("change", update);
    reducedMotionQuery.addEventListener("change", update);
    return () => {
      desktopQuery.removeEventListener("change", update);
      reducedMotionQuery.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!desktop || !motionAllowed) return;

    const requestIdle = (window as Window & { requestIdleCallback?: (callback: () => void) => void }).requestIdleCallback;
    const schedule = requestIdle ?? ((callback: () => void) => window.setTimeout(callback, 350));
    const start = () => schedule(() => setEnabled(true));

    if (document.readyState === "complete") start();
    else {
      window.addEventListener("load", start, { once: true });
      return () => window.removeEventListener("load", start);
    }
  }, [desktop, motionAllowed]);

  if (!desktop) return null;
  if (!motionAllowed || !enabled) return <StaticSnowfallGlow />;
  return <HeroSnowfall />;
}
