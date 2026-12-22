import { CLOTHING_STAINS_SOLUTION_SLUGS } from "./clothing-stains";
import { NEW_YEAR_SOLUTION_SLUGS } from "./new-year";
import { PRE_NEW_YEAR_SOLUTION_SLUGS } from "./pre-new-year";
import { WINTER_SOLUTION_SLUGS } from "./winter";

export interface EditorialCollectionLink {
  href: string;
  label: string;
  description: string;
}

const COLLECTIONS: (EditorialCollectionLink & { slugs: readonly string[] })[] = [
  {
    href: "/novyj-god",
    label: "Уборка после Нового года",
    description: "Аварийный порядок для праздничных пятен, смолы, иголок и реагентов.",
    slugs: NEW_YEAR_SOLUTION_SLUGS,
  },
  {
    href: "/pered-novym-godom",
    label: "Подготовка дома к празднику",
    description: "Кухня, санузел, свет и запахи — то, что гости замечают первым.",
    slugs: PRE_NEW_YEAR_SOLUTION_SLUGS,
  },
  {
    href: "/pyatna-na-odezhde",
    label: "Пятна на одежде и текстиле",
    description: "Тип загрязнения, ярлык ткани и безопасная последовательность до сушки.",
    slugs: CLOTHING_STAINS_SOLUTION_SLUGS,
  },
  {
    href: "/zima",
    label: "Зимние проблемы дома",
    description: "Соль, реагенты, конденсат, плесень и сезонные разводы без лишней химии.",
    slugs: WINTER_SOLUTION_SLUGS,
  },
];

/** Редакционные хабы, в которые входит протокол: обратная перелинковка без шаблонного спама на всех страницах. */
export function editorialCollectionsForSolution(slug: string): EditorialCollectionLink[] {
  return COLLECTIONS.filter(({ slugs }) => slugs.includes(slug)).map(({ slugs: _slugs, ...link }) => link);
}
