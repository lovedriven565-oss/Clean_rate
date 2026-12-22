import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Droplets, Footprints, PartyPopper, ShieldCheck, Snowflake, Wind } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SolutionCard } from "@/components/solution/SolutionCard";
import { ShareButton } from "@/components/ShareButton";
import { getAllSolutions } from "@/lib/db/queries";
import { WINTER_SOLUTION_SLUGS } from "@/lib/solutions/winter";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Зимние проблемы дома: соль, конденсат и плесень";
const description =
  "Зимние протоколы ChistoLab: соль на обуви, конденсат, налёт от увлажнителя, воск и глинтвейн. Первое действие, запреты и точка вызова мастера.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/zima"),
  ...pageSocialMeta("/zima", title, description, "website", { includeFallbackImage: false }),
};

const QUICK_ACTIONS = [
  {
    icon: Footprints,
    title: "Соль на обуви",
    action: "Сначала высушите и уберите сухой налёт. Замшу не мочите.",
    href: "/solutions/sol-na-kozhanoy-obuvi",
  },
  {
    icon: Droplets,
    title: "Конденсат и плесень",
    action: "Насухо протрите, проветрите. Сухую плесень не сметайте щёткой.",
    href: "/solutions/kondensat-plesen-na-otkosah-okna",
  },
  {
    icon: Wind,
    title: "Увлажнитель",
    action: "Отключите и разберите. Мембрану не царапайте и не заливайте базу.",
    href: "/solutions/nakip-v-uvlazhnitele-vozduha",
  },
  {
    icon: PartyPopper,
    title: "Праздничное пятно",
    action: "Воск сначала застыть, глинтвейн — сразу промокнуть прохладной водой.",
    href: "/solutions/glintveyn-na-kovre",
  },
];

export default async function WinterPage() {
  const all = await getAllSolutions();
  const bySlug = new Map(all.map((solution) => [solution.slug, solution]));
  const solutions = WINTER_SOLUTION_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (solution): solution is NonNullable<typeof solution> => solution?.status === "published"
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    description,
    url: absoluteUrl("/zima"),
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
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,hsl(var(--teal)/0.28),transparent_42%),radial-gradient(circle_at_8%_100%,hsl(var(--lime)/0.15),transparent_38%)]" />
          <div className="container relative py-12 sm:py-16">
            <nav aria-label="Хлебные крошки" className="text-xs text-white/60">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="text-lime hover:underline">Главная</Link></li>
                <li aria-hidden>/</li>
                <li className="font-medium text-white">Зимние задачи</li>
              </ol>
            </nav>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
                  <Snowflake className="size-3.5" aria-hidden />
                  Сезонный спасательный круг
                </p>
                <h1 className="mt-5 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl">
                  Зимние проблемы дома — без паники и лишней химии
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-white/68 sm:text-lg">
                  Собрали протоколы по самым частым зимним запросам: соль и реагенты, конденсат, плесень, белый налёт от увлажнителя, разводы на пуховике и пятна после праздников.
                </p>
              </div>

              <div className="rounded-panel border border-white/12 bg-white/8 p-5 backdrop-blur">
                <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime">
                  <Clock className="size-3.5" aria-hidden />
                  Если прямо сейчас
                </p>
                <p className="mt-3 text-sm leading-6 text-white/75">
                  Не трите пятно, не лейте горячую воду и не сушите вещи на батарее. Сначала откройте нужный протокол — первый шаг там написан сразу.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ShareButton
                    url="/zima"
                    title="Зимние проблемы дома — короткие протоколы ChistoLab"
                    text="Полезные зимние протоколы: соль на обуви, конденсат, увлажнитель, пуховик и праздничные пятна"
                    className="[&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white [&>button]:hover:border-lime/60 [&>button]:hover:text-lime"
                  />
                  <Link href="/pered-novym-godom" className="text-sm font-semibold text-lime hover:underline">
                    План перед Новым годом
                  </Link>
                  <Link href="/novyj-god" className="text-sm font-semibold text-lime hover:underline">
                    Аварийный план после Нового года
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="winter-first" className="container py-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Первые 10 минут</p>
              <h2 id="winter-first" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                Что сделать до того, как пятно или запах закрепятся
              </h2>
            </div>
            <Link href="/assistant" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
              Спросить ИИ-технолога
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {QUICK_ACTIONS.map((item) => (
              <Link key={item.title} href={item.href} className="group data-surface rounded-panel p-5 transition-transform hover:-translate-y-1 hover:border-teal/45">
                <span className="grid size-10 place-items-center rounded-full bg-teal/10 text-teal">
                  <item.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-foreground group-hover:text-teal">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.action}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal">
                  Открыть шаги
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="winter-protocols" className="container pb-10 sm:pb-14">
          <div className="max-w-2xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Протоколы</p>
            <h2 id="winter-protocols" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Разборы по реальным зимним запросам
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Внутри каждой карточки: первое действие, запреты, точные шаги, домашний бюджет и признаки, когда лучше не экспериментировать.
            </p>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {solutions.map((solution) => <SolutionCard key={solution.id} solution={solution} />)}
          </div>
        </section>

        <section className="container pb-16 sm:pb-24">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="data-surface rounded-panel p-6">
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Почему зимой проблемы возвращаются</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Реагенты попадают в дом с обувью, отопление пересушивает воздух, а на холодных окнах собирается влага. Поэтому важно не просто отмыть след, а убрать причину: сухую грязь, лишнюю влажность или неправильную сушку. Если проблема затронула одежду или обувь, дополнительно смотрите <Link href="/pyatna-na-odezhde" className="font-semibold text-teal underline-offset-4 hover:underline">базовый протокол пятен на текстиле</Link>.
              </p>
            </div>
            <div className="data-surface rounded-panel p-6">
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground">Три ошибки, которые делают хуже</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                <li>• тереть свежее пятно и разгонять его по поверхности;</li>
                <li>• сушить обувь и пуховик на батарее или феном;</li>
                <li>• смешивать бытовую химию «для усиления эффекта».</li>
              </ul>
            </div>
            <div className="rounded-panel border border-teal/25 bg-teal/8 p-6">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <ShieldCheck className="size-3.5" aria-hidden />
                Когда звать мастера
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Большая площадь плесени, дорогая замша или кожа, въевшийся запах табака, светлый шерстяной ковёр и повреждённая техника — это случаи, где домашний эксперимент обычно дороже профессиональной обработки.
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
        </section>
      </main>
      <Footer />
    </div>
  );
}
