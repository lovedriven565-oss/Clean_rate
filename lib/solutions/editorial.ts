/**
 * E-E-A-T атрибуция протоколов решений.
 * До появления персонального эксперта протоколы подписывает редакция лаборатории —
 * честная организация-автор вместо вымышленных ФИО.
 */
export const SOLUTION_REVIEWER = "Редакция технологов ChistoLab";

export const SOLUTION_METHODOLOGY_URL = "https://chistolab.pro/solutions/methodology";
export const IICRC_UPHOLSTERY_URL = "https://iicrc.org/wp-content/uploads/2023/01/Tip-Sheet-Upholstery.pdf";
export const PROCHEM_SDS_URL = "https://prochem.co.uk/safety-data-sheets/";
export const KIEHL_CARP_DETA_URL = "https://www.kiehl-group.com/en/PM/Products/Product-range/Buildings/Carpet-cleaning/Carp-Deta";
export const CDC_BLEACH_URL = "https://www.cdc.gov/hygiene/about/cleaning-and-disinfecting-with-bleach.html";
export const EPA_MOLD_URL = "https://www.epa.gov/mold/mold-cleanup-your-home";
export const HANSGROHE_CARE_URL = "https://www.hansgrohe.com/bath/guide/care-and-service/care-tips-for-faucets";
export const SHOWER_GLASS_CARE_URL = "https://fleurco.com/news/microtek-glass-cleaning";
export const KITCHEN_CARE_URL = "https://www.nolte-kuechen.com/en-gb/private-customers/inspiration/magazine/kitchen-cleaning";
export const LAMINATE_CARE_URL = "https://tarketthome.com/TarkettResidential/media/Tarkett-Residential/Product%20Documents/Hard%20Flooring/Laminate/Laminate-Care-Maintenance-Guide.pdf?ext=.pdf";
export const NIKE_SHOE_CARE_URL = "https://www.nike.com/a/how-to-clean-shoes";
export const LG_WASHER_CARE_URL = "https://www.lg.com/us/support/help-library/lg-washer-how-to-clean-the-tub-of-your-lg-washing-machine--20150635948425";
export const SAMSUNG_FRIDGE_CARE_URL = "https://www.samsung.com/sa_en/support/home-appliances/when-there-is-a-bad-odour-in-refrigerator-or-when-water-ice-tastes-smells-bad/";
export const BOSCH_OVEN_CARE_URL = "https://www.bosch-home.com/us/owner-support/get-support/support-selfhelp-ovens-cleaning-cleaning-your-oven-with-vinegar";
export const SAMSUNG_MICROWAVE_CARE_URL = "https://www.samsung.com/us/support/answer/ANS10004814/";
export const DELONGHI_KETTLE_CARE_URL = "https://www.delonghi.com/en-gb/faqs/How-do-I-descale-my-kettle/a/17333";
export const CANADA_GOOSE_CARE_URL = "https://www.canadagoose.com/en-ca/pages/product-care";
export const EPA_HUMIDIFIER_URL = "https://www.epa.gov/indoor-air-quality-iaq/use-and-care-home-humidifiers";

/**
 * Базовые проверяемые источники. Это не доказательство результата на каждом
 * изделии, а внешние документы для правил совместимости и безопасности.
 */
export const SOLUTION_DEFAULT_SOURCES = [
  SOLUTION_METHODOLOGY_URL,
  IICRC_UPHOLSTERY_URL,
  PROCHEM_SDS_URL,
];

interface EditorialContext {
  slug?: string;
  surface?: string;
  problemType?: string;
}

function uniqueSources(urls: string[]): string[] {
  return [...new Set(urls)];
}

