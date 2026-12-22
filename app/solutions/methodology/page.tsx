import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, ExternalLink, FlaskConical, ShieldAlert, Video } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { absoluteUrl, pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Как проверяются инструкции";
const socialTitle = "Как проверяются инструкции ChistoLab";
const description =
  "Открытая редакционная методика протоколов чистки: источники, проверка совместимости, ограничения бытовых лайфхаков и статус видео-иллюстраций.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/solutions/methodology"),
  ...pageSocialMeta("/solutions/methodology", socialTitle, description),
};

const principles = [
  {
    icon: FlaskConical,
    title: "Сначала совместимость, потом лайфхак",
    text: "Каждый протокол начинается с поверхности, материала, pH и запретов. Бытовой способ не публикуется, если он предсказуемо опаснее исходного пятна.",
  },
  {
    icon: ShieldAlert,
    title: "Запрет важнее эффектного результата",
    text: "Мы прямо пишем, чего делать нельзя: горячая вода для белка, абразив для чёрной сантехники, смешивание хлора с другими средствами, вода для замши.",
  },
  {
    icon: Video,
    title: "Видео — иллюстрация, не доказательство",
    text: "Короткие ролики помогают понять движение и порядок действий. Они не подаются как лабораторный эксперимент и не заменяют текстовую инструкцию.",
  },
  {
    icon: BadgeCheck,
    title: "Нет вымышленных экспертов",
    text: "Пока у протокола нет персонального технолога, его подписывает редакция ChistoLab. Мы не придумываем ФИО, регалии и лабораторные испытания.",
  },
];

const references = [
  {
    label: "IICRC: consumer guide по уходу за обивкой",
    href: "https://iicrc.org/wp-content/uploads/2023/01/Tip-Sheet-Upholstery.pdf",
    note: "риски переувлажнения натуральной обивки и коричневых разводов",
  },
  {
    label: "CDC: безопасное использование бытового хлора",
    href: "https://www.cdc.gov/hygiene/about/cleaning-and-disinfecting-with-bleach.html",
    note: "не смешивать хлор с другими средствами, вентиляция и защита",
  },
  {
    label: "Prochem: Safety Data Sheets и Product Specification Sheets",
    href: "https://prochem.co.uk/safety-data-sheets/",
    note: "pH, назначение и ограничения профессиональных пятновыводителей",
  },
  {
    label: "Kiehl: технические карты Carp-Deta и Carpasol",
    href: "https://www.kiehl-group.com/en/PM/Products/Product-range/Buildings/Carpet-cleaning/Carp-Deta",
    note: "проверка цветостойкости, работа от края к центру, влагостойкие текстильные поверхности",
  },
];

export default function SolutionsMethodologyPage() {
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
                { "@type": "ListItem", position: 2, name: "Решения", item: absoluteUrl("/solutions") },
                { "@type": "ListItem", position: 3, name: "Методика проверки", item: absoluteUrl("/solutions/methodology") },
              ],
            }).replace(/</g, "\\u003c"),
          }}
        />
        <section className="bg-fresh relative overflow-hidden border-b border-border">
          <div className="container relative py-14 sm:py-20">
            <Breadcrumbs
              items={[
                { label: "Главная", href: "/" },
                { label: "Решения", href: "/solutions" },
                { label: "Методика проверки" },
              ]}
            />
            <Link href="/solutions" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <ArrowLeft className="h-4 w-4" />
              Вернуться к решениям
            </Link>
            <span className="mt-8 block text-xs font-bold uppercase tracking-[0.2em] text-primary">Редакционная методика</span>
            <h1 className="mt-3 max-w-4xl font-display text-4xl font-bold tracking-[-0.045em] text-foreground sm:text-6xl">
              Как мы проверяем инструкции
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
              Задача ChistoLab — дать безопасное первое действие, точные ограничения и честную точку, где домашний способ заканчивается и нужен мастер.
            </p>
          </div>
        </section>

        <section className="container py-14 sm:py-20">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {principles.map((item) => (
              <article key={item.title} className="data-surface rounded-panel border border-border p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-control bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" />
                </span>
                <h2 className="mt-6 font-display text-xl font-bold text-foreground">{item.title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <section className="data-surface rounded-panel p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-foreground">Что происходит перед публикацией</h2>
              <ol className="mt-5 space-y-4 text-sm leading-6 text-muted-foreground">
                <li><strong className="text-foreground">1. Определяем материал и поверхность.</strong> Один и тот же способ нельзя переносить с гладкой кожи на замшу, с акрила на камень или с моющихся обоев на бумажные.</li>
                <li><strong className="text-foreground">2. Проверяем химию по документам.</strong> Используем SDS/TDS производителя, pH, совместимые поверхности и предупреждения. Если документов нет, профессиональное средство не рекомендуется как подтверждённое.</li>
                <li><strong className="text-foreground">3. Даём бытовой минимум.</strong> Сначала сухая чистка, промакивание, скрытая проба, минимальная влага. Точные дозировки и время указываются только там, где они практически выполнимы дома.</li>
                <li><strong className="text-foreground">4. Ставим границу мастера.</strong> Запах внутри наполнителя, плесень в силиконе, застарелый полимеризованный жир, замша и нубук — типичные случаи, где самостоятельная обработка часто ухудшает результат.</li>
              </ol>
            </section>

            <section className="data-surface rounded-panel p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-foreground">Проверяемые источники</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Это внешние документы, на которые редакция опирается при проверке безопасности и совместимости. Они не заменяют инструкцию конкретного производителя вашей мебели, обуви или покрытия.
              </p>
              <ul className="mt-5 space-y-4">
                {references.map((reference) => (
                  <li key={reference.href} className="rounded-control border border-border/70 bg-card p-4">
                    <a href={reference.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-teal hover:underline">
                      {reference.label}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{reference.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="mt-8 rounded-panel border border-star/30 bg-star/10 p-5 text-sm leading-6 text-foreground">
            <strong>Важно:</strong> домашняя инструкция не гарантирует результат на каждом изделии. Всегда читайте ярлык производителя и проверяйте средство на скрытом участке. Если цвет, фактура или блеск изменились — остановитесь и выберите мастера.
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
