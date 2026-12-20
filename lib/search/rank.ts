import { SURFACE_LABELS } from "@/lib/solutions/meta";
import { tokenizeRussianStems, type IntentClassification } from "./intent-router";
import type { Solution } from "@/lib/types";

/**
 * Бытовые и химические синонимы по протоколам (по id или slug):
 * узкие протоколы содержат только маркеры самого загрязнения (без общих слов «окно», «диван», «пол»),
 * чтобы общий запрос «как помыть окно» не попадал в аварийный послестрой со скребком.
 */
export const SOLUTION_CHEMICAL_ALIASES: Record<string, string[]> = {
  "vino-na-divane": [
    "вино", "сок", "морс", "чай", "ягоды", "компот", "глинтвейн", "шампанское", "кола",
    "гранат", "вишня", "клубника", "черника", "свекла", "танин",
  ],
  "kofe-na-tekstile": [
    "кофе", "какао", "латте", "капучино", "эспрессо", "шоколад", "мороженое", "сливки",
    "молоко", "смесь", "йогурт", "соус", "подлива", "крем", "тирамису",
  ],
  "krov-na-matrase": [
    "кровь", "кровавый", "рана", "носом", "гемоглобин", "белок", "перекись",
  ],
  "mocha-i-zapah-matras": [
    "моча", "писал", "описался", "памперс", "горшок", "рвота", "тошнота", "ураты", "аммиак",
  ],
  "zapah-tabaka-v-kvartire": [
    "табак", "сигарета", "сигареты", "сигаретный", "сигаретного", "курение", "курево", "пепел", "пепельница", "никотин",
  ],
  "zapah-zhivotnyh-kover": [
    "кот", "кошка", "кошачий", "собака", "пес", "щенок", "котенок", "животное", "питомец",
    "метка", "пометил", "напрудил", "написал", "лоток",
  ],
  "flomaster-ruchka-na-divane": [
    "чернила", "паста", "шариковая", "гелевая", "маркер", "фломастер", "карандаш", "краска",
    "гуашь", "акварель", "зеленка", "йод", "помада", "тушь", "косметика", "штамп", "нарисовал",
  ],
  "vosk-zhvachka-na-kovre": [
    "жвачка", "жевательная", "резинка", "воск", "свеча", "свечка", "парафин", "стеарин",
    "пластилин", "слайм", "лизун", "смола", "прилипла",
  ],
  "poslestroy-zatirka-plitka": [
    "затирка", "фуга", "цемент", "плиточный", "раствор", "шпаклевка", "штукатурка", "гипс",
    "строительная", "послестрой",
  ],
  "poslestroy-okna-skotch": [
    "скотч", "лента", "малярный", "пленка", "наклейка", "стикер", "этикетка", "грунтовка",
    "монтажная", "пена", "прикипела",
  ],
  "zhir-vytyazhka-kuhnya": [
    "жир", "липкий", "масло", "копоть", "нагар", "гарь", "вытяжка", "решетка", "фильтр", "фартук",
  ],
  "vodny-kamen-dushevaya": [
    "известковый", "камень", "кальций", "жесткая", "белесый", "душ", "душевая", "кабина", "перегородка", "лейка",
  ],
  "nalet-chernaya-santehnika": [
    "черный", "черная", "матовый", "матовая", "смеситель", "кран", "облез", "посветлел", "pvd",
  ],
  "chernaya-plesen-shvy-vannaya": [
    "плесень", "грибок", "чернота", "черные", "почернел", "шов", "швы", "герметик", "силикон",
  ],
  "sledy-reziny-kleya-laminat": [
    "полосы", "подошва", "обувь", "колесики", "резина", "клей", "скотч",
  ],
  "zapah-syrosti-posle-potopa": [
    "потоп", "затопили", "залили", "соседи", "прорвало", "труба", "стояк", "сырость",
    "затхлый", "подвал", "сушка", "осушитель", "озонирование", "стяжка",
  ],
  "zapah-v-stiralnoy-mashine": [
    "стирка", "белье", "белья", "болото", "затхлый", "затхлость", "сырость", "манжета", "лоток", "барабан",
  ],
  "uborka-ofisa-posle-korporativa": [
    "офис", "корпоратив", "вечеринка", "праздник", "мероприятие", "бизнес", "коммерческий",
    "переговорная", "безнал", "договор", "акт",
  ],
  // Базовые технологические гиды (для частых общих вопросов)
  "guide-moika-okon-bez-razvodov": [
    "окно", "окна", "стекло", "стекла", "стеклопакет", "рама", "подоконник",
    "балкон", "лоджия", "зеркало", "разводы", "склидж", "водосгон", "окн",
  ],
  "guide-zapah-i-moika-holodilnika": [
    "холодильник", "морозилка", "морозильная", "камера", "полки", "дренаж", "протухло", "рыба", "мясо",
  ],
  "guide-chistka-duhovki-mikrovolnovki": [
    "духовка", "духовой", "противень", "микроволновка", "свч", "печь", "пригорело", "пригоревший", "подгоревший", "стеклокерамика", "плита",
  ],
  "guide-moika-pola-bez-razvodov": [
    "пол", "полы", "ламинат", "паркет", "кварцвинил", "линолеум", "швабра", "моп",
  ],
  "guide-obshchaya-chistka-divana": [
    "диван", "кресло", "обивка", "подлокотник", "засаленный", "мягкая", "мебель",
  ],
  "guide-obshchaya-chistka-kovra": [
    "ковер", "ковролин", "дорожка", "ворс", "палас", "ковр",
  ],
  "guide-chistka-matrasa-doma": [
    "матрас", "пот", "желтые", "чехол", "клещи",
  ],
  "guide-chistka-vanny-i-unitaza": [
    "ванна", "акриловая", "чугунная", "эмаль", "унитаз", "раковина", "умывальник", "санфаянс", "желтизна", "ржавчина", "мочевой", "ободок",
  ],
  "guide-chistka-stiralnoi-mashiny": [
    "стиральная", "стиралка", "барабан", "манжета", "резинка", "лоток", "накипь", "болото",
  ],
  "guide-generalnaya-uborka-kvartiry": [
    "генеральная", "поддерживающая", "квартира", "дом", "комната", "порядок",
  ],
};


