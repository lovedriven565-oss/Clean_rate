import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Droplets, ExternalLink, FlaskConical, Hand, HelpCircle, Shirt, TriangleAlert, WashingMachine } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ShareButton } from "@/components/ShareButton";
import { SolutionCard } from "@/components/solution/SolutionCard";
import { getAllSolutions } from "@/lib/db/queries";
import { CLOTHING_STAINS_SOLUTION_SLUGS } from "@/lib/solutions/clothing-stains";
import { serializeJsonLd } from "@/lib/solutions/structured-data";
import { absoluteUrl, buildOrganizationNode, ORGANIZATION_ID, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Как вывести пятна с одежды: безопасная инструкция по типам загрязнений";
const description =
  "Универсальный протокол пятен на одежде: белок, кофе и вино, жир, воск, ржавчина, чернила. Что сделать сразу, какие ошибки закрепляют пятно и когда нужна химчистка.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/pyatna-na-odezhde"),
  ...pageSocialMeta("/pyatna-na-odezhde", title, description, "article", { includeFallbackImage: false }),
};

const STAIN_TYPES = [
  {
    title: "Белковые пятна",
    examples: "кровь, молоко, пот, детское питание, яйцо",
    first: "Промыть с изнанки прохладной водой, не горячей.",
    treatment: "Замочить или обработать средством с энзимами, затем постирать по ярлыку.",
    ban: "Горячая вода в первом контакте: она сворачивает белок и закрепляет след.",
  },
  {
    title: "Таниновые пятна",
    examples: "кофе, чай, вино, сок, ягоды, фрукты",
    first: "Промокнуть и промыть прохладной водой с изнаночной стороны.",
    treatment: "Нанести жидкое моющее средство или предварительный пятновыводитель; при разрешении ярлыка — кислородный отбеливатель.",
    ban: "Не сушить феном или утюгом, пока пятно видно: тепло фиксирует окраску.",
  },
  {
    title: "Жир и масло",
    examples: "масло, соус, сливочный крем, косметика",
    first: "Убрать избыток салфеткой, не размазывая пятно.",
    treatment: "Предварительно обработать жидким моющим средством или пятновыводителем, затем стирать при самой высокой температуре, разрешённой тканью.",
    ban: "Не ограничиваться одной водой: жир не растворяется в ней и остаётся ореолом.",
  },
  {
    title: "Воск, клей, жвачка",
    examples: "свеча, следы скотча, жевательная резинка",
    first: "Дать массе застыть; при необходимости охладить и аккуратно снять тупым краем.",
    treatment: "Остаток обрабатывать по типу вещества и ярлыку ткани; воск часто уходит через бумажное полотенце и контролируемое тепло.",
    ban: "Не растягивать ткань и не сдирать липкую массу ногтями — волокна рвутся раньше пятна.",
  },
  {
    title: "Чернила и красители",
    examples: "ручка, маркер, краска, яркая косметика",
    first: "Подложить чистую салфетку и промакивать, не растирая.",
    treatment: "Точечно проверять растворитель или спиртосодержащее средство только после теста на скрытом шве.",
    ban: "Не лить растворитель на дорогую вещь без проверки: вместе с краской можно потерять цвет и финиш ткани.",
  },
  {
    title: "Минеральные и рыжие следы",
    examples: "ржавчина, металлическая фурнитура, жёлто-коричневые разводы",
    first: "Не отбеливать хлором. Убрать сухие частицы и определить источник окраски.",
    treatment: "Использовать средство от ржавчины, разрешённое для тканей, строго по инструкции.",
    ban: "Гипохлорит натрия может усилить рыжую окраску вместо удаления.",
  },
];

const PROTOCOL_STEPS = [
  "Остановите распространение: уберите избыток тупым краем или салфеткой, работая от краёв к центру.",
  "Прочитайте ярлык. Он указывает максимально допустимый режим, а не рекомендацию всегда стирать вещь максимально жёстко.",
  "Проверьте цвет на скрытом шве. Это особенно важно для шёлка, шерсти, вискозы, тёмного хлопка и вещей с принтом.",
  "Промойте или промокните пятно с изнанки прохладной водой, если тип загрязнения это допускает.",
  "Нанесите подходящее средство точечно и дайте ему время по инструкции — не вытирайте сразу.",
  "Постирайте всю вещь в допустимом режиме. Точечный отбеливатель может оставить светлое пятно вместо исходного.",
  "Проверьте результат до сушки. Если след остался, повторите обработку; сушилка и горячий утюг закрепляют пятно.",
];

