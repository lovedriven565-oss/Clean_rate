"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";

const DESKTOP_QUERY = "(min-width: 1024px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const VIDEO_SRC = "https://chistolab.pro/media/hero-protocols-loop.mp4";
const POSTER_SRC = "/covers/hero-protocols-poster-640.webp";

/**
 * Живая витрина hero: короткая немая ИИ-нарезка реальных сценариев очистки.
 * Видео подключается только на desktop и только без reduced-motion/Save-Data;
 * до готовности остаётся лёгкий poster без сдвига раскладки.
 */
export function HeroProtocolVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const userPausedRef = useRef(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [canPlay, setCanPlay] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    const update = () => {
      setIsDesktop(desktop.matches);
      setMotionAllowed(!reducedMotion.matches && !connection?.saveData);
    };

    update();
    desktop.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isDesktop || !motionAllowed) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!userPausedRef.current) void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: 0.15 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [isDesktop, motionAllowed]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      userPausedRef.current = false;
      void video.play().catch(() => undefined);
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  };

  return (
    <>
      <div
        aria-hidden
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${POSTER_SRC})` }}
      />
      {isDesktop && motionAllowed && (
        <video
          ref={videoRef}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${canPlay ? "opacity-100" : "opacity-0"}`}
          src={VIDEO_SRC}
          poster={POSTER_SRC}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          tabIndex={-1}
          onCanPlay={() => setCanPlay(true)}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-ink/10" />
      <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-ink/65 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
          <span className="size-1.5 rounded-full bg-lime" aria-hidden />
          Иллюстрации процесса
          {isDesktop && motionAllowed && (
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={isPlaying ? "Пауза фонового видео" : "Воспроизвести фоновое видео"}
              className="ml-1 grid size-6 place-items-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/20"
            >
              {isPlaying ? <Pause className="size-3" aria-hidden /> : <Play className="size-3 fill-white" aria-hidden />}
            </button>
          )}
        </span>
        <a
          href="#videolab"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-lime px-3.5 text-xs font-bold text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        >
          Смотреть разборы
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </div>
    </>
  );
}