/** Пища внутри духовки/СВЧ релевантна именно как сгоревший источник запаха, а не как любое пятно пищи на любой поверхности. */
const SOLUTION_COMBUSTION_ALIASES: Record<string, string[]> = {
  "guide-chistka-duhovki-mikrovolnovki": ["еда", "еды", "пища", "пищи"],
};

function combustionAliasesForSolution(s: Solution): string[] {
  return SOLUTION_COMBUSTION_ALIASES[s.id] ?? SOLUTION_COMBUSTION_ALIASES[s.slug] ?? [];
}

/**
 * Общие глаголы действия («помыть», «почистить», «убрать», «вывести»):
 * сами по себе не должны привязывать запрос к чужому протоколу, если предмет
 * чистки в запросе не совпал (например, «как помыть натяжной потолок» не должен
 * попадать в «мойку окон» только из-за слова «помыть»).
 */
const GENERIC_ACTION_STEMS = new Set(
  [
    "помыть", "мыть", "мытье", "вымыть", "отмыть", "промыть", "смыть",
    "почистить", "чистить", "чистка", "очистить", "отчистить",
    "убрать", "уборка", "убраться", "удалить", "удаление",
    "вывести", "оттереть", "протереть", "освежить", "сделать", "дома", "своими", "руками",
    "пролил", "пролила", "разлил", "разлила", "испачкал", "испачкала",
  ].flatMap((w) => tokenizeRussianStems(w))
);

/**
 * Общие типы проблемы и широкие локации не доказывают применимость конкретного
 * протокола: совпадение только по «запах + квартира» не должно подставлять
 * аварийный протокол после потопа под запрос про горелый пластик.
 */
const LOW_SIGNAL_CONTEXT_STEMS = new Set(
  [
    "пятно", "пятна", "загрязнение", "грязь", "след", "следы", "развод", "разводы", "пыль",
    "запах", "запахи", "вонь", "аромат", "дым", "гарь", "горелый", "горелого", "паленый", "пригоревший", "подгоревший",
    "квартира", "дом", "комната", "помещение",
    "свежее", "свежий", "старое", "старый", "засохшее", "срочно", "быстро", "самому", "время",
    "самостоятельно", "народными", "средство", "средствами", "можно", "нужно",
  ].flatMap((w) => tokenizeRussianStems(w))
);

const ODOR_QUERY_STEMS = new Set(
  ["запах", "запахи", "вонь", "воняет", "пахнет", "аромат"].flatMap((w) => tokenizeRussianStems(w))
);

