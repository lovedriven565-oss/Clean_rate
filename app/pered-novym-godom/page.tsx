import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Brush,
  CheckCircle2,
  CircleAlert,
  Clock,
  Droplets,
  FlaskConical,
  Lightbulb,
  ListOrdered,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SolutionCard } from "@/components/solution/SolutionCard";
import { ShareButton } from "@/components/ShareButton";
import { getAllSolutions } from "@/lib/db/queries";
import { PRE_NEW_YEAR_SOLUTION_SLUGS } from "@/lib/solutions/pre-new-year";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Уборка перед Новым годом: что заметят гости";
const description =
  "Предновогодний план уборки: духовка, вытяжка, фасады, холодильник, санузел и люстра. Что гости заметят первым и когда лучше вызвать мастера.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/pered-novym-godom"),
  ...pageSocialMeta("/pered-novym-godom", title, description, "website", { includeFallbackImage: false }),
};

const ZONES = [
  {
    icon: FlaskConical,
    title: "Кухня: жир и запахи",
    text: "Гости почти всегда видят плиту, вытяжку, фасады и холодильник. Сначала сухие крошки, затем жир — не наоборот.",
    href: "/solutions/zhir-v-duhovom-shkafu",
  },
  {
    icon: Droplets,
    title: "Санузел для гостей",
    text: "Блеск смесителя и стекла важнее перекладывания всех полок. Налёт убираем кислотой только после проверки поверхности.",
    href: "/solutions/vodny-kamen-dushevaya",
  },
  {
    icon: Lightbulb,
    title: "Свет и блеск",
    text: "Хрустальная люстра заметна на фото и за столом. Питание выключаем, люстру не крутим, раствор наносим на салфетку.",
    href: "/solutions/hrustalnaya-lyustra",
  },
  {
    icon: Snowflake,
    title: "Окна и конденсат",
    text: "Перед приходом гостей проверьте откосы и балконную зону. Плесень не маскируем: маленькое пятно убираем и высушиваем.",
    href: "/solutions/kondensat-plesen-na-otkosah-okna",
  },
];

const PLAN = [
  { time: "0–20 мин", title: "Сбросить визуальный шум", text: "Соберите посуду, пустые коробки, лишние вещи с открытых поверхностей. Не начинайте мытьё, пока мешает хлам." },
  { time: "20–55 мин", title: "Кухня", text: "Духовка, фасады и вытяжка: сначала сухие крошки, затем жир нейтральным или разрешённым средством." },
  { time: "55–80 мин", title: "Холод и запахи", text: "Быстро разберите холодильник и микроволновку. Не маскируйте запах ароматизаторами — удалите источник." },
  { time: "80–105 мин", title: "Санузел", text: "Зеркало, смеситель, раковина, стекло душа и свежие полотенца. Это самая заметная зона для гостей." },
  { time: "105–130 мин", title: "Свет", text: "Протрите люстру и выключатели только после выключения питания. Никакой воды в патронах и на горячих лампах." },
  { time: "130–150 мин", title: "Финишный обход", text: "Проверьте пол, ручки, входную зону и окна косым светом. Оставьте время на проветривание и вашу подготовку." },
];

