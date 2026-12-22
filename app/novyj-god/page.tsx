import type { Metadata } from "next";
import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  Brush,
  CircleAlert,
  Droplets,
  Flame,
  ListChecks,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Timer,
  TreePine,
  TriangleAlert,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SolutionCard } from "@/components/solution/SolutionCard";
import { ShareButton } from "@/components/ShareButton";
import { getAllSolutions } from "@/lib/db/queries";
import { NEW_YEAR_SOLUTION_SLUGS } from "@/lib/solutions/new-year";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Уборка после Нового года: что спасать первым";
const description =
  "Аварийный план после Нового года: шампанское, глинтвейн, икра, мандарин, жир, смола ёлки, блёстки и соль. Первое действие и главные запреты.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/novyj-god"),
  ...pageSocialMeta("/novyj-god", title, description, "website", { includeFallbackImage: false }),
};

const TRIAGE = [
  {
    icon: Droplets,
    title: "Жидкое и окрашенное",
    text: "Икра, мандарин, шампанское и глинтвейн: сначала промокнуть. Не тереть и не наливать горячую воду.",
    href: "/solutions/krasnaya-ikra-na-kovre",
  },
  {
    icon: TreePine,
    title: "Липкое",
    text: "Смола ёлки: не греть и не размазывать. Сначала снять комок, затем спирт на салфетке после теста.",
    href: "/solutions/smola-ot-elki-na-kovre",
  },
  {
    icon: Sparkles,
    title: "Сухое и блестящее",
    text: "Блёстки, соль и копоть: сначала сухая уборка. Вода в начале часто делает след шире.",
    href: "/solutions/blestki-na-kovre",
  },
  {
    icon: Flame,
    title: "Воск и сажа",
    text: "Воску дать застыть, каминное стекло полностью остудить. Горячее не чистим.",
    href: "/solutions/vosk-ot-svechi-na-skateri",
  },
];

const CLEANUP_PLAN = [
  { time: "0–10 мин", title: "Остановить распространение", text: "Уберите еду и напитки с ковра, промокните жидкие пятна, вынесите мусор и откройте форточку." },
  { time: "10–20 мин", title: "Сухая уборка", text: "Соберите иголки, блёстки, кристаллы соли и крупные куски воска до влажной обработки." },
  { time: "20–35 мин", title: "Аварийные пятна", text: "Обработайте самые рискованные следы: икра, мандарин, шампанское, глинтвейн и смола. Внутри каждого протокола есть точная дозировка." },
  { time: "35–50 мин", title: "Поверхности", text: "Протрите стол, полки и пол около ёлки после того, как липкие и сухие загрязнения уже собраны." },
  { time: "50–60 мин", title: "Контроль скрытых мест", text: "Проверьте прихожую, потолок над свечами, стекло камина и пространство под диваном косым светом фонарика." },
];