/** Объекты/локации при запахе — не источник загрязнения: «запах пластика в холодильнике» не равен обычному запаху холодильника. */
const ODOR_OBJECT_CONTEXT_STEMS = new Set(
  [
    "квартира", "дом", "комната", "помещение", "кухня", "ванная", "туалет", "санузел",
    "балкон", "лоджия", "подвал", "гараж", "машина", "автомобиль", "авто", "салон",
    "холодильник", "морозилка", "шкаф", "гардероб", "обувь", "кроссовки", "сапоги", "кеды", "ботинки", "туфли", "ковер",
    "душ", "душевая", "кабина",
    "ковролин", "диван", "кресло", "матрас", "микроволновка", "свч", "духовка", "плита", "чайник", "вытяжка", "камин",
    "стиральная", "посудомоечная", "кондиционер", "увлажнитель",
  ].flatMap((w) => tokenizeRussianStems(w))
);

const GENERIC_PROBLEM_STEMS = new Set(
  ["пятно", "загрязнение", "грязь", "след", "развод", "пыль"].flatMap((w) => tokenizeRussianStems(w))
);

/** Объекты не являются химическим источником пятна: при неуказанном веществе лучше общий гид объекта, чем случайный винный/кофейный протокол. */
const SURFACE_OBJECT_CONTEXT_STEMS = new Set(
  [
    ...ODOR_OBJECT_CONTEXT_STEMS,
    ...["стена", "обои", "потолок", "пол", "окно", "стекло", "скатерть", "одежда", "пуховик", "фасад", "сантехника"].flatMap((w) =>
      tokenizeRussianStems(w)
    ),
  ]
);

/** Материалы тоже не являются источником пятна: «замша на диване» не должна уводить в протокол замшевых сапог. */
const MATERIAL_CONTEXT_STEMS = new Set(
  [
    "замша", "замшевый", "нубук", "нубуковый", "кожа", "кожаный", "экокожа", "велюр", "велюровый", "флок", "шенилл",
    "текстиль", "текстильный", "ткань", "тканевый", "хлопок", "лен", "шерсть", "рогожка", "жаккард",
    "пластик", "пластиковый", "дерево", "деревянный", "стекло", "стеклянный",
    "ламинат", "паркет", "плитка", "керамика", "керамический", "металл", "металлический", "сталь", "стальной",
    "алюминий", "алюминиевый", "хром", "хромированный", "микрофибра", "синтетика", "синтетический",
  ].flatMap((w) => tokenizeRussianStems(w))
);

/** Процесс/предмет стирки — полезный контекст домена, но не химический источник пятна или запаха. */
const PROCESS_CONTEXT_STEMS = new Set(
  ["стирка", "белье", "белья"].flatMap((w) => tokenizeRussianStems(w))
);

const LAUNDRY_DOMAIN_STEMS = new Set(
  ["стирка", "белье", "белья", "скатерть", "одежда", "пуховик", "ткань", "текстиль", "стиральная"].flatMap((w) =>
    tokenizeRussianStems(w)
  )
);

/** Событийный/временной контекст важен для сценария, но не является химическим источником. */
const EVENT_CONTEXT_STEMS = new Set(
  ["после", "ремонт", "время"].flatMap((w) => tokenizeRussianStems(w))
);

const NON_SOURCE_CONTEXT_STEMS = new Set([...SURFACE_OBJECT_CONTEXT_STEMS, ...MATERIAL_CONTEXT_STEMS, ...PROCESS_CONTEXT_STEMS, ...EVENT_CONTEXT_STEMS]);

/** Источники, чей remediation-протокол одновременно устраняет и причину запаха. Не путать с пятном клея/сольвента: удаление пятна не является протоколом от запаха. */
const ODOR_CAUSING_SOURCE_STEMS = new Set(
  ["плесень", "грибок"].flatMap((w) => tokenizeRussianStems(w))
);

function stemsOf(words: string[]): Set<string> {
  return new Set(words.flatMap((word) => tokenizeRussianStems(word)));
}

/** Морфологический fallback по словам, а не по подстроке: «еды» не должно совпадать с «следы». */
function rawContainsStem(rawText: string, stem: string): boolean {
  return rawText.split(/[^a-zа-я0-9]+/u).some((word) => word.length > 0 && word.startsWith(stem));
}

