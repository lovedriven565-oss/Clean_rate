import Link from "next/link";
import { Building2, Check, Phone, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StatCounter } from "@/components/StatCounter";
import { PartnerConversionSection } from "@/components/partners/PartnerConversionSection";
import { CATEGORIES } from "@/lib/categories";
import { seedCompanies } from "@/db/seed-data";
import { ENABLED_MARKETS, openCities } from "@/lib/markets";
import { pluralize } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";

const enabledCities = ENABLED_MARKETS.flatMap((market) => openCities(market).map((city) => city.name));
const enabledCitiesLabel = new Intl.ListFormat("ru", { type: "conjunction" }).format(enabledCities);

const steps = [
  {
    order: "01",
    title: "Оставьте заявку",
    description: "Расскажите о компании, услугах и городе: мы свяжемся и уточним детали.",
  },
  {
    order: "02",
    title: "Получите карточку",
    description: "Создадим профиль с реальными контактами, перечнем услуг и ценами. Базовое размещение бесплатно.",
  },
  {
    order: "03",
    title: "Получайте клиентов напрямую",
    description: "Вашу компанию находят через поиск и фильтры. Звонки и сообщения приходят напрямую без комиссии сервиса.",
  },
];

export default function ForPartnersPage() {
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
                { "@type": "ListItem", position: 2, name: "Для компаний", item: absoluteUrl("/for-partners") },
              ],
            }).replace(/</g, "\\u003c"),
          }}
        />

        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative grid grid-cols-1 gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
            <div className="flex flex-col items-start">
              <Breadcrumbs
                items={[
                  { label: "Главная", href: "/" },
                  { label: "Для компаний" },
                ]}
              />
              <span className="mt-5 inline-flex items-center gap-2 data-surface rounded-full px-3.5 py-1.5 text-xs font-semibold text-teal">
                <Building2 className="h-3.5 w-3.5" />
                Клининговым компаниям
              </span>

              <h1 className="mt-5 max-w-2xl font-display text-4xl font-bold tracking-[-0.04em] text-foreground sm:text-5xl lg:text-6xl">
                Получайте клиентов через независимый рейтинг
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                Разместите компанию в каталоге бесплатно или займите спонсорскую полку на первом экране:
                без накруток, с прямыми звонками и открытой маркировкой.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#partner-form"
                  className="inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-primary/92 hover:shadow-md hover:shadow-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.98]"
                >
                  <Phone className="h-4 w-4" />
                  Отправить заявку
                </a>
                <Link
                  href="/advertising"
                  prefetch={false}
                  className="inline-flex h-14 items-center justify-center rounded-full border border-border bg-card px-7 text-sm font-semibold text-foreground transition-colors hover:border-teal/35 hover:text-teal"
                >
                  Правила спонсорства
                </Link>
              </div>
            </div>

            <div className="data-surface rounded-panel p-7 sm:p-9">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-teal">
                <ShieldCheck className="h-4 w-4" />
                Принципы размещения
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">
                Честные условия для каждого подрядчика
              </h2>
              <ul className="mt-6 space-y-4 text-sm leading-6 text-muted-foreground">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span><strong>Базовый профиль бесплатен:</strong> мы не требуем обязательных платежей за нахождение в каталоге.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span><strong>Прямой контакт:</strong> телефон и Telegram ведут напрямую к вам, без скрытых комиссий с каждого заказа.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span><strong>Рейтинг не продаётся:</strong> органическая оценка рассчитывается по открытым отзывам, платное продвижение маркируется отдельно.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="border-b border-border bg-muted/30">
          <div className="container grid grid-cols-1 gap-8 py-10 sm:grid-cols-3">
            <StatCounter value={seedCompanies.length} label="компаний в каталоге" />
            <StatCounter value={CATEGORIES.length} label="категорий услуг" />
            <StatCounter
              value={enabledCities.length}
              suffix={` ${pluralize(enabledCities.length, ["город", "города", "городов"]).split(" ")[1]}`}
              label={enabledCitiesLabel}
            />
          </div>
        </section>

        <section className="container py-16 sm:py-24">
          <div className="mb-12 max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-[-0.035em] text-foreground sm:text-4xl">
              Как подключиться к платформе
            </h2>
            <p className="mt-3 text-muted-foreground">
              Простой и прозрачный процесс от заявки до первых звонков.
            </p>
          </div>

          <ol className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <li key={step.order} className="relative border-t border-border pt-6">
                <span className="font-data text-5xl font-medium leading-none text-muted-foreground/80 sm:text-6xl">
                  {step.order}
                </span>
                <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.02em] text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <PartnerConversionSection />
      </main>

      <Footer />
    </div>
  );
}
