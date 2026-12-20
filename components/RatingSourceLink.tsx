import { ExternalLink } from "lucide-react";
import { ratingSourceLabel } from "@/lib/rating";
import type { Company } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Проверяемая ссылка на источник отзывов: без неё «открытый рейтинг» был бы просто подписью. */
export function RatingSourceLink({ company, className }: { company: Company; className?: string }) {
  const label = ratingSourceLabel(company.ratingSource);
  if (!company.ratingSourceUrl) {
    return <span className={className}>{label}</span>;
  }
  return (
    <a
      href={company.ratingSourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      title="Открыть источник отзывов"
      aria-label={`Открыть источник отзывов: ${label} для ${company.name}`}
      className={cn("inline-flex items-center gap-1 text-teal underline-offset-2 hover:underline", className)}
    >
      {label}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
    </a>
  );
}
