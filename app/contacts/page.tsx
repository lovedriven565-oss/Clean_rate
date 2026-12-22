import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, FileCheck2, FlaskConical, Mail, Newspaper, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import { absoluteUrl, buildOrganizationNode, pageAlternates, pageSocialMeta, ORGANIZATION_ID, SITE_CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

const title = "Контакты ChistoLab: редакция, правки и партнёрства";
const description =
  "Публичный контакт ChistoLab: info@chistolab.pro. Как прислать правку к протоколу, подтвердить данные компании, предложить источник или обсудить партнёрство.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/contacts"),
  ...pageSocialMeta("/contacts", title, description),
};

const CONTACT_TOPICS = [
  {
    icon: FlaskConical,
    title: "Правка протокола",
    text: "Укажите URL страницы, материал/поверхность, что именно неточно и документальный источник: TDS, SDS или инструкцию производителя.",
  },
  {
    icon: Building2,
    title: "Данные компании",
    text: "Пришлите ссылку на профиль, подтверждение телефона, цены, гарантии или независимых отзывов. Неподтверждённые утверждения не публикуем.",
  },
  {
    icon: Newspaper,
    title: "Исследование или цена",
    text: "Если смета устарела, приложите город, услугу, единицу измерения и публичный прайс либо понятное коммерческое предложение.",
  },
  {
    icon: ShieldCheck,
    title: "Партнёрство и реклама",
    text: "Коммерческие размещения маркируются и не влияют на рейтинг. Сначала посмотрите открытую рекламную политику — она отвечает на большинство вопросов.",
  },
];

const CHECKLIST = [
  "ссылка на страницу ChistoLab, о которой идёт речь;",
  "короткая формулировка проблемы или предложения;",
  "проверяемый источник: документ производителя, публичный прайс, официальный профиль;",
  "контакт для уточнения, если редакции нужно подтверждение.",
];

export default function ContactsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${absoluteUrl("/contacts")}#contactpage`,
        name: title,
        description,
        url: absoluteUrl("/contacts"),
        about: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Контакты", item: absoluteUrl("/contacts") },
        ],
      },
      buildOrganizationNode(),
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main id="content" className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

        <section className="bg-fresh border-b border-border">
          <div className="container py-10 sm:py-16">
            <nav aria-label="Хлебные крошки" className="text-xs text-muted-foreground">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="text-teal hover:underline">Главная</Link></li>
                <li aria-hidden>/</li>
                <li className="font-medium text-foreground">Контакты</li>
              </ol>
            </nav>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
              <div>
                <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Открытая редакция</p>
                <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.04] tracking-[-0.04em] text-foreground sm:text-5xl">
                  Один понятный адрес для правок, источников и партнёрств
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                  {SITE_NAME} не прячется за безымянной формой: любую неточность в протоколе, цене или профиле компании можно отправить напрямую редакции с проверяемым источником.
                </p>
              </div>

              <div className="data-surface rounded-panel p-6">
                <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">Прямой контакт</p>
                <a
                  href={`mailto:${SITE_CONTACT_EMAIL}?subject=${encodeURIComponent("Запрос в редакцию ChistoLab")}`}
                  className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-control bg-lime px-5 text-sm font-bold text-ink transition-transform hover:-translate-y-0.5"
                >
                  <Mail className="size-4" aria-hidden />
                  {SITE_CONTACT_EMAIL}
                </a>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Для срочной химической безопасности ориентируйтесь на этикетку средства и инструкцию производителя: email не заменяет аварийную консультацию.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="contact-topics" className="container py-10 sm:py-14">
          <div className="max-w-2xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Что писать</p>
            <h2 id="contact-topics" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Чем конкретнее запрос, тем быстрее проверка
            </h2>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {CONTACT_TOPICS.map((topic) => (
              <article key={topic.title} className="data-surface rounded-panel p-5">
                <span className="grid size-10 place-items-center rounded-full bg-teal/10 text-teal">
                  <topic.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-foreground">{topic.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{topic.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="correction-checklist" className="container pb-10 sm:pb-14">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="data-surface rounded-panel p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <FileCheck2 className="size-4" aria-hidden />
                Правка без лишних писем
              </p>
              <h2 id="correction-checklist" className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Что приложить к сообщению
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-muted-foreground">
                {CHECKLIST.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-teal" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-panel border border-teal/25 bg-teal/8 p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Почему мы просим источник
              </h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                ChistoLab позиционируется как проверяемая лаборатория решений, а не сборник бытовых советов. Поэтому химические ограничения, цены, рейтинги и факты о компаниях меняются только при наличии документа или публичного подтверждения.
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Если данные нельзя проверить, редакция честно убирает их или помечает как неподтверждённые — это важнее красивой карточки.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/solutions/methodology" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-ink-foreground">
                  Методика протоколов
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/advertising" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground">
                  Рекламная политика
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="contact-routes" className="container pb-16 sm:pb-24">
          <div className="data-surface rounded-panel p-6 sm:p-8">
            <h2 id="contact-routes" className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Быстрые маршруты вместо письма
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Link href="/for-partners" className="group rounded-control border border-border bg-background p-4 transition-colors hover:border-teal/40">
                <span className="font-semibold text-foreground group-hover:text-teal">Разместить компанию</span>
                <span className="mt-1 block text-sm leading-5 text-muted-foreground">Форма для клининговых компаний Минска и Москвы.</span>
              </Link>
              <Link href="/for-brands" className="group rounded-control border border-border bg-background p-4 transition-colors hover:border-teal/40">
                <span className="font-semibold text-foreground group-hover:text-teal">Предложить бренд</span>
                <span className="mt-1 block text-sm leading-5 text-muted-foreground">Для производителей и дилеров химии или техники.</span>
              </Link>
              <Link href="/ceny" className="group rounded-control border border-border bg-background p-4 transition-colors hover:border-teal/40">
                <span className="font-semibold text-foreground group-hover:text-teal">Проверить цены</span>
                <span className="mt-1 block text-sm leading-5 text-muted-foreground">Открытая карта ориентиров стоимости по услугам и задачам.</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