const FABRIC_RISKS = [
  {
    fabric: "Хлопок и лён",
    risk: "Обычно терпят активную стирку, но цвет может выцвести точечно.",
    route: "Предварительная обработка + стирка по ярлыку; отбеливатель только при разрешении.",
  },
  {
    fabric: "Синтетика",
    risk: "Хорошо отмывается от воды, но жир и красители могут держаться внутри волокна.",
    route: "Не перегревать: сначала пятновыводитель, затем режим для синтетики.",
  },
  {
    fabric: "Шерсть и шёлк",
    risk: "Высок риск усадки, валяния, потери блеска и деформации.",
    route: "Только деликатные средства и прохладная вода; сомнение — химчистка.",
  },
  {
    fabric: "Вискоза",
    risk: "В мокром виде волокно слабее, легко остаются заломы и разводы.",
    route: "Не тереть, не выкручивать, минимум механики.",
  },
  {
    fabric: "Пуховик",
    risk: "Пятно может быть на ткани, а развод — от внутреннего пуха и неправильной сушки.",
    route: "Смотреть отдельный протокол разводов после стирки, не заливать пятно локально.",
  },
  {
    fabric: "Кожа и замша",
    risk: "Это не стирка: вода и бытовой пятновыводитель могут необратимо менять финиш.",
    route: "Сначала сухая механическая очистка и специализированный уход; сложное пятно — профильный мастер.",
  },
];

const MISTAKES = [
  "тереть пятно вместо промакивания — площадь увеличивается, ворс повреждается;",
  "наливать горячую воду «для скорости» до определения типа пятна;",
  "использовать хлорный отбеливатель точечно на цветной вещи или против ржавчины;",
  "смешивать бытовую химию и проверять несколько средств одновременно на одном участке;",
  "сушить в сушилке, на батарее или гладить до полного исчезновения следа;",
  "обрабатывать только середину: ореол по краю часто остаётся именно из-за резкой границы раствора.",
];

const FAQ = [
  {
    question: "Можно ли вывести любое пятно с одежды дома?",
    answer: "Нет. На результат влияют состав загрязнения, ткань, краситель, время и прошлые попытки обработки. Шёлк, шерсть, кожа, дорогая вещь и неизвестное старое пятно — повод не экспериментировать.",
  },
  {
    question: "Почему нельзя сушить вещь, если пятно почти ушло?",
    answer: "Высокая температура сушилки или утюга может закрепить остаточный пигмент и белок. После стирки вещь нужно осмотреть на свету влажной и только потом сушить обычным способом.",
  },
  {
    question: "Что делать, если тип пятна неизвестен?",
    answer: "Начните с самого мягкого пути: удалите избыток, промокните прохладной водой, проверьте скрытый шов и используйте деликатное моющее средство. Не применяйте агрессивный растворитель первым.",
  },
];

