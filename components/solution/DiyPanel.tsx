import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowUpRight, FlaskConical, Hand, ShieldCheck, ShoppingCart, Wallet } from "lucide-react";
import { seedProducts } from "@/db/seed-data";
import { buildHumanSafetyBadge, findSeedProduct } from "@/lib/ph";
import type { Brand, PriceEstimate, Solution } from "@/lib/types";
import type { CompanyTrustContact } from "@/lib/companies/contact";
import { SURFACE_LABELS } from "@/lib/solutions/meta";
import { cn } from "@/lib/utils";
import { editorialPath, getEditorialArticle } from "@/lib/editorial";
import { DiyChecklist } from "./DiyChecklist";
import { DeferredDiyEscalation, DeferredRescueCalculator, DeferredSolutionVideo } from "./DeferredActionIslands";
import { WarningList } from "./WarningList";
import { TrackedOutboundLink } from "@/components/analytics/TrackedOutboundLink";


function stepPlaceholders(total: number, shown: number) {
  return Array.from({ length: Math.max(0, total - shown) }, (_, index) => ({ order: shown + index + 1, instruction: "" }));
}

/** Калькулятору и эскалации не нужны шаги/источники: уменьшаем дублирование протокола в RSC-пayload каждого островка. */
function toActionSolution(solution: Solution): Solution {
  return {
    ...solution,
    diySteps: [],
    warnings: [],
    searchKeywords: [],
    recommendedProducts: [],
    videoUrl: undefined,
    reviewedBy: undefined,
    sources: undefined,
  };
}

/** Для готового mp4 плееру нужны только первые 3 шага краткого гайда; полный сторис-плеер сохраняет полный протокол. */
function toVideoSolution(solution: Solution): Solution {
  if (!solution.videoUrl) return solution;
  const shown = Math.min(3, solution.diySteps.length);
  return {
    ...solution,
    diySteps: [...solution.diySteps.slice(0, shown), ...stepPlaceholders(solution.diySteps.length, shown)],
    warnings: solution.warnings.slice(0, 1),
    searchKeywords: [],
    recommendedProducts: [],
    reviewedBy: undefined,
    sources: undefined,
  };
}