/** Возвращает релевантные источники по типу задачи, а не одинаковую декоративную отписку. */
export function getSolutionDefaultSources(context: EditorialContext): string[] {
  const slug = context.slug ?? "";
  const surface = context.surface ?? "";
  const textileSurface = ["upholstery", "mattress", "carpet"].includes(surface);

  if (slug === "gryaz-na-belyh-krossovkah") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, NIKE_SHOE_CARE_URL]);
  }
  if (slug === "zapah-v-stiralnoy-mashine") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, LG_WASHER_CARE_URL, CDC_BLEACH_URL]);
  }
  if (slug === "zapah-v-holodilnike") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, SAMSUNG_FRIDGE_CARE_URL]);
  }
  if (slug === "zhir-v-duhovom-shkafu") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, BOSCH_OVEN_CARE_URL]);
  }
  if (slug === "zhir-i-zapah-v-mikrovolnovke") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, SAMSUNG_MICROWAVE_CARE_URL]);
  }
  if (slug === "nakip-v-chaynike") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, DELONGHI_KETTLE_CARE_URL]);
  }
  if (slug.startsWith("sol-na-") || slug === "razvody-na-puhovike-posle-stirki") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, CANADA_GOOSE_CARE_URL]);
  }
  if (slug.includes("uvlazhnitel")) {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, EPA_HUMIDIFIER_URL]);
  }
  if (slug.includes("plesen") || slug.includes("syrosti")) {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, EPA_MOLD_URL, CDC_BLEACH_URL]);
  }
  if (slug === "nalet-chernaya-santehnika") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, HANSGROHE_CARE_URL]);
  }
  if (slug === "vodny-kamen-dushevaya") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, SHOWER_GLASS_CARE_URL, HANSGROHE_CARE_URL]);
  }
  if (slug === "zhir-na-kuhonnyh-fasadah") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, KITCHEN_CARE_URL]);
  }
  if (slug === "sledy-reziny-kleya-laminat") {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, LAMINATE_CARE_URL]);
  }
  if (textileSurface) {
    return uniqueSources([SOLUTION_METHODOLOGY_URL, IICRC_UPHOLSTERY_URL, PROCHEM_SDS_URL, KIEHL_CARP_DETA_URL]);
  }

  return uniqueSources([SOLUTION_METHODOLOGY_URL, PROCHEM_SDS_URL, CDC_BLEACH_URL]);
}

/** Человекочитаемые подписи известных источников для UI вместо сырых URL. */
export const SOLUTION_SOURCE_LABELS: Record<string, string> = {
  [SOLUTION_METHODOLOGY_URL]: "Методика проверки инструкций ChistoLab",
  [IICRC_UPHOLSTERY_URL]: "IICRC: уход за мебельной обивкой и риски переувлажнения",
  [PROCHEM_SDS_URL]: "Prochem: паспорта безопасности и технические карты средств",
  [KIEHL_CARP_DETA_URL]: "Kiehl Carp-Deta: цветостойкость и точечная чистка текстиля",
  [CDC_BLEACH_URL]: "CDC: безопасное использование хлорных средств",
  [EPA_MOLD_URL]: "EPA: устранение плесени и контроль влажности",
  [HANSGROHE_CARE_URL]: "hansgrohe: уход за сантехникой и удаление налёта без абразива",
  [SHOWER_GLASS_CARE_URL]: "Fleurco: уход за стеклом душевой и жёсткая вода",
  [KITCHEN_CARE_URL]: "Nolte Küchen: уход за кухонными фасадами",
  [LAMINATE_CARE_URL]: "Tarkett: эксплуатация и пятна на ламинате",
  [NIKE_SHOE_CARE_URL]: "Nike: официальная чистка обуви мягким раствором и сушка на воздухе",
  [LG_WASHER_CARE_URL]: "LG: очистка барабана, фильтра, лотка и манжеты стиральной машины",
  [SAMSUNG_FRIDGE_CARE_URL]: "Samsung: устранение запаха в холодильнике раствором соды",
  [BOSCH_OVEN_CARE_URL]: "Bosch: очистка духовки тёплым мыльным раствором и правила self-clean",
  [SAMSUNG_MICROWAVE_CARE_URL]: "Samsung: паровая очистка микроволновки водой с лимоном",
  [DELONGHI_KETTLE_CARE_URL]: "De’Longhi: регулярная декальцинация чайника уксусным раствором",
  [CANADA_GOOSE_CARE_URL]: "Canada Goose: уход за обувью, кожей, замшей и пуховыми изделиями",
  [EPA_HUMIDIFIER_URL]: "EPA: ежедневная смена воды, очистка увлажнителя и вода с низкой минерализацией",
};

/**
 * Фиксированная дата контента seed-протоколов. Date.now() здесь нельзя:
 * fallback пересобирается при каждом билде, и dateModified «прыгала» бы
 * при каждом деплое — это имитация свежести, а не факт.
 */
export const SOLUTION_SEED_DATE = "2026-01-15T00:00:00.000Z";