const SHOE_OBJECT_STEMS = stemsOf(["обувь", "кроссовки", "сапоги", "кеды", "ботинки", "туфли"]);
const VEHICLE_OBJECT_STEMS = stemsOf(["машина", "автомобиль", "авто", "салон"]);
const APPLIANCE_OBJECT_GROUPS: Array<[string, Set<string>]> = [
  ["appliance:fridge", stemsOf(["холодильник", "морозилка"])],
  ["appliance:microwave", stemsOf(["микроволновка", "свч"])],
  ["appliance:oven", stemsOf(["духовка", "духовой", "плита"])],
  ["appliance:kettle", stemsOf(["чайник"])],
  ["appliance:hood", stemsOf(["вытяжка"])],
  ["appliance:washing", stemsOf(["стиральная"])],
  ["appliance:dishwasher", stemsOf(["посудомоечная"])],
  ["appliance:conditioner", stemsOf(["кондиционер", "увлажнитель"])],
];

const COMBUSTION_QUERY_STEMS = stemsOf(["горелый", "горелого", "гарь", "паленый", "пригоревший", "подгоревший", "дым"]);
const COMBUSTION_EVIDENCE_STEMS = stemsOf([
  "горелый", "горелого", "гарь", "паленый", "пригоревший", "подгоревший", "дым", "пригорело", "подгорело", "плавится", "электрика", "сигарета", "сигаретный", "табак",
]);

function highRiskObjectGroups(stems: Set<string>): Set<string> {
  const groups = new Set<string>();
  if ([...SHOE_OBJECT_STEMS].some((stem) => stems.has(stem))) groups.add("shoes");
  if ([...VEHICLE_OBJECT_STEMS].some((stem) => stems.has(stem))) groups.add("vehicle");
  for (const [group, groupStems] of APPLIANCE_OBJECT_GROUPS) {
    if ([...groupStems].some((stem) => stems.has(stem))) groups.add(group);
  }
  return groups;
}

const BROAD_OBJECT_GROUPS: Array<[string, Set<string>]> = [
  ["textile", stemsOf(["ковер", "ковролин", "дорожка", "палас", "диван", "кресло", "матрас", "обивка", "мебель", "скатерть"])],
  ["bathroom", stemsOf(["ванная", "ванна", "туалет", "санузел", "душ", "душевая", "кабина", "унитаз", "раковина", "умывальник", "сантехника", "санфаянс"])],
  ["storage", stemsOf(["шкаф", "гардероб"])],
  ["balcony", stemsOf(["балкон", "лоджия"])],
  ["living-space", stemsOf(["квартира", "дом", "комната", "помещение", "спальня"])],
  ["kitchen", stemsOf(["кухня"])],
  ["structure", stemsOf(["стена", "обои", "потолок", "пол"])],
  ["glazing", stemsOf(["окно", "стекло", "стеклопакет", "рама", "подоконник", "зеркало"])],
  ["clothing", stemsOf(["одежда", "пуховик"])],
];

function objectGroups(stems: Set<string>): Set<string> {
  const groups = highRiskObjectGroups(stems);
  for (const [group, groupStems] of BROAD_OBJECT_GROUPS) {
    if ([...groupStems].some((stem) => stems.has(stem))) groups.add(group);
  }
  return groups;
}

const DELICATE_LEATHER_STEMS = stemsOf(["кожа", "кожаный", "экокожа", "замша", "замшевый", "нубук", "нубуковый"]);
const HARD_MATERIAL_STEMS = stemsOf([
  "пластик", "пластиковый", "дерево", "деревянный", "стекло", "стеклянный", "ламинат", "паркет",
  "плитка", "керамика", "керамический", "металл", "металлический", "сталь", "стальной", "алюминий", "алюминиевый", "хром", "хромированный",
]);

function intersectsAny(left: Set<string>, right: Set<string>): boolean {
  return [...left].some((stem) => right.has(stem));
}

export interface RankedSolutionMatch {
  solution: Solution;
  hits: number;
  primaryHits: number;
  matchedTokens: number;
  isGuide: boolean;
  /** Совпадение по предметному слову в title/keywords/aliases, а не только по «запаху» или шагам. */
  specificPrimaryHits: number;
  /** Совпадения по словам источника запаха («табак», «моча», «горелый пластик»). */
  odorSourceHits: number;
  /** true — протокол совпал только по общему типу проблемы/локации и не доказал химическую применимость. */
  weakEvidence: boolean;
}