export function DiyPanel({
  solution,
  brands,
  estimates,
  companies,
  dealerSlot,
}: {
  solution: Solution;
  brands: Brand[];
  estimates: PriceEstimate[];
  companies: CompanyTrustContact[];
  /** Серверный рекламный слот dealer.local_partner — рендерится после блока средств. */
  dealerSlot?: ReactNode;
}) {
  const products = solution.recommendedProducts ?? [];
  const recommended = products.filter((p) => p.role === "recommended");
  const alternatives = products.filter((p) => p.role === "alternative");
  const brandBySlugOrId = (id?: string) => brands.find((b) => b.id === id || b.slug === id);
  const surfaceTarget = solution.material ?? SURFACE_LABELS[solution.surface].toLowerCase();
  const actionSolution = toActionSolution(solution);
  const videoSolution = toVideoSolution(solution);

  return (
    <section
      id="diy"
      aria-labelledby="diy-title"
      className="data-surface scroll-mt-32 flex h-full min-w-0 flex-col rounded-panel p-6 sm:p-8"
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal">
            <Hand className="h-3.5 w-3.5" />
            Путь 1
          </span>
          <h2 id="diy-title" className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
            Сделать самому
          </h2>
        </div>
        {solution.diyCostNote && (
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex">
            <Wallet className="h-3.5 w-3.5" />
            {solution.diyCostNote}
          </span>
        )}
      </header>

      {solution.diySteps[0] && (
        <div className="mt-6 rounded-control border border-lime/40 bg-lime/12 p-4">
          <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-ink/70">
            Первое действие сейчас
          </p>
          <p className="mt-2 text-sm font-semibold leading-6 text-foreground">
            {solution.diySteps[0].instruction}
          </p>
          {solution.diySteps[0].tip && (
            <p className="mt-1.5 text-xs leading-5 text-ink/65">{solution.diySteps[0].tip}</p>
          )}
        </div>
      )}

      {/* «Не делайте» сразу после первого действия: пользователь в стрессе сначала понимает,
          что сделать, а затем — как не усугубить повреждение. */}
      <WarningList warnings={solution.warnings} className="mt-4" />

      {/* Видео-иллюстрация и краткий разбор рядом с запретами — до калькулятора и текстового чек-листа */}
      <DeferredSolutionVideo solution={videoSolution} brands={videoSolution.videoUrl ? [] : brands} />

      {/* Интерактивный калькулятор: Спасти самому или вызвать мастера за 10 секунд */}
      <DeferredRescueCalculator solution={actionSolution} estimates={estimates} companies={companies} />

      <div id="diy-steps" className="scroll-mt-32">
        <DiyChecklist slug={solution.slug} steps={solution.diySteps} />
      </div>

      {/* Мостик к мастеру сразу после шагов: момент, когда читатель решает, справится ли сам */}
      <DeferredDiyEscalation solution={actionSolution} estimates={estimates} companies={companies} />

      {solution.diyCostNote && (
        <p className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground sm:hidden">
          <Wallet className="h-3.5 w-3.5" />
          {solution.diyCostNote}
        </p>
      )}

      {products.length > 0 && (
        <div id="diy-products" className="mt-8 scroll-mt-32 border-t border-border/70 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">
                Средства из инструкции
              </h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Перед применением проверьте инструкцию производителя и ограничения для материала.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-star/30 bg-star/15 px-3 py-1 text-xs font-semibold text-star">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              Материал: {surfaceTarget}
            </span>
          </div>

          <ul className="mt-4 space-y-2.5">
            {[...recommended, ...alternatives].map((product) => {
              const brand = brandBySlugOrId(product.brandId);
              const seedProduct = findSeedProduct(product, seedProducts);
              const safetyBadge = buildHumanSafetyBadge({
                product: seedProduct,
                surface: solution.surface,
                solution,
                note: product.note,
              });
              const [noteProduct, ...noteRest] = product.note?.split("—") ?? [];
              const rawCompatibilityNote = noteRest.join("—").trim();
              const compatibilityNote = rawCompatibilityNote
                ? rawCompatibilityNote.charAt(0).toUpperCase() + rawCompatibilityNote.slice(1)
                : "";
              const label = product.productName ?? noteProduct?.trim() ?? seedProduct?.name ?? brand?.name ?? "Средство";
              const productGuide = seedProduct ? getEditorialArticle("product", seedProduct.slug) : undefined;
              const detailHref = productGuide ? editorialPath(productGuide) : brand ? `/brands/${brand.slug}` : null;
              const detailLabel = productGuide ? "Проверенный гид по совместимости" : brand ? `Профиль бренда ${brand.name}` : "";
              const buyUrl = brand && brand.affiliateUrl !== "#" ? brand.affiliateUrl : null;
              const isPrimary = product.role === "recommended";
              const roleLabel = isPrimary ? "Основной состав" : "Альтернатива";

              return (
                <li
                  key={product.id ?? label}
                  className="group flex flex-col gap-3 rounded-control border border-border/80 bg-muted/30 p-4 transition-colors hover:border-teal/30 hover:bg-card sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          isPrimary
                            ? "inline-flex items-center rounded-full bg-teal/12 px-2.5 py-0.5 text-[11px] font-semibold text-teal"
                            : "inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        }
                      >
                        {roleLabel}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          safetyBadge.className,
                        )}
                      >
                        {safetyBadge.light === "red" ? (
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden />
                        ) : safetyBadge.light === "yellow" ? (
                          <FlaskConical className="h-3 w-3 shrink-0" aria-hidden />
                        ) : (
                          <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden />
                        )}
                        {safetyBadge.label}
                      </span>
                    </div>

                    {detailHref ? (
                      <Link href={detailHref} className="mt-2 block">
                        <span className="block text-sm font-semibold text-foreground transition-colors group-hover:text-teal">
                          {label}
                        </span>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-foreground">
                          {detailLabel}
                          <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </Link>
                    ) : (
                      <div className="mt-2">
                        <span className="block text-sm font-semibold text-foreground">{label}</span>
                      </div>
                    )}

                    {compatibilityNote && (
                      <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{compatibilityNote}</p>
                    )}

                    {safetyBadge.prohibitedLabels.length > 0 && (
                      <p className="mt-1.5 text-[11px] text-muted-foreground">
                        Не применять на: <span className="font-medium text-danger">{safetyBadge.prohibitedLabels.join(", ")}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {brand && (
                      <Link
                        href={`/brands/${brand.slug}`}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-card/70 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-teal/30 hover:text-foreground"
                      >
                        О бренде
                      </Link>
                    )}
                    {brand && buyUrl && safetyBadge.verdict !== "forbidden" && (
                      <TrackedOutboundLink
                        outbound={{ entityType: "brand", entityId: brand.id, placement: "solution.diy_products", solutionId: solution.slug }}
                        rel="sponsored nofollow noopener"
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-teal/25 bg-teal/10 px-3.5 text-xs font-semibold text-teal transition-colors hover:bg-teal hover:text-teal-foreground active:scale-[0.98]"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Купить
                      </TrackedOutboundLink>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Кнопки «Купить» ведут на официальные сайты брендов и маркетплейсы. По ним платформа может получать партнёрское вознаграждение. Дилеров и наличие в вашем городе смотрите на странице бренда.
          </p>
          {dealerSlot}
        </div>
      )}
    </section>
  );
}