export default async function PreNewYearPage() {
  const all = await getAllSolutions();
  const bySlug = new Map(all.map((solution) => [solution.slug, solution]));
  const solutions = PRE_NEW_YEAR_SOLUTION_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (solution): solution is NonNullable<typeof solution> => solution?.status === "published"
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: absoluteUrl("/pered-novym-godom"),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: solutions.map((solution, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/solutions/${solution.slug}`),
        name: solution.title,
      })),
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main id="content" className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

        <section className="relative overflow-hidden border-b border-border bg-ink text-ink-foreground">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_75%_10%,hsl(var(--lime)/0.22),transparent_36%),radial-gradient(circle_at_8%_92%,hsl(var(--teal)/0.28),transparent_42%)]" />
          <div className="container relative py-12 sm:py-16">
            <nav aria-label="Хлебные крошки" className="text-xs text-white/60">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="text-lime hover:underline">Главная</Link></li>
                <li aria-hidden>/</li>
                <li className="font-medium text-white">Перед Новым годом</li>
              </ol>
            </nav>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
                  <Sparkles className="size-3.5" aria-hidden />
                  План без ночной генеральной
                </p>
                <h1 className="mt-5 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl">
                  Успейте убрать то, что гости действительно заметят
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-white/68 sm:text-lg">
                  Не нужно перемывать весь дом за одну ночь. Сначала кухня, санузел, свет и запахи: эти зоны задают ощущение чистого праздника сильнее идеально сложенных полотенец.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="#pre-ny-plan" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
                    План на 150 минут
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link href="/novyj-god" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/8 px-5 text-sm font-semibold text-white hover:border-lime/50">
                    После праздника
                  </Link>
                </div>
              </div>

              <div className="rounded-panel border border-white/12 bg-white/8 p-5 backdrop-blur">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime">
                  <ShieldAlert className="size-3.5" aria-hidden />
                  Главный принцип
                </p>
                <p className="mt-3 text-sm leading-6 text-white/75">
                  Убирайте не «всё подряд», а то, что видно, пахнет или опасно. Дальние шкафы, архивы и идеальная расстановка банок подождут до января.
                </p>
                <ShareButton
                  url="/pered-novym-godom"
                  title="Уборка перед Новым годом — короткий план ChistoLab"
                  text="План на 150 минут: кухня, санузел, хрустальная люстра, холодильник и окна без ночной генеральной"
                  className="mt-4 [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white [&>button]:hover:border-lime/60 [&>button]:hover:text-lime"
                />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="pre-ny-zones" className="container py-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Приоритеты</p>
              <h2 id="pre-ny-zones" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                Четыре зоны, которые дают эффект чистого дома
              </h2>
            </div>
            <Link href="/assistant" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
              Разобрать мою зону
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {ZONES.map((zone) => (
              <Link key={zone.title} href={zone.href} className="group data-surface rounded-panel p-5 transition-transform hover:-translate-y-1 hover:border-teal/45">
                <span className="grid size-10 place-items-center rounded-full bg-teal/10 text-teal">
                  <zone.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-foreground group-hover:text-teal">{zone.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{zone.text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal">
                  Открыть протокол
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section id="pre-ny-plan" aria-labelledby="pre-ny-plan-title" className="container scroll-mt-24 pb-10 sm:pb-14">
          <div className="rounded-panel border border-border bg-card p-5 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
                  <Clock className="size-3.5" aria-hidden />
                  150 минут без марафона
                </p>
                <h2 id="pre-ny-plan-title" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                  Порядок, который не съедает весь вечер
                </h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Работаем от визуального шума к запахам и блеску. Так не придется дважды мыть одни и те же поверхности.
                </p>
              </div>
              <ListOrdered className="size-9 text-lime" aria-hidden />
            </div>

            <ol className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {PLAN.map((step) => (
                <li key={step.time} className="rounded-panel border border-border bg-background p-4">
                  <p className="font-data text-xs font-bold uppercase tracking-[0.12em] text-teal">{step.time}</p>
                  <h3 className="mt-2 font-display text-base font-bold text-foreground">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="pre-ny-protocols" className="container pb-10 sm:pb-14">
          <div className="max-w-2xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Протоколы</p>
            <h2 id="pre-ny-protocols" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Готовые разборы самых заметных задач
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Открывайте только нужный протокол: там есть точные шаги, время, запреты и честная граница, когда самостоятельная чистка уже рискованна.
            </p>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {solutions.map((solution) => <SolutionCard key={solution.id} solution={solution} />)}
          </div>
        </section>

        <section className="container pb-16 sm:pb-24">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="data-surface rounded-panel p-6">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <TriangleAlert className="size-3.5" aria-hidden />
                Что не делать перед праздником
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                <li>• не запускайте пиролиз духовки в день застолья;</li>
                <li>• не мойте люстру под напряжением и на горячих лампах;</li>
                <li>• не смешивайте кислоты, хлорку и средства для жира;</li>
                <li>• не разбирайте все шкафы вместо видимых зон.</li>
              </ul>
            </div>
            <div className="data-surface rounded-panel p-6">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <Brush className="size-3.5" aria-hidden />
                Минимальный набор
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                3–4 микрофибры, белые салфетки, мягкое средство для посуды, кислотный очиститель для санузла после теста, резиновые перчатки, стремянка и отдельная безворсовая салфетка для хрусталя.
              </p>
            </div>
            <div className="rounded-panel border border-teal/25 bg-teal/8 p-6">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <ShieldCheck className="size-3.5" aria-hidden />
                Когда лучше мастер
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Высокая или антикварная люстра, сильная плесень, тяжёлая духовка после месяцев нагара, мойка окон на высоте и генеральная уборка всей квартиры — задачи, где время и безопасность часто важнее экономии.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/rating" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
                  Найти клининг
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/novyj-god" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground">
                  План после праздника
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-panel border border-border bg-muted/40 p-5 text-sm leading-6 text-muted-foreground">
            <p className="inline-flex items-start gap-2">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden />
              <span>
                Уже что-то пролилось или испачкалось? Держите отдельный аварийный план: <Link href="/novyj-god" className="font-semibold text-teal hover:underline">уборка после Нового года</Link> — там икра, шампанское, мандарин, смола ёлки, блёстки и жир на скатерти.
              </span>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
