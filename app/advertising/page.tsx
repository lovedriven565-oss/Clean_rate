import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Ban,
  CircleDollarSign,
  Eye,
  FileCheck2,
  FlaskConical,
  MousePointerClick,
  Radar,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Рекламная политика";
const socialTitle = "Рекламная политика ChistoLab";
const description =
  "Открытые правила рекламы ChistoLab: маркировка, независимость рейтинга, химический допуск продуктов, viewability и честные ограничения статистики.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/advertising"),
  ...pageSocialMeta("/advertising", socialTitle, description),
};

const principles = [
  {
    icon: Scale,
    title: "Рейтинг не продаётся",
    text: "Оплата не меняет органический порядок компаний, оценку, число отзывов, статус источника и выводы протоколов. Коммерческий блок всегда существует отдельно от расчёта.",
  },
  {
    icon: FlaskConical,
    title: "Продукт должен подходить задаче",
    text: "Спонсорское средство проходит проверку pH, поверхности, материала и источника совместимости. Если документов производителя нет или продукт не подходит, слот остаётся пустым.",
  },
  {
    icon: BadgeCheck,
    title: "Маркировка без тонких мест",
    text: "На каждом платном размещении есть видимое слово «Реклама». Для показа на рынке РФ требуется erid. Реклама не размещается в hero, внутри таблицы органического рейтинга и не маскируется под редакционный выбор.",
  },
  {
    icon: Ban,
    title: "Нет выдуманной статистике",
    text: "В отчёт не попадают шаблонные демонстрационные числа. Если данных мало, мы честно называем это пилотом и не превращаем единичные события в обещание масштаба.",
  },
];

const measurementSteps = [
  {
    icon: Eye,
    metric: "≥50% / 1с",
    title: "Показ",
    text: "Impression записывается только после фактической видимости: не меньше половины рекламного блока в viewport непрерывно не менее секунды.",
  },
  {
    icon: MousePointerClick,
    metric: "/go",
    title: "Переход",
    text: "Клик фиксируется сервером до redirect. Внешний адрес нельзя подменить параметром: цель разрешается по id компании, бренда, товара или кампании из каталога.",
  },
  {
    icon: Radar,
    metric: "без шума",
    title: "Фильтрация шума",
    text: "Очевидные сканеры, headless-проверки и технические probe-запросы не считаются спросом или действием пользователя. User-agent используется транзитно и не сохраняется в событии.",
  },
];

const buyerCan = [
  "Купить время размещения нативного слота в конкретном контексте",
  "Получить отчёт по фактическим видимым показам и переходам",
  "Проверить продукт на допуск к конкретной поверхности по документам",
  "Выбрать измеримое действие: переход к дилеру, запрос прайса, демо или обучение",
];

const buyerCanNot = [
  "Купить место в органическом рейтинге или изменить оценку",
  "Убрать маркировку «Реклама» или обойти erid для РФ",
  "Разместить неподходящий продукт против данных совместимости",
  "Получить гарантию кликов, звонков, продаж или охвата, которого платформа ещё не доказала",
];