export default async function NewYearPage() {
  const all = await getAllSolutions();
  const bySlug = new Map(all.map((solution) => [solution.slug, solution]));
  const solutions = NEW_YEAR_SOLUTION_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (solution): solution is NonNullable<typeof solution> => solution?.status === "published"
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: absoluteUrl("/novyj-god"),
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
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_78%_8%,hsl(var(--lime)/0.24),transparent_38%),radial-gradient(circle_at_12%_90%,hsl(var(--teal)/0.28),transparent_42%)]" />
          <div className="container relative py-12 sm:py-16">
            <nav aria-label="Хлебные крошки" className="text-xs text-white/60">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="text-lime hover:underline">Главная</Link></li>
                <li aria-hidden>/</li>
                <li className="font-medium text-white">После Нового года</li>
              </ol>
            </nav>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-end">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
                  <PartyPopper className="size-3.5" aria-hidden />
                  Праздничный аварийный план
                </p>
                <h1 className="mt-5 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl">
                  Уборка после Нового года без испорченного ковра и потолка
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-white/68 sm:text-lg">
                  Сначала спасаем самое опасное: красную икру, сок мандарина, шампанское, глинтвейн, жир на скатерти и смолу ёлки. Затем спокойно убираем блёстки, иголки, воск и соль из прихожей — без «народных» ошибок.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="#plan" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
                    Открыть план на 60 минут
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link href="/zima" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/8 px-5 text-sm font-semibold text-white hover:border-lime/50">
                    Зимние протоколы
                  </Link>
                </div>
              </div>

              <div className="rounded-panel border border-white/12 bg-white/8 p-5 backdrop-blur">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime">
                  <AlarmClock className="size-3.5" aria-hidden />
                  Если пятно случилось сейчас
                </p>
                <p className="mt-3 text-sm leading-6 text-white/75">
                  Положите телефон рядом, откройте нужный протокол и выполните первый шаг. В большинстве случаев правильное промокание важнее любого «чудо-средства».
                </p>
                <ShareButton
                  url="/novyj-god"
                  title="Уборка после Нового года — аварийный план ChistoLab"
                  text="Короткий план уборки после праздника: икра, мандарин, шампанское, глинтвейн, смола ёлки, блёстки и воск"
                  className="mt-4 [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white [&>button]:hover:border-lime/60 [&>button]:hover:text-lime"
                />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="ny-triage" className="container py-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Сначала определите тип проблемы</p>
              <h2 id="ny-triage" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                Четыре разных загрязнения — четыре разных первых действия
              </h2>
            </div>
            <Link href="/assistant" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
              Спросить ИИ-технолога
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {TRIAGE.map((item) => (
              <Link key={item.title} href={item.href} className="group data-surface rounded-panel p-5 transition-transform hover:-translate-y-1 hover:border-teal/45">
                <span className="grid size-10 place-items-center rounded-full bg-teal/10 text-teal">
                  <item.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-foreground group-hover:text-teal">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal">
                  Первый шаг
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section id="plan" aria-labelledby="ny-plan" className="container scroll-mt-24 pb-10 sm:pb-14">
          <div className="rounded-panel border border-border bg-card p-5 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">
                  <Timer className="size-3.5" aria-hidden />
                  Порядок работ
                </p>
                <h2 id="ny-plan" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                  Аварийный порядок за 60 минут
                </h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Такой порядок не даёт сухой грязи превратиться в мокрую кашу и не позволяет забыть пятно, пока оно окончательно не закрепилось.
                </p>
              </div>
              <ListChecks className="size-9 text-lime" aria-hidden />
            </div>

            <ol className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-5">
              {CLEANUP_PLAN.map((step) => (
                <li key={step.time} className="rounded-panel border border-border bg-background p-4">
                  <p className="font-data text-xs font-bold uppercase tracking-[0.12em] text-teal">{step.time}</p>
                  <h3 className="mt-2 font-display text-base font-bold text-foreground">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="ny-protocols" className="container pb-10 sm:pb-14">
          <div className="max-w-2xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Протоколы</p>
            <h2 id="ny-protocols" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Разборы самых частых праздничных аварий
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              В каждой карточке есть первое действие, точные количества, время контакта, ошибки и честная граница, когда домашний способ уже неуместен.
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
                Чего не делать
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                <li>• не трите икру, мандарин, шампанское и вино по ворсу;</li>
                <li>• не лейте горячую воду на белковые и винные пятна;</li>
                <li>• не мочите копоть, соль и блёстки первой операцией;</li>
                <li>• не смешивайте растворители и бытовую химию «на глаз».</li>
              </ul>
            </div>
            <div className="data-surface rounded-panel p-6">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <Brush className="size-3.5" aria-hidden />
                Минимальный набор
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Белые бумажные полотенца, 2–3 микрофибры, мягкое средство для посуды без отбеливателя, изопропиловый спирт для смолы, липкий ролик и малярная лента. Этого достаточно для большинства безопасных первых шагов.
              </p>
            </div>
            <div className="rounded-panel border border-teal/25 bg-teal/8 p-6">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <ShieldCheck className="size-3.5" aria-hidden />
                Когда не экспериментировать
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Шёлковый или светлый шерстяной ковёр, большая площадь пятна, цветная скатерть ручной работы, обесцвечивание от цитруса, копоть после задымления и неисправный камин — повод остановиться и позвать специалиста.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/assistant" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
                  Разобрать мой случай
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/rating" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground">
                  Найти мастера
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-panel border border-border bg-muted/40 p-5 text-sm leading-6 text-muted-foreground">
            <p className="inline-flex items-start gap-2">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden />
              <span>
                Если праздник ещё впереди, начните с <Link href="/pered-novym-godom" className="font-semibold text-teal hover:underline">короткого плана подготовки дома</Link>. Если праздник был в офисе и нужен ночной или утренний клининг целого помещения, используйте отдельный протокол: <Link href="/solutions/uborka-ofisa-posle-korporativa" className="font-semibold text-teal hover:underline">уборка офиса после корпоратива</Link>.
              </span>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
