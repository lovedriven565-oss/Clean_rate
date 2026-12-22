import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, BarChart3, CircleDollarSign, Database, FileSearch, ShieldAlert } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Методология рейтинга";
const description = "Как рассчитывается органический рейтинг компаний и почему платное размещение не влияет на оценку.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/rating/methodology"),
  ...pageSocialMeta("/rating/methodology", title, description),
};

const factors = [
  {
    icon: BarChart3,
    value: "75%",
    title: "Оценка источника",
    description: "Нормализованная оценка из опубликованного внешнего источника отзывов.",
  },
  {
    icon: Database,
    value: "15%",
    title: "Объём отзывов",
    description: "Логарифмический коэффициент доверия: первые отзывы важны, но количество не покупает лидерство автоматически.",
  },
  {
    icon: BadgeCheck,
    value: "10%",
    title: "Проверка и профиль",
    description: "До 5% за подтверждение компании и до 5% за полноту полезных данных.",
  },
];

export default function RatingMethodologyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main id="content" className="flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "Рейтинг компаний", item: absoluteUrl("/rating") },
                { "@type": "ListItem", position: 3, name: "Методология", item: absoluteUrl("/rating/methodology") },
              ],
            }).replace(/</g, "\\u003c"),
          }}
        />
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-16 sm:py-24">
            <Breadcrumbs
              items={[
                { label: "Главная", href: "/" },
                { label: "Рейтинг компаний", href: "/rating" },
                { label: "Методология" },
              ]}
            />
            <Link href="/rating" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <ArrowLeft className="h-4 w-4" />
              Вернуться к рейтингу
            </Link>
            <span className="mt-10 block text-xs font-bold uppercase tracking-[0.2em] text-primary">Открытая формула</span>
            <h1 className="mt-3 max-w-4xl font-display text-4xl font-bold tracking-[-0.045em] text-foreground sm:text-6xl">
              Рейтинг нельзя купить
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              Органический балл формируется только для компаний с опубликованной оценкой и отзывами из указанного источника.
              Для рынков BY/RU основной источник — Яндекс; Google используется, если яндекс-строки нет.
              Коммерческое размещение хранится отдельно и не участвует в вычислении.
            </p>
          </div>
        </section>

        <section className="container py-16 sm:py-24">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {factors.map((factor) => (
              <article key={factor.title} className="data-surface rounded-panel border border-border p-7">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-control bg-primary/10 text-primary">
                    <factor.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-3xl font-bold text-primary">{factor.value}</span>
                </div>
                <h2 className="mt-8 font-display text-xl font-bold text-foreground">{factor.title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{factor.description}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 data-surface rounded-panel p-7 sm:p-10">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-primary/10 text-primary">
                <CircleDollarSign className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground">Что получает платный партнёр</h2>
                <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">
                  Только явно маркированную видимость: рекламный блок, расширенный материал или кампанию. Партнёрство не меняет оценку,
                  число отзывов, статус источника и органический балл.{" "}
                  <Link href="/advertising" className="font-semibold text-teal hover:underline">Подробнее — в рекламной политике</Link>.
                </p>
              </div>
            </div>
          </div>


          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <article className="data-surface rounded-panel border border-border p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-control bg-teal/10 text-teal">
                <FileSearch className="h-5 w-5" />
              </span>
              <h2 className="mt-5 font-display text-xl font-bold text-foreground">Что означает «профиль проверен»</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Редакция сверила базовые данные карточки и контактный канал с информацией, предоставленной компанией или опубликованной
                в проверяемом источнике. Это не лицензия, не аудит юрлица и не гарантия качества конкретной услуги.
              </p>
            </article>
            <article className="data-surface rounded-panel border border-border p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-control bg-star/15 text-star">
                <ShieldAlert className="h-5 w-5" />
              </span>
              <h2 className="mt-5 font-display text-xl font-bold text-foreground">Что означает подтверждение бренда</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Отметка об использовании техники или химии означает наличие проверяемого подтверждения связи компании и бренда.
                Она не делает компанию официальным сервисным центром или авторизованным представителем производителя, если это не указано отдельно.
              </p>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
