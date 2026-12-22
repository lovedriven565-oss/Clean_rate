import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Beaker,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  FlaskConical,
  Microscope,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
  Wrench,
  XCircle,
} from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShareButton } from "@/components/ShareButton";
import { editorialHubPath, editorialKindLabel, editorialPath, getRelatedEditorialArticles } from "@/lib/editorial";
import type { EditorialArticle } from "@/lib/editorial/types";
import { absoluteUrl } from "@/lib/site";
import type { Solution } from "@/lib/types";
import { cn } from "@/lib/utils";

function KindIcon({ kind, className }: { kind: EditorialArticle["kind"]; className?: string }) {
  const Icon = kind === "ingredient" ? FlaskConical : kind === "product" ? Beaker : Wrench;
  return <Icon aria-hidden className={className} />;
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="max-w-3xl">
      <p className="font-data text-[11px] font-bold uppercase tracking-[0.18em] text-teal">{eyebrow}</p>
      <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">{title}</h2>
      {text && <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">{text}</p>}
    </div>
  );
}

function CardList({ items, danger = false }: { items: string[]; danger?: boolean }) {
  const Icon = danger ? XCircle : CheckCircle2;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", danger ? "text-destructive" : "text-teal")} />
          <span className="text-sm leading-6 text-foreground/86">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function EditorialArticlePage({
  article,
  solutions,
}: {
  article: EditorialArticle;
  solutions: Solution[];
}) {
  const path = editorialPath(article);
  const url = absoluteUrl(path);
  const relatedArticles = getRelatedEditorialArticles(article);
  const comparison = article.comparison;
  const linkedSolutions = article.solutionSlugs
    .map((slug) => solutions.find((solution) => solution.slug === slug))
    .filter((solution): solution is Solution => Boolean(solution));

  return (
    <main id="content" className="flex-1 bg-background">
      <section className="bg-fresh relative overflow-hidden border-b border-border">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-brand/12 to-transparent" />
        <div className="container relative py-8 sm:py-14">
          <Breadcrumbs
            items={[
              { label: "Главная", href: "/" },
              { label: article.kind === "appliance" ? "Техника" : "Средства и химия", href: editorialHubPath(article.kind) },
              { label: article.title },
            ]}
          />

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/8 px-3 py-1.5 text-xs font-bold text-teal">
                <KindIcon kind={article.kind} className="size-4" />
                {article.eyebrow}
              </div>

              <div className="data-surface mt-5 rounded-panel border border-teal/18 p-4 shadow-card sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-teal text-white sm:size-10">
                    <Sparkles aria-hidden className="size-5" />
                  </span>
                  <div>
                    <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Прямой ответ</p>
                    <p className="mt-1.5 text-sm font-semibold leading-6 text-foreground sm:text-base sm:leading-7">{article.directAnswer}</p>
                  </div>
                </div>
              </div>

              <h1 className="mt-5 max-w-4xl font-display text-3xl font-bold leading-[1.06] tracking-[-0.04em] text-foreground sm:text-5xl">
                {article.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">{article.teaser}</p>
            </div>

            <aside className="data-surface rounded-panel border border-border p-5 shadow-card lg:sticky lg:top-24">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Паспорт материала</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{editorialKindLabel(article.kind)}</p>
                </div>
                <span className="inline-flex size-11 items-center justify-center rounded-control bg-ink text-brand">
                  <Microscope aria-hidden className="size-5" />
                </span>
              </div>
              <dl className="mt-5 grid grid-cols-1 gap-3">
                {article.facts.map((fact) => (
                  <div key={`${fact.label}-${fact.value}`} className="rounded-control border border-border/80 bg-background/70 px-4 py-3">
                    <dt className="text-xs font-semibold text-muted-foreground">{fact.label}</dt>
                    <dd className="mt-1 font-data text-sm font-bold text-foreground">{fact.value}</dd>
                    {fact.note && <dd className="mt-1 text-xs leading-5 text-muted-foreground">{fact.note}</dd>}
                  </div>
                ))}
              </dl>
              <div className="mt-5 border-t border-border pt-4">
                <ShareButton url={url} title={article.title} text={article.metaDescription} />
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="container py-10 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHeading eyebrow="Контекст" title="Что здесь важно понять" />
            <div className="mt-5 space-y-4">
              {article.intro.map((paragraph) => (
                <p key={paragraph.slice(0, 80)} className="text-base leading-8 text-foreground/84">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          {comparison && (
            <div className="data-surface overflow-hidden rounded-panel border border-border shadow-card">
              <div className="border-b border-border bg-ink px-5 py-4 text-ink-foreground">
                <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-brand">Таблица выбора</p>
                <h2 className="mt-1 font-display text-xl font-bold tracking-tight">{comparison.caption}</h2>
              </div>
              <div>
                <table className="block w-full border-collapse text-left text-sm sm:table sm:table-fixed">
                  <thead className="hidden sm:table-header-group">
                    <tr className="border-b border-border bg-secondary/60">
                      {comparison.columns.map((column) => (
                        <th key={column} scope="col" className="px-4 py-3 font-bold text-foreground sm:px-3 xl:px-4">{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="block space-y-3 sm:table-row-group sm:space-y-0">
                    {comparison.rows.map((row) => (
                      <tr key={row.join("|")} className="block overflow-hidden rounded-control border border-border/80 bg-background/70 sm:table-row sm:rounded-none sm:border-0 sm:border-b sm:border-border/70 sm:bg-transparent sm:last:border-0">
                        {row.map((cell, index) => (
                          <td key={`${row[0]}-${index}`} className={cn("block px-4 py-3 align-top leading-6 sm:table-cell sm:px-3 sm:py-3.5 xl:px-4", index === 0 ? "font-semibold text-foreground" : "text-foreground/78")}>
                            <span className="mb-1 block font-data text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground sm:hidden">
                              {comparison.columns[index]}
                            </span>
                            <span>{cell}</span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="border-y border-border bg-secondary/35 py-10 sm:py-14 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
        <div className="container">
          <SectionHeading eyebrow="Границы применения" title="Когда работает — и когда лучше остановиться" />
          <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="data-surface rounded-panel border border-teal/18 p-5 shadow-card sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-control bg-teal text-white"><CheckCircle2 aria-hidden className="size-5" /></span>
                <h3 className="font-display text-xl font-bold tracking-tight text-foreground">Работает, если</h3>
              </div>
              <CardList items={article.worksWhen} />
            </div>
            <div className="data-surface rounded-panel border border-destructive/18 p-5 shadow-card sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-control bg-destructive text-white"><CircleAlert aria-hidden className="size-5" /></span>
                <h3 className="font-display text-xl font-bold tracking-tight text-foreground">Не работает / опасно, если</h3>
              </div>
              <CardList danger items={article.doesNotWorkWhen} />
            </div>
          </div>
        </div>
      </section>

      {article.steps?.length ? (
        <section className="container py-10 sm:py-14 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
          <SectionHeading eyebrow="Контролируемая процедура" title="Как действовать без самодельной химической рулетки" />
          <ol className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {article.steps.map((step, index) => (
              <li id={`step-${index + 1}`} key={step.title} className="data-surface relative rounded-panel border border-border p-5 shadow-card sm:p-6">
                <div className="flex items-start gap-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-data text-sm font-bold text-brand">{index + 1}</span>
                  <div>
                    <h3 className="font-display text-lg font-bold tracking-tight text-foreground">{step.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-foreground/78">{step.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="container pb-10 sm:pb-14 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            {article.sections.map((section) => (
              <article key={section.heading} className="data-surface rounded-panel border border-border p-5 shadow-card sm:p-6">
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground">{section.heading}</h2>
                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 80)} className="text-sm leading-7 text-foreground/80 sm:text-base sm:leading-8">{paragraph}</p>
                  ))}
                </div>
                {section.bullets?.length ? (
                  <ul className="mt-4 space-y-2">
                    {section.bullets.map((bullet) => (
                      <li key={bullet} className="flex gap-2 text-sm leading-6 text-foreground/78">
                        <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-panel border border-amber-500/25 bg-amber-500/8 p-5 shadow-card sm:p-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-control bg-amber-500 text-ink"><ShieldAlert aria-hidden className="size-5" /></span>
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Стоп-ошибки</h2>
              </div>
              <ul className="mt-5 space-y-3">
                {article.mistakes.map((mistake) => (
                  <li key={mistake} className="flex gap-3 text-sm leading-6 text-foreground/82">
                    <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    {mistake}
                  </li>
                ))}
              </ul>
            </div>

            {linkedSolutions.length > 0 && (
              <div className="data-surface rounded-panel border border-border p-5 shadow-card sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-10 items-center justify-center rounded-control bg-teal text-white"><ClipboardList aria-hidden className="size-5" /></span>
                  <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Связанные протоколы</h2>
                </div>
                <ul className="mt-5 space-y-3">
                  {linkedSolutions.map((solution) => (
                    <li key={solution.slug}>
                      <Link prefetch={false} href={`/solutions/${solution.slug}`} className="group flex items-start justify-between gap-3 rounded-control border border-border/80 bg-background/70 px-4 py-3 transition-colors hover:border-teal/35 hover:bg-teal/5">
                        <span>
                          <span className="block text-sm font-semibold leading-5 text-foreground group-hover:text-teal">{solution.title}</span>
                          <span className="mt-1 block text-xs leading-5 text-muted-foreground">Пошаговый протокол с запретами и точкой вызова мастера</span>
                        </span>
                        <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-teal" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className="border-y border-border bg-secondary/35 py-10 sm:py-14 [content-visibility:auto] [contain-intrinsic-size:auto_900px]">
        <div className="container grid grid-cols-1 gap-8 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <SectionHeading eyebrow="FAQ" title="Короткие ответы на частые вопросы" />
            <div className="mt-6 space-y-3">
              {article.faq.map((item) => (
                <details key={item.question} className="group rounded-panel border border-border bg-card p-5 shadow-card open:border-teal/30">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-transform group-open:rotate-90">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-7 text-foreground/78">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>

          <div className="data-surface h-fit rounded-panel border border-border p-5 shadow-card sm:p-6 lg:sticky lg:top-24">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Источники</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground">Документы, а не «мне сказали»</h2>
            <ul className="mt-5 space-y-3">
              {article.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="group flex items-start justify-between gap-3 rounded-control border border-border/80 bg-background/70 px-4 py-3 transition-colors hover:border-teal/35 hover:bg-teal/5">
                    <span>
                      <span className="block text-sm font-semibold leading-5 text-foreground group-hover:text-teal">{source.label}</span>
                      {source.note && <span className="mt-1 block text-xs leading-5 text-muted-foreground">{source.note}</span>}
                    </span>
                    <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-teal" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {relatedArticles.length > 0 && (
        <section className="container py-10 sm:py-14 [content-visibility:auto] [contain-intrinsic-size:auto_700px]">
          <SectionHeading eyebrow="Читать дальше" title="Связанные материалы первой волны" />
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedArticles.map((related) => (
              <Link key={related.slug} prefetch={false} href={editorialPath(related)} className="group data-surface rounded-panel border border-border p-5 shadow-card transition-transform hover:-translate-y-0.5 hover:border-teal/35">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-teal">
                  <KindIcon kind={related.kind} className="size-4" />
                  {editorialKindLabel(related.kind)}
                </div>
                <h3 className="mt-3 font-display text-xl font-bold leading-tight tracking-tight text-foreground group-hover:text-teal">{related.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{related.teaser}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal">
                  Открыть материал <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