export default function AdvertisingPolicyPage() {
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
                { "@type": "ListItem", position: 2, name: "Рекламная политика", item: absoluteUrl("/advertising") },
              ],
            }).replace(/</g, "\\u003c"),
          }}
        />

        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div aria-hidden className="absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,hsl(var(--border)/0.35)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.35)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_70%_20%,black,transparent_65%)]" />
          <div className="container relative grid grid-cols-1 gap-10 py-14 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <Breadcrumbs items={[{ label: "Главная", href: "/" }, { label: "Рекламная политика" }]} />
              <span className="mt-8 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/10 px-3.5 py-1.5 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
                <ShieldCheck className="h-3.5 w-3.5" />
                открытые правила монетизации
              </span>
              <h1 className="mt-5 max-w-4xl font-display text-4xl font-bold tracking-[-0.045em] text-foreground sm:text-6xl">
                Видимость продаётся. Доверие — нет.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                Эта страница фиксирует, как ChistoLab отделяет редакционные рекомендации от рекламы,
                какие продукты допускаются к спонсорским слотам и как измеряется результат пилота.
              </p>
            </div>

            <aside className="data-surface rounded-panel p-6 sm:p-7">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">принцип отчётности</p>
              <div className="mt-5 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-4">
                <span className="font-data text-3xl font-bold text-teal">0</span>
                <p className="text-sm leading-5 text-muted-foreground">шаблонных показов и кликов в партнёрской статистике</p>
                <span className="font-data text-3xl font-bold text-teal">2</span>
                <p className="text-sm leading-5 text-muted-foreground">независимых уровня отбора: коммерческий допуск и химическая совместимость</p>
                <span className="font-data text-3xl font-bold text-teal">1с</span>
                <p className="text-sm leading-5 text-muted-foreground">минимальная непрерывная видимость половины блока для учёта показа</p>
              </div>
            </aside>
          </div>
        </section>

        <section className="container py-14 sm:py-20">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-bold tracking-[-0.035em] text-foreground sm:text-4xl">
              Четыре правила, которые нельзя обойти договором
            </h2>
          </div>
          <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-2">
            {principles.map((item) => (
              <article key={item.title} className="data-surface group rounded-panel border border-border p-6 transition-colors hover:border-teal/35">
                <span className="flex h-11 w-11 items-center justify-center rounded-control bg-teal/10 text-teal transition-transform group-hover:-translate-y-0.5">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-6 font-display text-xl font-bold text-foreground">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-ink py-14 text-ink-foreground sm:py-20">
          <div className="container">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
              <div>
                <p className="font-data text-[11px] font-bold uppercase tracking-[0.18em] text-lime">уровень измерения</p>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
                  Как считается результат пилота
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-ink-foreground/70">
                  Мы измеряем действия без персонального профилирования: в событии нет IP-адреса, cookies,
                  user-agent или постоянного идентификатора посетителя. Событие содержит id сущности,
                  плейсмент, страну, путь страницы и машинные ярлыки кампании.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {measurementSteps.map((step, index) => (
                  <article key={step.title} className="rounded-panel border border-ink-foreground/15 bg-ink-foreground/[0.04] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-control bg-lime/10 text-lime">
                        <step.icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime/90">{step.metric}</span>
                    </div>
                    <p className="mt-6 font-data text-xs text-ink-foreground/65">0{index + 1}</p>
                    <h3 className="mt-1 font-display text-xl font-bold">{step.title}</h3>
                    <p className="mt-3 text-xs leading-5 text-ink-foreground/68">{step.text}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="mt-8 rounded-panel border border-star/25 bg-star/10 p-5 text-sm leading-6 text-ink-foreground/82">
              Фильтрация очевидных ботов снижает технический шум, но не является полноценной antifraud-системой.
              Поэтому для крупного партнёра мы рекомендуем оценивать пилот по качеству контекста и совокупности действий,
              а не обещать заранее недоказанный объём лидов.
            </div>
          </div>
        </section>

        <section className="container py-14 sm:py-20">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <article className="data-surface rounded-panel border border-teal/25 p-6 sm:p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-control bg-teal/10 text-teal">
                <FileCheck2 className="h-5 w-5" />
              </span>
              <h2 className="mt-6 font-display text-2xl font-bold text-foreground">Партнёр может</h2>
              <ul className="mt-5 space-y-3.5 text-sm leading-6 text-muted-foreground">
                {buyerCan.map((item) => (
                  <li key={item} className="flex gap-3">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="data-surface rounded-panel border border-danger/20 p-6 sm:p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-control bg-danger/10 text-danger">
                <CircleDollarSign className="h-5 w-5" />
              </span>
              <h2 className="mt-6 font-display text-2xl font-bold text-foreground">Партнёр не может</h2>
              <ul className="mt-5 space-y-3.5 text-sm leading-6 text-muted-foreground">
                {buyerCanNot.map((item) => (
                  <li key={item} className="flex gap-3">
                    <Ban className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="data-surface rounded-panel p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-foreground">Документы и запуск</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                Рекламное размещение запускается после согласования формата, сроков, региона, креатива и маркировки.
                Юридические реквизиты, договор и закрывающие документы передаются в коммерческой переписке до подписания.
                Для рынка РФ кампания без erid не выходит в показ.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href="/for-brands" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5">
                  Обсудить пилот
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link href="/rating/methodology" className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:border-teal/35">
                  Методология рейтинга
                </Link>
              </div>
            </section>
            <section className="data-surface rounded-panel p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-foreground">Связанные правила</h2>
              <ul className="mt-5 space-y-3 text-sm leading-6">
                <li><Link className="font-semibold text-teal hover:underline" href="/solutions/methodology">Как проверяются инструкции</Link><span className="text-muted-foreground"> — источники, ограничения и статус видео.</span></li>
                <li><Link className="font-semibold text-teal hover:underline" href="/terms">Пользовательское соглашение</Link><span className="text-muted-foreground"> — роль платформы и партнёрские ссылки.</span></li>
                <li><Link className="font-semibold text-teal hover:underline" href="/privacy">Политика конфиденциальности</Link><span className="text-muted-foreground"> — данные заявок, аналитики и cookie согласия.</span></li>
              </ul>
            </section>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
