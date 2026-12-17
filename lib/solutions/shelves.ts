import type { Solution } from "@/lib/types";

/**
 * Тематические полки протоколов (общие для dev-витрин и прод-главной).
 *
 * Полки собираются только из published-решений: счётчик каждой обложки
 * вычисляется предикатом над реальными данными, href ведёт на настоящий
 * фильтр /solutions (параметры type/surface читает SolutionsExplorer).
 * Полка без совпадений исключается — фиктивных обложек и «популярности» нет.
 */

export interface TaskShelfCover {
  id: string;
  title: string;
  note: string;
  href: string;
  img: string;
  imgAlt: string;
  featured: boolean;
  count: number;
  slugs: string[];
}

interface ShelfDef {
  id: string;
  title: string;
  note: string;
  href: string;
  img: string;
  imgAlt: string;
  featured?: boolean;
  match: (s: Solution) => boolean;
}

const SHELF_DEFS: ShelfDef[] = [
  {
    id: "stains",
    title: "Пятна",
    note: "Вино, кофе, кровь, жир",
    href: "/solutions?type=stain",
    img: "/shelves/stains.jpg",
    imgAlt: "Опрокинутый бокал с разлитым тёмным напитком",
    featured: true,
    match: (s) => s.problemType === "stain",
  },
  {
    id: "odors",
    title: "Запахи",
    note: "Моча, сырость, затхлость",
    href: "/solutions?type=odor",
    img: "/shelves/odors.jpg",
    imgAlt: "Собака лежит на тёмном ковре в гостиной",
    match: (s) => s.problemType === "odor",
  },
  {
    id: "renovation",
    title: "После ремонта",
    note: "Затирка, клей, строительная пыль",
    href: "/solutions?type=postrenovation",
    img: "/shelves/renovation.jpg",
    imgAlt: "Пустая комната во время ремонта: лестница и упаковки покрытий",
    match: (s) => s.problemType === "postrenovation",
  },
  {
    id: "kitchen",
    title: "Кухня",
    note: "Жир и нагар",
    href: "/solutions?surface=kitchen",
    img: "/shelves/kitchen.jpg",
    imgAlt: "Загрязнённая газовая плита с нагаром на конфорках",
    match: (s) => s.surface === "kitchen",
  },
  {
    id: "bathroom",
    title: "Ванная и стекло",
    note: "Налёт и водный камень",
    href: "/solutions?surface=bathroom",
    img: "/shelves/bathroom.jpg",
    imgAlt: "Душевая кабина со стеклянными дверцами",
    match: (s) => s.surface === "bathroom",
  },
  {
    id: "window",
    title: "Окна и откосы",
    note: "Конденсат, швы и плесень",
    href: "/solutions?surface=window",
    img: "/shelves/window.jpg",
    imgAlt: "Стеклопакет и оконные откосы в комнате",
    match: (s) => s.surface === "window",
  },
  {
    id: "home-care",
    title: "Обувь, текстиль и техника",
    note: "Соль, разводы и белый налёт",
    href: "/solutions?surface=other",
    img: "/shelves/home-care.jpg",
    imgAlt: "Белые кроссовки во время бережной чистки",
    match: (s) => s.surface === "other" && s.audience !== "b2b",
  },
  {
    id: "general",
    title: "Особые задачи",
    note: "Блёстки, моль и уборка после событий",
    href: "/solutions?type=general",
    img: "/shelves/general.jpg",
    imgAlt: "Корзина с микрофиброй, липким роликом, фонариком и мягкой щёткой для особых задач уборки",
    match: (s) => s.problemType === "general",
  },
];

/**
 * Обложки полок для переданных решений. Берутся только опубликованные
 * решения, полки без единого совпадения не рендерятся.
 */
export function buildTaskShelves(solutions: Solution[]): TaskShelfCover[] {
  const published = solutions.filter((s) => s.status === "published");
  return SHELF_DEFS.flatMap((def) => {
    const matched = published.filter(def.match);
    if (matched.length === 0) return [];
    return [
      {
        id: def.id,
        title: def.title,
        note: def.note,
        href: def.href,
        img: def.img,
        imgAlt: def.imgAlt,
        featured: def.featured === true,
        count: matched.length,
        slugs: matched.map((s) => s.slug),
      },
    ];
  });
}