function aliasesForSolution(s: Solution): string[] {
  return SOLUTION_CHEMICAL_ALIASES[s.id] ?? SOLUTION_CHEMICAL_ALIASES[s.slug] ?? [];
}

export function matchesQuery(haystacks: Array<string | undefined>, needle: string): boolean {
  const normalizedNeedle = needle.toLowerCase().replace(/ё/g, "е");
  return haystacks.some((value) => value?.toLowerCase().replace(/ё/g, "е").includes(normalizedNeedle));
}

export function rankSolutions(
  solutions: Solution[],
  normalizedQuery: string,
  target: IntentClassification["target"]
): Solution[] {
  const bySlug = target?.kind === "solution" ? solutions.find((s) => s.slug === target.slug && !s.id.startsWith("guide-")) : undefined;
  const matched = solutions.filter(
    (s) =>
      s.id !== bySlug?.id &&
      matchesQuery(
        [s.title, s.material, ...s.searchKeywords, ...aliasesForSolution(s)],
        normalizedQuery
      )
  );
  return [...(bySlug ? [bySlug] : []), ...matched];
}

/**
 * Токен-ранкер с русской морфологией и весами полей:
 * - Предметные основы (вещество, поверхность, объект) дают основной вес (3 балла в заголовке/ключах, 1 балл в описании);
 * - Общие глаголы («помыть», «почистить») дают бонус (+1) ТОЛЬКО если уже совпал хотя бы один предметный токен.
 */
/** true — запрос называет проблему и объект, но не называет вещество/источник («пятно на диване»). */
export function hasUnspecifiedProblemQuery(normalizedQuery: string): boolean {
  const queryStems = tokenizeRussianStems(normalizedQuery);
  const subjectStems = queryStems.filter((stem) => !GENERIC_ACTION_STEMS.has(stem));
  const effectiveSubjectStems = subjectStems.length > 0 ? subjectStems : queryStems;
  const specificSubjectStems = effectiveSubjectStems.filter((stem) => !LOW_SIGNAL_CONTEXT_STEMS.has(stem));
  return (
    effectiveSubjectStems.some((stem) => GENERIC_PROBLEM_STEMS.has(stem)) &&
    !specificSubjectStems.some((stem) => !NON_SOURCE_CONTEXT_STEMS.has(stem))
  );
}

