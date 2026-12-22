import Link from "next/link";
import { ArrowRight, Beaker, FlaskConical, Microscope, ShieldCheck, Wrench } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { editorialKindLabel, editorialPath } from "@/lib/editorial";
import type { EditorialArticle, EditorialKind } from "@/lib/editorial/types";
import { absoluteUrl } from "@/lib/site";
import { serializeJsonLd } from "@/lib/solutions/structured-data";

function KindIcon({ kind, className }: { kind: EditorialKind; className?: string }) {
  const Icon = kind === "ingredient" ? FlaskConical : kind === "product" ? Beaker : Wrench;
  return <Icon aria-hidden className={className} />;
}

export function EditorialHubPage({
  title,
  description,
  eyebrow,
  heroText,
  path,
  groups,
}: {
  title: string;
  description: string;
  eyebrow: string;
  heroText: string;
  path: string;
  groups: { title: string; text: string; articles: EditorialArticle[] }[];
}) {
  const articles = groups.flatMap((group) => group.articles);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: absoluteUrl(path),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: articles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(editorialPath(article)),
        name: article.title,
      })),
    },
  };

  return (
    <main id="content" className="flex-1 bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <section className="bg-fresh relative overflow-hidden border-b border-border">
        <div aria-hidden className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-brand/14 to-transparent" />
        <div className="container relative py-10 sm:py-16">
          <Breadcrumbs items={[{ label: "Главная", href: "/" }, { label: title }]} />
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/8 px-3 py-1.5 text-xs font-bold text-teal">
                <Microscope aria-hidden className="size-4" />
                {eyebrow}
              </div>
              <h1 className="mt-5 max-w-4xl font-display text-3xl font-bold leading-[1.06] tracking-[-0.04em] text-foreground sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">{heroText}</p>
            </div>
            <div className="data-surface rounded-panel border border-teal/18 p-5 shadow-card sm:p-6">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-control bg-teal text-white">
                  <ShieldCheck aria-hidden className="size-5" />
                </span>
                <div>
                  <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Редакционный принцип</p>
                  <p className="mt-2 text-sm leading-7 text-foreground/82">
                    Сначала материал и документ производителя, потом химия. Мы специально показываем не только «где работает», но и «где нельзя» — именно там обычно начинается испорченная поверхность.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {groups.map((group) => (
        <section key={group.title} className="container py-10 sm:py-14">
          <div className="max-w-3xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.18em] text-teal">{group.articles.length} материалов</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">{group.title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">{group.text}</p>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.articles.map((article) => (
              <Link key={article.slug} prefetch={false} href={editorialPath(article)} className="group data-surface flex min-h-[240px] flex-col rounded-panel border border-border p-5 shadow-card transition-transform hover:-translate-y-1 hover:border-teal/35">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-foreground/75">
                    <KindIcon kind={article.kind} className="size-4 text-teal" />
                    {editorialKindLabel(article.kind)}
                  </span>
                  <span className="font-data text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">гайд</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold leading-tight tracking-tight text-foreground group-hover:text-teal">{article.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{article.teaser}</p>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm font-semibold text-teal">Читать прямой ответ</span>
                  <ArrowRight aria-hidden className="size-4 text-teal transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
