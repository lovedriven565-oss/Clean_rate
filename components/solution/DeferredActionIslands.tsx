"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType } from "react";
import type { Brand, PriceEstimate, Solution } from "@/lib/types";
import type { CompanyTrustContact } from "@/lib/companies/contact";

interface ActionIslandProps {
  solution: Solution;
  estimates: PriceEstimate[];
  companies: CompanyTrustContact[];
}


interface VideoIslandProps {
  solution: Solution;
  brands: Brand[];
}

const LazySolutionVideo = dynamic(
  () => import("./SolutionVideo").then((module) => module.SolutionVideo),
  { ssr: false },
) as ComponentType<VideoIslandProps>;

const LazyRescueCalculator = dynamic(
  () => import("./RescueCalculator").then((module) => module.RescueCalculator),
  { ssr: false },
) as ComponentType<ActionIslandProps>;

const LazyDiyEscalation = dynamic(
  () => import("./DiyEscalation").then((module) => module.DiyEscalation),
  { ssr: false },
) as ComponentType<ActionIslandProps>;

function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near) return;
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  return { ref, near };
}

function IslandFallback({ label, tall = false }: { label: string; tall?: boolean }) {
  return (
    <div
      className={`mt-8 flex items-center rounded-control border border-border/70 bg-muted/20 px-5 text-sm text-muted-foreground ${tall ? "min-h-80" : "min-h-28"}`}
    >
      {label}
    </div>
  );
}


export function DeferredSolutionVideo(props: VideoIslandProps) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div ref={ref}>
      {near ? <LazySolutionVideo {...props} /> : <IslandFallback tall label="Подготавливаем короткую иллюстрацию процесса…" />}
    </div>
  );
}

export function DeferredRescueCalculator(props: ActionIslandProps) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div ref={ref}>
      {near ? <LazyRescueCalculator {...props} /> : <IslandFallback tall label="Подготавливаем быстрый выбор сценария…" />}
    </div>
  );
}

export function DeferredDiyEscalation(props: ActionIslandProps) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div ref={ref}>
      {near ? <LazyDiyEscalation {...props} /> : <IslandFallback label="Подготавливаем проверку «самому или мастеру»…" />}
    </div>
  );
}