export function rankSolutionsByTokensDetailed(solutions: Solution[], normalizedQuery: string): RankedSolutionMatch[] {
  const queryStems = tokenizeRussianStems(normalizedQuery);
  if (queryStems.length === 0) return [];

  const subjectStems = queryStems.filter((stem) => !GENERIC_ACTION_STEMS.has(stem));
  const actionStems = queryStems.filter((stem) => GENERIC_ACTION_STEMS.has(stem));
  const effectiveSubjectStems = subjectStems.length > 0 ? subjectStems : queryStems;
  const specificSubjectStems = new Set(effectiveSubjectStems.filter((stem) => !LOW_SIGNAL_CONTEXT_STEMS.has(stem)));
  const isOdorQuery = effectiveSubjectStems.some((stem) => ODOR_QUERY_STEMS.has(stem));
  // В конструкции «запах пластика/замши» материал является источником запаха,
  // а не поверхностью. Поэтому для odor-запросов исключаем из источников только объекты,
  // а для пятен — ещё и материалы («пятно на пластике»).
  const nonSourceContextStems = new Set([
    ...(isOdorQuery ? SURFACE_OBJECT_CONTEXT_STEMS : NON_SOURCE_CONTEXT_STEMS),
    ...PROCESS_CONTEXT_STEMS,
    ...EVENT_CONTEXT_STEMS,
  ]);
  const problemSourceStems = new Set(
    effectiveSubjectStems.filter(
      (stem) => specificSubjectStems.has(stem) && !ODOR_QUERY_STEMS.has(stem) && !nonSourceContextStems.has(stem)
    )
  );
  const queryObjectStems = new Set(effectiveSubjectStems.filter((stem) => SURFACE_OBJECT_CONTEXT_STEMS.has(stem)));
  const queryMaterialStems = new Set(effectiveSubjectStems.filter((stem) => MATERIAL_CONTEXT_STEMS.has(stem)));
  const hasUnspecifiedProblem = effectiveSubjectStems.some((stem) => GENERIC_PROBLEM_STEMS.has(stem)) &&
    !effectiveSubjectStems.some((stem) => specificSubjectStems.has(stem) && !NON_SOURCE_CONTEXT_STEMS.has(stem));
  const machineStem = tokenizeRussianStems("машина")[0];
  const bareMachineQuery = Boolean(
    machineStem &&
      effectiveSubjectStems.includes(machineStem) &&
      !effectiveSubjectStems.some((stem) => stem.startsWith("стиральн") || stem.startsWith("посудомоечн"))
  );
  const hasCombustionCue = isOdorQuery && effectiveSubjectStems.some((stem) => COMBUSTION_QUERY_STEMS.has(stem));
  const hasLaundryContext = effectiveSubjectStems.some((stem) => PROCESS_CONTEXT_STEMS.has(stem));

  const scored = solutions
    .map((s): RankedSolutionMatch => {
      const surfaceLabel = (SURFACE_LABELS as Record<string, string>)[s.surface] ?? s.surface;
      const aliases = [
        ...aliasesForSolution(s),
        ...(hasCombustionCue ? combustionAliasesForSolution(s) : []),
      ];
      const primaryText = [s.title, ...s.searchKeywords, ...aliases].join(" ");
      const secondaryText = [
        surfaceLabel,
        s.material ?? "",
        ...s.diySteps.map((step) => `${step.instruction} ${step.tip ?? ""}`),
      ].join(" ");

      const primaryStems = new Set(tokenizeRussianStems(primaryText));
      const secondaryStems = new Set(tokenizeRussianStems(secondaryText));
      // Объект совместимости проверяем по title/searchKeywords, а не по контекстным alias'ам:
      // «балкон» в гиде мойки окон — место установки окна, а не доказательство протокола плесени балкона.
      const objectEvidenceText = [s.title, ...s.searchKeywords].join(" ");
      const objectEvidenceStems = new Set(tokenizeRussianStems(objectEvidenceText));
      const objectTitleStems = new Set(tokenizeRussianStems(s.title));
      const rawPrimary = primaryText.toLowerCase().replace(/ё/g, "е");
      const rawSecondary = secondaryText.toLowerCase().replace(/ё/g, "е");
      const rawObjectEvidence = objectEvidenceText.toLowerCase().replace(/ё/g, "е");
      const rawObjectTitle = s.title.toLowerCase().replace(/ё/g, "е");

      let hits = 0;
      let primaryHits = 0;
      let matchedTokens = 0;
      let specificPrimaryHits = 0;
      let specificNonEventPrimaryHits = 0;
      let odorSourceHits = 0;
      let objectPrimaryHits = 0;
      const matchedProblemSourceStems = new Set<string>();
      const candidateObjectStems = new Set([...objectEvidenceStems].filter((stem) => SURFACE_OBJECT_CONTEXT_STEMS.has(stem)));
      for (const stem of effectiveSubjectStems) {
        if (primaryStems.has(stem) || rawContainsStem(rawPrimary, stem)) {
          hits += 3;
          primaryHits += 1;
          matchedTokens += 1;
          if (specificSubjectStems.has(stem)) {
            specificPrimaryHits += 1;
            if (!EVENT_CONTEXT_STEMS.has(stem)) specificNonEventPrimaryHits += 1;
          }
          // Материал в чужом протоколе («пластик» в инструкции про суперклей) не доказывает,
          // что этот протокол умеет убирать ЗАПАХ этого материала.
          if (problemSourceStems.has(stem) && !MATERIAL_CONTEXT_STEMS.has(stem)) {
            odorSourceHits += 1;
            matchedProblemSourceStems.add(stem);
          }
        } else if (secondaryStems.has(stem) || rawContainsStem(rawSecondary, stem)) {
          hits += 1;
          matchedTokens += 1;
        }
      }

      objectPrimaryHits = effectiveSubjectStems.filter(
        (stem) => queryObjectStems.has(stem) && (objectEvidenceStems.has(stem) || rawContainsStem(rawObjectEvidence, stem))
      ).length;
      const objectTitleHits = effectiveSubjectStems.filter(
        (stem) => queryObjectStems.has(stem) && (objectTitleStems.has(stem) || rawContainsStem(rawObjectTitle, stem))
      ).length;

      // Если ни один предметный корень не совпал — не притягиваем протокол за одно слово «помыть»
      if (matchedTokens === 0) {
        return {
          solution: s,
          hits: 0,
          primaryHits: 0,
          matchedTokens: 0,
          isGuide: s.id.startsWith("guide-"),
          specificPrimaryHits: 0,
          odorSourceHits: 0,
          weakEvidence: false,
        };
      }

      for (const stem of actionStems) {
        if (primaryStems.has(stem) || rawContainsStem(rawPrimary, stem)) {
          hits += 2;
          primaryHits += 1;
        }
      }

      // Само слово «гарь/пригорело» в протоколе не доказывает безопасность при неизвестном
      // источнике запаха: гарь может быть пищевым налётом, но также электрикой или плавящимся пластиком.
      // Нужен прямой матч названного источника («еда», «табак») в title/keywords/aliases.
      const combustionMismatch = hasCombustionCue && odorSourceHits === 0;
      const odorCausingSourceHit =
        odorSourceHits > 0 && [...matchedProblemSourceStems].some((stem) => ODOR_CAUSING_SOURCE_STEMS.has(stem));
      const combustionSourceHit = hasCombustionCue && odorSourceHits > 0;
      const odorRelevant =
        s.problemType === "odor" ||
        odorCausingSourceHit ||
        combustionSourceHit ||
        [...ODOR_QUERY_STEMS].some((stem) => primaryStems.has(stem) || rawContainsStem(rawPrimary, stem));
      const applianceMismatch =
        bareMachineQuery && (rawPrimary.includes("стиральн") || rawPrimary.includes("посудомоечн"));
      // Если пользователь назвал другой объект, протокол с явным несовпадающим объектом не считается
      // доказанным только из-за совпадения материала или химического источника.
      const queryHighRiskGroups = highRiskObjectGroups(queryObjectStems);
      const candidateHighRiskGroups = highRiskObjectGroups(candidateObjectStems);
      const sharesHighRiskGroup = [...queryHighRiskGroups].some((group) => candidateHighRiskGroups.has(group));
      const involvesHighRiskObject = queryHighRiskGroups.size > 0 || candidateHighRiskGroups.size > 0;
      // Для high-risk объекта недостаточно совпасть по вторичному материалу:
      // «стекло чайника» не делает оконный гид инструкцией для чайника.
      const queryHighRiskMismatch =
        queryHighRiskGroups.size > 0 && candidateObjectStems.size > 0 && !sharesHighRiskGroup;
      const candidateHighRiskMismatch =
        candidateHighRiskGroups.size > 0 &&
        queryObjectStems.size > 0 &&
        objectPrimaryHits === 0 &&
        !sharesHighRiskGroup;
      const queryAllObjectGroups = objectGroups(queryObjectStems);
      const candidateAllObjectGroups = objectGroups(candidateObjectStems);
      const sharesObjectGroup = [...queryAllObjectGroups].some((group) => candidateAllObjectGroups.has(group));
      // Если обе стороны явно назвали разные классы объектов («душ» и «квартира»,
      // «чайник» и «окно»), совпадение по химии или материалу не делает протокол переносимым.
      const incompatibleObjectGroups =
        queryObjectStems.size > 0 &&
        candidateObjectStems.size > 0 &&
        queryAllObjectGroups.size > 0 &&
        candidateAllObjectGroups.size > 0 &&
        !sharesObjectGroup;
      const laundryDomainHit =
        [...LAUNDRY_DOMAIN_STEMS].some((stem) => primaryStems.has(stem) || rawContainsStem(rawPrimary, stem)) ||
        candidateHighRiskGroups.has("appliance:washing");
      const laundryMismatch = hasLaundryContext && queryObjectStems.size === 0 && !laundryDomainHit;
      const objectMismatch =
        laundryMismatch ||
        (involvesHighRiskObject && queryObjectStems.size > 0 && candidateObjectStems.size > 0 &&
          (queryHighRiskMismatch || candidateHighRiskMismatch)) ||
        incompatibleObjectGroups;
      const materialEvidenceStems = new Set(tokenizeRussianStems(`${s.material ?? ""} ${s.title}`));
      const candidateSoftTextile =
        s.surface === "upholstery" || s.surface === "carpet" || s.surface === "mattress" ||
        intersectsAny(materialEvidenceStems, stemsOf(["текстиль", "ткань", "велюр", "флок", "шенилл", "рогожка", "жаккард", "хлопок", "лен", "шерсть"]));
      const candidateDelicateLeather = intersectsAny(materialEvidenceStems, DELICATE_LEATHER_STEMS);
      const queryHardMaterial = intersectsAny(queryMaterialStems, HARD_MATERIAL_STEMS);
      const queryDelicateLeather = intersectsAny(queryMaterialStems, DELICATE_LEATHER_STEMS);
      // Текстильная экстракция не переносится на пластик/дерево/стекло, а протокол
      // для шенилла/рогожки не считается безопасным для кожи, замши или нубука.
      const candidateSupportsQueryMaterial = intersectsAny(queryMaterialStems, materialEvidenceStems);
      const materialMismatch =
        (queryHardMaterial && candidateSoftTextile && !candidateSupportsQueryMaterial) ||
        // Общий объектный гид можно вернуть как навигационный/триажный результат:
        // engine уже отдельно обрежет несовместимые шаги. А вот конкретный протокол
        // пятна нельзя считать применимым к коже/замше без явной поддержки материала.
        (queryDelicateLeather && !candidateDelicateLeather && !s.id.startsWith("guide-"));
      // Явное совпадение объекта важнее абстрактно похожей химии: «плесень на балконе»
      // должна выбирать балконный протокол, а не просто любой гид про плесень.
      hits += objectPrimaryHits * 2 + objectTitleHits * 2;
      const broadGeneralGuide = s.id === "guide-generalnaya-uborka-kvartiry";
      const sourceMissing = problemSourceStems.size > 0 && odorSourceHits === 0;
      const weakEvidence = applianceMismatch || objectMismatch || materialMismatch || combustionMismatch || sourceMissing || (isOdorQuery
        ? !odorRelevant || specificNonEventPrimaryHits === 0
        : specificPrimaryHits === 0 && !broadGeneralGuide);

      return {
        solution: s,
        hits,
        primaryHits,
        matchedTokens,
        isGuide: s.id.startsWith("guide-"),
        specificPrimaryHits,
        odorSourceHits,
        // Конкретный источник/объект («горелый пластик») важнее общего слова «запах».
        // Без доказательства в title/keywords/aliases вторичное совпадение в шагах не считается.
        weakEvidence,
      };
    })
    // Случайное попадание ОДНОГО корня только в текст шагов/материала (например, «стол»
    // в запросе про суперклей) — не повод выдавать чужой протокол: честный пробел базы
    // безопаснее и полезнее нерелевантной карточки.
    .filter((x) => x.hits > 0 && (x.primaryHits > 0 || x.matchedTokens >= 2));

  // Если в запросе есть только общие действия + поверхность (1 предметный корень, например «помыть окно»),
  // базовый технологический гид (isGuide) получает приоритет перед аварийным послестроем.
  const onlyGeneralSurfaceQuery = effectiveSubjectStems.length <= 1 && actionStems.length > 0;

  scored.sort((a, b) => {
    if ((onlyGeneralSurfaceQuery || hasUnspecifiedProblem) && a.isGuide !== b.isGuide) {
      return a.isGuide ? -1 : 1;
    }
    return (
      b.matchedTokens - a.matchedTokens ||
      b.primaryHits - a.primaryHits ||
      b.hits - a.hits
    );
  });
  return scored;
}

/**
 * Токен-ранкер с русской морфологией и весами полей:
 * - Предметные основы (вещество, поверхность, объект) дают основной вес (3 балла в заголовке/ключах, 1 балл в описании);
 * - Общие глаголы («помыть», «почистить») дают бонус (+1) ТОЛЬКО если уже совпал хотя бы один предметный токен;
 * - совпадение только по generic-словам («запах», «квартира») отбрасывается как недоказанная подстановка.
 */
export function rankSolutionsByTokens(solutions: Solution[], normalizedQuery: string): Solution[] {
  return rankSolutionsByTokensDetailed(solutions, normalizedQuery)
    .filter((match) => !match.weakEvidence)
    .map((match) => match.solution);
}

/** Объединение двух ранкеров без дублей, порядок первого сохраняется. */
export function mergeRanked(first: Solution[], second: Solution[]): Solution[] {
  return [...new Map([...first, ...second].map((s) => [s.id, s])).values()];
}
