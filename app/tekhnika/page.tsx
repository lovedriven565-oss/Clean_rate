import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { EditorialHubPage } from "@/components/editorial/EditorialHubPage";
import { getEditorialArticlesByKind } from "@/lib/editorial";
import { pageAlternates, pageSocialMeta } from "@/lib/site";

const title = "Обслуживание бытовой техники без народной химической рулетки";
const description =
  "Гайды ChistoLab по кофемашинам, посудомойкам и роботам-пылесосам: накипь, фильтры, коромысла, датчики и обслуживание по инструкциям производителей.";

export const metadata: Metadata = {
  title,
  description,
  alternates: pageAlternates("/tekhnika"),
  ...pageSocialMeta("/tekhnika", title, description, "website"),
};

export default function ApplianceHubPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <EditorialHubPage
        title={title}
        description={description}
        eyebrow="Техника по мануалу, но человеческим языком"
        heroText="Бытовая техника ломается не только от возраста: чаще от забитых фильтров, случайного уксуса и влажных компонентов, поставленных обратно раньше времени. Разбираем по классам техники, а не по doorway-страницам моделей."
        path="/tekhnika"
        groups={[
          {
            title: "Appliance-гайды первой волны",
            text: "Кофемашина, посудомойка и робот-пылесос — три устройства, где регулярное обслуживание дешевле ремонта. Бренды приводим только как разделы внутри класса техники, а не как SEO-приманку в заголовке.",
            articles: getEditorialArticlesByKind("appliance"),
          },
        ]}
      />
      <Footer />
    </div>
  );
}
