import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { EditorialHubPage } from "@/components/editorial/EditorialHubPage";
import { getEditorialArticlesByKind } from "@/lib/editorial";
import { pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Средства и химия для уборки: что работает и где нельзя";
const description =
  "Живые гайды ChistoLab по кислородным и хлорным отбеливателям, уксусу, аммиаку, лимонной кислоте и проверенной pro-химии. Прямые ответы, запреты и источники.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/sredstva"),
  ...pageSocialMeta("/sredstva", title, description, "website"),
};

export default function ChemistryHubPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <EditorialHubPage
        title={title}
        description={description}
        eyebrow="Химия без канцелярита"
        heroText="Разбираем бытовую и профессиональную химию как инженеры: что делает состав, где у него граница, какие поверхности он портит и когда честный ответ — «не используйте это вообще»."
        path="/sredstva"
        groups={[
          {
            title: "Ingredient-хабы: классы химии вместо брендовой шелухи",
            text: "Кислород, хлор, уксус, аммиак и лимонная кислота. Эти страницы отвечают на вопросы замены и безопасности — то, что чаще всего ищут перед тем как испортить вещь или устроить химический эксперимент.",
            articles: getEditorialArticlesByKind("ingredient"),
          },
          {
            title: "Pro-средства с проверенными техкартами",
            text: "Только продукты с подтверждёнными compatibility-данными и официальными product information/TDS. Мы специально публикуем ограничения: алюминий, шёлк, мрамор и водочувствительные ткани не любят сюрпризов.",
            articles: getEditorialArticlesByKind("product"),
          },
        ]}
      />
      <Footer />
    </div>
  );
}
