import type { Solution, SolutionProblemType, SolutionSurface } from "@/lib/types";

/** Минимальная карточка протокола для клиентских секций главной — без шагов и редакционных полей. */
export interface HomeSolutionCard {
  id: string;
  slug: string;
  title: string;
  problemType: SolutionProblemType;
  surface: SolutionSurface;
  status: Solution["status"];
  stepCount: number;
  videoUrl?: string;
}