export default async function ClothingStainsPage() {
  const all = await getAllSolutions();
  const bySlug = new Map(all.map((solution) => [solution.slug, solution]));
  const related = CLOTHING_STAINS_SOLUTION_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (solution): solution is NonNullable<typeof solution> => solution?.status === "published"
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${absoluteUrl("/pyatna-na-odezhde")}#article`,
        headline: title,
        description,
        datePublished: "2026-12-22",
        dateModified: "2026-12-22",
        inLanguage: "ru",
        author: { "@id": ORGANIZATION_ID },
        publisher: { "@id": ORGANIZATION_ID },
        mainEntityOfPage: absoluteUrl("/pyatna-na-odezhde"),
        image: absoluteUrl("/pyatna-na-odezhde/opengraph-image"),
        citation: [
          "https://www.cleaninginstitute.org/cleaning-tips/clothes/stain-removal-guide",
          "https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics",
          "https://www.ginetex.net/userfiles/files/Textile_care_symbols_en.pdf",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Пятна на одежде", item: absoluteUrl("/pyatna-na-odezhde") },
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

        <section className="relative overflow-hidden border-b border-border bg-ink text-ink-foreground">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_85%_5%,hsl(var(--teal)/0.32),transparent_40%),radial-gradient(circle_at_5%_100%,hsl(var(--lime)/0.14),transparent_36%)]" />
          <div className="container relative py-12 sm:py-16">
            <nav aria-label="Хлебные крошки" className="text-xs text-white/60">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="text-lime hover:underline">Главная</Link></li>
                <li aria-hidden>/</li>
                <li className="font-medium text-white">Пятна на одежде</li>
              </ol>
            </nav>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-data text-[11px] font-bold uppercase tracking-[0.16em] text-lime">
                  <Shirt className="size-3.5" aria-hidden />
                  Базовый протокол текстиля
                </p>
                <h1 className="mt-5 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.03] tracking-[-0.045em] sm:text-6xl">
                  Как вывести пятна с одежды безопасно и без лишней химии
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-white/70 sm:text-lg">
                  Пятно выводится не «волшебным средством», а последовательностью: тип загрязнения → допустимый режим ткани → предварительная обработка → стирка → контроль до сушки.
                </p>
              </div>

              <div className="rounded-panel border border-lime/25 bg-lime/10 p-5 backdrop-blur">
                <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime">Прямой ответ</p>
                <p className="mt-3 text-sm leading-6 text-white/78">
                  Уберите избыток, промокните, определите тип пятна и проверьте ярлык. Предварительно обработайте подходящим средством. Если стирка разрешена, постирайте всю вещь в допустимом режиме; если запрещена, не экспериментируйте водой и выбирайте профессиональную оценку. Не сушите теплом, пока след полностью не исчез.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ShareButton
                    url="/pyatna-na-odezhde"
                    title="Как вывести пятна с одежды — протокол ChistoLab"
                    text="Безопасная инструкция по пятнам на одежде: белок, танины, жир, воск, чернила и ржавчина"
                    className="[&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white [&>button]:hover:border-lime/60 [&>button]:hover:text-lime"
                  />
                  <Link href="#stain-types" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime hover:underline">
                    Определить тип пятна
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="stain-types" aria-labelledby="stain-types-title" className="container scroll-mt-24 py-10 sm:py-14">
          <div className="max-w-3xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Шаг 1 — диагностика</p>
            <h2 id="stain-types-title" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Сначала определите химию пятна, а не открывайте шкаф с бытовой химией
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
              Одна и та же коричневая отметина может быть белком, танином, жиром или ржавчиной. Ошибка в типе означает ошибку в температуре и активном веществе.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {STAIN_TYPES.map((type) => (
              <article key={type.title} className="data-surface flex h-full flex-col rounded-panel p-5">
                <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-foreground">{type.title}</h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-teal">{type.examples}</p>
                <dl className="mt-4 space-y-3 text-sm leading-6">
                  <div>
                    <dt className="font-semibold text-foreground">Первое действие</dt>
                    <dd className="text-muted-foreground">{type.first}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Рабочий путь</dt>
                    <dd className="text-muted-foreground">{type.treatment}</dd>
                  </div>
                  <div className="rounded-control border border-danger/20 bg-danger/5 p-3">
                    <dt className="flex items-center gap-1.5 font-semibold text-danger"><TriangleAlert className="size-4" aria-hidden />Не делать</dt>
                    <dd className="mt-1 text-muted-foreground">{type.ban}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="universal-protocol" className="container pb-10 sm:pb-14">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div className="rounded-panel border border-border bg-card p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <Hand className="size-4" aria-hidden />
                Универсальная последовательность
              </p>
              <h2 id="universal-protocol" className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Семь шагов, которые работают до выбора конкретного средства
              </h2>
              <ol className="mt-6 space-y-4">
                {PROTOCOL_STEPS.map((step, index) => (
                  <li key={step} className="flex gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lime font-data text-sm font-bold text-ink">{index + 1}</span>
                    <p className="text-sm leading-6 text-muted-foreground">{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="data-surface rounded-panel p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <WashingMachine className="size-4" aria-hidden />
                Ярлык важнее советов
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Что именно означает значок ухода
              </h2>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                По логике GINETEX/ISO 3758 ярлык указывает максимально допустимую обработку без необратимого повреждения изделия. Более мягкий режим допустим, более жёсткий — уже риск владельца. Значок относится к самой чувствительной части вещи: краске, отделке, фурнитуре или волокну.
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Поэтому правильный вопрос не «чем вывести пятно вообще», а «чем вывести это пятно именно с этой ткани без нарушения ярлыка».
              </p>
              <div className="mt-6 rounded-control border border-teal/25 bg-teal/8 p-4">
                <p className="flex gap-2 text-sm leading-6 text-foreground">
                  <BookOpenCheck className="mt-0.5 size-4 shrink-0 text-teal" aria-hidden />
                  Если ярлык запрещает стирку, отбеливание, сушку или профессиональную чистку — это не формальность, а ограничение материала.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="fabric-risks" className="container pb-10 sm:pb-14">
          <div className="max-w-3xl">
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Шаг 2 — материал</p>
            <h2 id="fabric-risks" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
              Одна ткань терпит щелочь и температуру, другая теряет форму от воды
            </h2>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {FABRIC_RISKS.map((item) => (
              <article key={item.fabric} className="rounded-panel border border-border bg-card p-5">
                <h3 className="font-display text-lg font-bold text-foreground">{item.fabric}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground"><span className="font-semibold text-foreground">Риск:</span> {item.risk}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground"><span className="font-semibold text-foreground">Путь:</span> {item.route}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="mistakes" className="container pb-10 sm:pb-14">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-panel border border-danger/25 bg-danger/5 p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-danger">
                <TriangleAlert className="size-4" aria-hidden />
                Самые дорогие ошибки
              </p>
              <h2 id="mistakes" className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                Что закрепляет пятно навсегда
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-muted-foreground">
                {MISTAKES.map((mistake) => (
                  <li key={mistake} className="flex gap-3">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-danger" />
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="data-surface rounded-panel p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <HelpCircle className="size-4" aria-hidden />
                Частые вопросы
              </p>
              <div className="mt-5 space-y-5">
                {FAQ.map((item) => (
                  <details key={item.question} className="group rounded-control border border-border bg-background p-4">
                    <summary className="cursor-pointer list-none font-semibold text-foreground marker:hidden">
                      <span className="inline-flex w-full items-center justify-between gap-3">
                        {item.question}
                        <ArrowRight className="size-4 shrink-0 text-teal transition-transform group-open:rotate-90" aria-hidden />
                      </span>
                    </summary>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="related-protocols" className="container pb-10 sm:pb-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.16em] text-teal">Конкретные протоколы</p>
              <h2 id="related-protocols" className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
                Где уже есть точные пошаговые разборы
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Часть карточек относится к одежде напрямую, часть — к домашнему текстилю, обуви и верхней одежде. Внутри указаны ограничения по материалу и момент, когда домашний путь нужно остановить.
              </p>
            </div>
            <Link href="/solutions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline">
              Все протоколы
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {related.map((solution) => <SolutionCard key={solution.id} solution={solution} />)}
          </div>
        </section>

        <section aria-labelledby="sources" className="container pb-16 sm:pb-24">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-panel border border-border bg-card p-6 sm:p-8">
              <p className="inline-flex items-center gap-2 font-data text-[11px] font-bold uppercase tracking-[0.14em] text-teal">
                <FlaskConical className="size-4" aria-hidden />
                Источники и границы
              </p>
              <h2 id="sources" className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
                На чём основана инструкция
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-muted-foreground">
                <li>
                  <a href="https://www.cleaninginstitute.org/cleaning-tips/clothes/stain-removal-guide" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-teal underline-offset-4 hover:underline">
                    American Cleaning Institute — Stain Removal Guide
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                  : ранняя обработка, энзимы для белковых загрязнений, ограничения по теплу и отбеливанию.
                </li>
                <li>
                  <a href="https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-teal underline-offset-4 hover:underline">
                    American Cleaning Institute — Laundry Basics
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                  : определение типа пятна, тест цвета, промакивание вместо трения и контроль до сушки.
                </li>
                <li>
                  <a href="https://www.ginetex.net/userfiles/files/Textile_care_symbols_en.pdf" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-teal underline-offset-4 hover:underline">
                    GINETEX — Textile Care Symbols
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                  : ярлык как максимально допустимая обработка наиболее чувствительной части изделия.
                </li>
              </ul>
              <p className="mt-5 text-sm leading-6 text-muted-foreground">
                Это не индивидуальная консультация химчистки и не гарантия удаления пятна. Для дорогих, нестираемых и уже повреждённых вещей безопаснее профессиональная оценка.
              </p>
            </div>

            <div className="rounded-panel bg-ink p-6 text-ink-foreground sm:p-8">
              <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-lime">Когда остановиться</p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
                Домашний эксперимент дороже химчистки, если вещь нельзя восстановить
              </h2>
              <ul className="mt-5 space-y-3 text-sm leading-6 text-ink-foreground/72">
                <li>• шёлк, шерсть, кашемир, кожа, замша или сложная отделка;</li>
                <li>• пятно старое, неизвестное или уже обработано несколькими средствами;</li>
                <li>• цвет ткани меняется на тестовом шве;</li>
                <li>• загрязнение большое, а вещь дорогая или эмоционально важная.</li>
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/assistant" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink">
                  Спросить ИИ-технолога
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link href="/solutions/methodology" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold text-white">
                  Как проверяются протоколы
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
