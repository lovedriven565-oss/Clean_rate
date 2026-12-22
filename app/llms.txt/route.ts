import { getAllCompanies, getAllSolutions } from "@/lib/db/queries";
import { absoluteUrl, SITE_CONTACT_EMAIL, SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { getIndexableLandings } from "@/lib/landing";
import { CATEGORIES, getCategorySlug } from "@/lib/categories";
import { ENABLED_MARKETS, getCityBySlug, openCities } from "@/lib/markets";
import { editorialArticles, editorialPath, editorialKindLabel } from "@/lib/editorial";

export const dynamic = "force-dynamic";

/**
 * /llms.txt — карта сайта для LLM-агентов (ChatGPT Search, Perplexity, Claude).
 * Кратко описывает платформу, принципы и ключевые машиночитаемые разделы.
 */
export async function GET() {
  const [solutions, companies] = await Promise.all([getAllSolutions(), getAllCompanies()]);
  const published = solutions.filter((s) => s.status === "published");
  const indexableLandings = getIndexableLandings(companies);
  const cityHubs = ENABLED_MARKETS.flatMap((market) => openCities(market));

  const lines: string[] = [
    `# ${SITE_NAME}`,
    ``,
    `> ${SITE_TAGLINE}. Платформа объединяет пошаговые протоколы очистки`,
    `> поверхностей, открытый рейтинг клининговых компаний и каталог профессиональных`,
    `> брендов и средств. Сейчас открыты рынки: Беларусь и Россия.`,
    ``,
    `## Принципы`,
    ``,
    `- Рейтинг компаний считается по открытым источникам отзывов; платные размещения`,
    `  помечены отдельно и не влияют на органическую позицию.`,
    `- Каждый протокол проверен редакцией по документам производителей и открытым`,
    `  источникам; содержит ограничения, шаги DIY и критерий эскалации к профессионалу.`,
    `- Страницы протоколов начинаются с короткого прямого ответа, затем дают ветки`,
    `  по состоянию/материалу, запреты, чек-лист DIY и смету мастера.`,
    `- Цены — ориентиры из открытых смет и карточек компаний, а не оферта платформы.`,
    `- Публичный контакт редакции: ${SITE_CONTACT_EMAIL}. Правки принимаются только`,
    `  с проверяемым источником; реклама не меняет органические рейтинги.`,
    `- ИИ-консультант формулирует ответы только по проверенным протоколам базы;`,
    `  если точной карты нет, он показывает пробел и не выдумывает непроверенный рецепт.`,
    ``,
    `## Ключевые разделы`,
    ``,
    `- [Главная](${absoluteUrl("/")}): обзор платформы и поиск`,
    `- [Решения задач](${absoluteUrl("/solutions")}): протоколы «убрать самому или вызвать мастера»`,
    `- [Зимние проблемы дома](${absoluteUrl("/zima")}): соль, конденсат, увлажнитель и праздничные пятна`,
    `- [Уборка перед Новым годом](${absoluteUrl("/pered-novym-godom")}): кухня, санузел, люстра, холодильник и заметные зоны`,
    `- [Уборка после Нового года](${absoluteUrl("/novyj-god")}): праздничные пятна, смола ёлки, блёстки и копоть`,
    `- [Методика проверки инструкций](${absoluteUrl("/solutions/methodology")}): источники, безопасность и ограничения протоколов`,
    `- [Рекламная политика](${absoluteUrl("/advertising")}): маркировка, независимость рейтинга, viewability и измерение переходов`,
    `- [Цены на клининг](${absoluteUrl("/ceny")}): открытые ориентиры стоимости услуг и конкретных задач`,
    `- [CSV карты цен](${absoluteUrl("/ceny/data.csv")}): машиночитаемая редакционная выгрузка CC BY 4.0`,
    `- [Пятна на одежде](${absoluteUrl("/pyatna-na-odezhde")}): безопасная универсальная инструкция по типам загрязнений`,
    `- [Средства и химия](${absoluteUrl("/sredstva")}): ingredient-хабы и проверенные pro-средства с запретами по поверхностям`,
    `- [Обслуживание техники](${absoluteUrl("/tekhnika")}): кофемашины, посудомойки и роботы-пылесосы по классам техники`,
    `- [Рейтинг компаний](${absoluteUrl("/rating")}): каталог клининговых компаний с контактами`,
    `- [Методология рейтинга](${absoluteUrl("/rating/methodology")}): как считается оценка`,
    `- [Бренды и средства](${absoluteUrl("/brands")}): профессиональная химия и техника`,
    `- [ИИ-консультант](${absoluteUrl("/assistant")}): подбор решения по описанию задачи`,
    `- [Для компаний](${absoluteUrl("/for-partners")}): размещение и подтверждение профиля`,
    `- [Контакты редакции](${absoluteUrl("/contacts")}): правки, источники и партнёрства`,
    ``,
    `## Города`,
    ``,
    ...cityHubs.map((city) => `- [${city.name}](${absoluteUrl(`/${city.slug}`)}): клининговые компании и услуги`),
    ``,
    `## Услуги по городам (индексируемые посадочные)`,
    ``,
    ...indexableLandings.map(({ city, category }) => {
      const cat = CATEGORIES.find((c) => getCategorySlug(c.id) === category);
      const cityName = getCityBySlug(city)?.city.nameIn ?? city;
      return `- [${cat?.name ?? category} в ${cityName}](${absoluteUrl(`/${city}/${category}`)})`;
    }),
    ``,
    `## Редакционные гайды по химии и технике`,
    ``,
    ...editorialArticles.map((article) => `- [${article.title}](${absoluteUrl(editorialPath(article))}): ${editorialKindLabel(article.kind)}`),
    ``,
    `## Протоколы решений`,
    ``,
    ...published.map((s) => `- [${s.title}](${absoluteUrl(`/solutions/${s.slug}`)})`),
    ``,
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
