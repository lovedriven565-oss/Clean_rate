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
    "ванна", "акриловая", "чугунная", "эмаль", "унитаз", "раковина", "умывальник", "сантехника", "санфаянс", "желтизна", "ржавчина", "мочевой", "ободок",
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
    "вывести", "оттереть", "протереть", "освежить", "сделать", "своими", "руками",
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
    "пятно", "пятна", "загрязнение", "грязь", "след", "следы", "развод", "разводы", "пыль", "налет", "затхлость", "затхлый", "сырость", "болото",
    "запах", "запахи", "вонь", "аромат", "дым", "гарь", "горелый", "горелого", "паленый", "пригоревший", "подгоревший",
    "квартира", "дом", "комната", "помещение",
    "свежее", "свежий", "старое", "старый", "засохшее", "срочно", "быстро", "самому", "время",
    "самостоятельно", "народными", "средство", "средствами", "можно", "нужно", "ходит", "ходить",
  ].flatMap((w) => tokenizeRussianStems(w))
);

const ODOR_QUERY_STEMS = new Set(
  ["запах", "запахи", "вонь", "воняет", "пахнет", "аромат"].flatMap((w) => tokenizeRussianStems(w))
);

/** Объекты/локации при запахе — не источник загрязнения: «запах пластика в холодильнике» не равен обычному запаху холодильника. */
const ODOR_OBJECT_CONTEXT_STEMS = new Set(
  [
    "квартира", "дом", "комната", "помещение", "кухня", "ванная", "ванна", "туалет", "унитаз", "раковина", "санузел",
    "коридор", "прихожая", "спальня", "гостиная", "детская", "кладовая", "офис",
    "балкон", "лоджия", "подвал", "гараж", "машина", "автомобиль", "авто", "салон",
    "холодильник", "морозилка", "шкаф", "гардероб", "кухонный", "кухонная", "кухонных", "обувь", "кроссовки", "сапоги", "кеды", "ботинки", "туфли", "ковер",
    "душ", "душевая", "кабина", "кран", "смеситель",
    "ковролин", "палас", "дорожка", "диван", "кресло", "матрас", "микроволновка", "свч", "духовка", "плита", "чайник", "вытяжка", "камин",
    "стиральная", "стиралка", "посудомоечная", "кондиционер", "увлажнитель",
    "футболка", "майка", "рубашка", "джинсы", "брюки", "шорты", "платье", "юбка", "кофта", "свитер", "толстовка", "блуза", "куртка", "пальто", "костюм", "пиджак",
  ].flatMap((w) => tokenizeRussianStems(w))
);

const GENERIC_PROBLEM_STEMS = new Set(
  ["пятно", "загрязнение", "грязь", "след", "развод", "налет", "пыль"].flatMap((w) => tokenizeRussianStems(w))
);

/** Объекты не являются химическим источником пятна: при неуказанном веществе лучше общий гид объекта, чем случайный винный/кофейный протокол. */
const SURFACE_OBJECT_CONTEXT_STEMS = new Set(
  [
    ...ODOR_OBJECT_CONTEXT_STEMS,
    ...[
      "стена", "обои", "потолок", "потолке", "пол", "окно", "стекло", "скатерть", "одежда", "пуховик", "фасад", "обивка", "сантехника",
      "утюг", "духовой", "стол", "столешница", "мебель", "плитка", "керамика", "ламинат", "паркет", "пластик", "дерево", "деревянный",
    ].flatMap((w) =>
      tokenizeRussianStems(w)
    ),
  ]
);

/** Материалы тоже не являются источником пятна: «замша на диване» не должна уводить в протокол замшевых сапог. */
const MATERIAL_CONTEXT_STEMS = new Set(
  [
    "замша", "замшевый", "нубук", "нубуковый", "кожа", "кожаный", "экокожа", "велюр", "велюровый", "флок", "шенилл",
    "текстиль", "текстильный", "ткань", "тканевый", "хлопок", "лен", "шерсть", "шерстяной", "шерстяная",
    "шелк", "шёлк", "шелковый", "шелковая", "кашемир", "кашемировый", "рогожка", "жаккард",
    "пластик", "пластиковый", "дерево", "деревянный", "стекло", "стеклянный",
    "ламинат", "паркет", "плитка", "керамика", "керамический", "металл", "металлический", "сталь", "стальной",
    "алюминий", "алюминиевый", "хром", "хромированный", "микрофибра", "синтетика", "синтетический",
  ].flatMap((w) => tokenizeRussianStems(w))
);

/** Визуальные атрибуты («чёрный кран», «белая рубашка») уточняют объект,
 * но не являются химическим источником загрязнения. Иначе слово «чёрный»
 * ошибочно доказывает протокол пота/дезодоранта для любой чёрной вещи. */
const ATTRIBUTE_CONTEXT_STEMS = new Set(
  [
    "белый", "белая", "белое", "белые", "белесый", "белёсый", "белесая", "белёсая", "беловатый", "беловатая", "черный", "чёрный", "черная", "чёрная", "черное", "чёрное", "черные", "чёрные",
    "цвет", "цветной", "цветная", "светлый", "светлая", "темный", "тёмный", "темная", "тёмная", "матовый", "матовая", "глянцевый", "глянцевая",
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
const EVENT_SPECIFIC_STEMS = stemsOf(["потоп", "затопление", "пожар", "задымление"]);

const GRAMMAR_CONTEXT_STEMS = new Set(["не", "нет", "только", "есть", "был", "была", "было", "идет", "идёт", "исходит", "просто"].flatMap((w) => tokenizeRussianStems(w)));

const QUESTION_FUNCTION_WORDS = new Set([
  "а", "в", "во", "на", "у", "из", "с", "со", "по", "от", "до", "под", "над", "для", "про", "о", "об", "обо",
  "и", "или", "ли", "же", "это", "там", "здесь", "есть", "была", "был", "было", "как", "что", "мне", "нам", "вам",
]);

const NON_SOURCE_CONTEXT_STEMS = new Set([...SURFACE_OBJECT_CONTEXT_STEMS, ...MATERIAL_CONTEXT_STEMS, ...ATTRIBUTE_CONTEXT_STEMS, ...PROCESS_CONTEXT_STEMS, ...EVENT_CONTEXT_STEMS, ...GRAMMAR_CONTEXT_STEMS]);

/** Служебные слова заголовков не являются химическим источником. Если после их исключения
 * в title остаётся вещество, которого пользователь не называл, протокол нельзя выбирать
 * по одному generic-слову «пятно/развод/налёт». */
const TITLE_NON_SOURCE_STEMS = new Set([
  ...NON_SOURCE_CONTEXT_STEMS,
  ...GENERIC_PROBLEM_STEMS,
  ...ODOR_QUERY_STEMS,
  ...GENERIC_ACTION_STEMS,
  ...stemsOf([
    "чистка", "очистка", "удаление", "освежение", "мойка", "уход", "ухода", "как", "чем", "без",
    "дома", "домашних", "условиях", "своими", "руками", "быстро", "самому", "самостоятельно",
  ]),
]);

/** Источники, чей remediation-протокол одновременно устраняет и причину запаха. Не путать с пятном клея/сольвента: удаление пятна не является протоколом от запаха. */
const ODOR_CAUSING_SOURCE_STEMS = new Set(
  ["плесень", "грибок"].flatMap((w) => tokenizeRussianStems(w))
);

function stemsOf(words: string[]): Set<string> {
  return new Set(words.flatMap((word) => tokenizeRussianStems(word)));
}

/** Морфологический fallback по словам, а не по подстроке: «еды» не должно совпадать с «следы». */
function rawContainsStem(rawText: string, stem: string): boolean {
  return rawText.split(/[^a-zа-я0-9]+/u).some((word) => {
    if (word.length === 0 || !word.startsWith(stem)) return false;
    // Морфологический fallback допускает только короткое окончание. Для коротких
    // корней fallback отключён: «клей» и «клещи» — разные вещи, хотя оба начинаются с «кле».
    // Нормальные формы всё равно совпадают через tokenizeRussianStems.
    if (stem.length <= 3) return word === stem;
    return word.length - stem.length <= 3;
  });
}

const SHOE_OBJECT_STEMS = stemsOf(["обувь", "кроссовки", "сапоги", "кеды", "ботинки", "туфли"]);
const VEHICLE_OBJECT_STEMS = stemsOf(["машина", "автомобиль", "авто", "салон"]);
const APPLIANCE_OBJECT_GROUPS: Array<[string, Set<string>]> = [
  ["appliance:fridge", stemsOf(["холодильник", "морозилка"])],
  ["appliance:microwave", stemsOf(["микроволновка", "свч"])],
  ["appliance:oven", stemsOf(["духовка", "духовой", "плита"])],
  ["appliance:kettle", stemsOf(["чайник"])],
  ["appliance:hood", stemsOf(["вытяжка"])],
  ["appliance:washing", stemsOf(["стиральная", "стиралка"])],
  ["appliance:dishwasher", stemsOf(["посудомоечная"])],
  ["appliance:conditioner", stemsOf(["кондиционер", "увлажнитель"])],
  ["appliance:iron", stemsOf(["утюг"])],
];

const SPECIALIZED_FIXTURE_STEMS = stemsOf(["камин", "душ", "душевая", "кабина", "унитаз", "раковина", "умывальник", "сантехника", "санфаянс", "кран", "смеситель"]);
// Налёт/отложения здесь технологически ожидаемы даже без точного названия вещества.
// Духовка сюда не входит: неустановленный «налёт» не доказывает жир и не разрешает нагрев.
const INHERENT_RESIDUE_OBJECT_STEMS = stemsOf(["камин", "душ", "душевая", "кабина", "чайник", "утюг", "кран", "смеситель", "раковина", "унитаз", "сантехника", "санфаянс"]);
const ANIMAL_OWNER_STEMS = stemsOf(["кошка", "кошки", "кот", "кота", "кошачья", "собака", "собаки", "пес", "пса", "собачья", "питомец", "животное", "хомяк", "кролик", "лоток"]);
const ANIMAL_HAIR_NOUN_STEMS = stemsOf(["шерсть", "шерсти", "шерстью"]);
const ANIMAL_URINE_EVIDENCE_STEMS = stemsOf(["моча", "писал", "описался", "метка", "пометил", "напрудил", "написал"]);

/** true — чёрный/матовый/PVD финиш относится именно к сантехнике, а не к соседней столешнице/мебели. */
function hasFixtureAttachedFinishCue(normalizedRaw: string): boolean {
  const words = normalizedRaw.split(/[^a-zа-я0-9]+/u).filter(Boolean);
  const stemAt = (index: number) => tokenizeRussianStems(words[index] ?? "")[0];
  const objectStemAt = (index: number) => {
    const stem = stemAt(index);
    return stem && SURFACE_OBJECT_CONTEXT_STEMS.has(stem) ? stem : undefined;
  };
  const attributiveLocationStems = new Set(tokenizeRussianStems("кухонный"));
  return words.some((word, index) => {
    if (!/^(?:черн|матов|pvd)/iu.test(word)) return false;
    // Притягательная позиция перед существительным: «чёрной матовой сантехнике».
    // «Кухонном» здесь adjectival modifier («чёрном кухонном кране»), а не сам объект финиша.
    for (let scan = index + 1; scan <= Math.min(words.length - 1, index + 3); scan += 1) {
      const owner = objectStemAt(scan);
      if (owner && attributiveLocationStems.has(owner)) continue;
      if (owner) return SPECIALIZED_FIXTURE_STEMS.has(owner);
    }
    // Постпозитивная позиция: «смеситель чёрного цвета», «кран чёрный матовый».
    for (let scan = index - 1; scan >= Math.max(0, index - 2); scan -= 1) {
      const owner = objectStemAt(scan);
      if (owner) return SPECIALIZED_FIXTURE_STEMS.has(owner);
    }
    return false;
  });
}

const COMBUSTION_QUERY_STEMS = stemsOf(["горелый", "горелого", "горелым", "горелой", "жженый", "жжёный", "жженого", "жженым", "жженой", "гарь", "паленый", "паленым", "пригоревший", "подгоревший", "пригорело", "пригорела", "подгорело", "дым"]);
const INDEPENDENT_SMOKE_STEMS = stemsOf(["дым", "гарь"]);
const MELTING_HAZARD_STEMS = stemsOf(["плавится", "оплавилась", "оплавленный", "искрит"]);
const BURN_EVENT_STEMS = stemsOf(["горелый", "горелого", "горелым", "горелой", "жженый", "жжёный", "жженого", "жженым", "жженой", "паленый", "паленым", "пригоревший", "подгоревший", "пригорело", "пригорела", "подгорело"]);
const COMBUSTION_EVIDENCE_STEMS = stemsOf([
  "горелый", "горелого", "горелым", "горелой", "жженый", "жжёный", "жженого", "жженым", "жженой", "гарь", "паленый", "паленым", "пригоревший", "подгоревший", "дым", "пригорело", "подгорело", "плавится", "электрика", "сигарета", "сигаретный", "табак",
]);

const LOCATION_OBJECT_STEMS = stemsOf([
  "квартира", "дом", "комната", "помещение", "кухня", "ванная", "ванна", "туалет", "санузел",
  "коридор", "прихожая", "спальня", "гостиная", "детская", "кладовая", "офис",
  "балкон", "лоджия", "подвал", "гараж",
]);

function highRiskObjectGroups(stems: Set<string>): Set<string> {
  const groups = new Set<string>();
  if ([...SHOE_OBJECT_STEMS].some((stem) => stems.has(stem))) groups.add("shoes");
  for (const [group, groupStems] of APPLIANCE_OBJECT_GROUPS) {
    if ([...groupStems].some((stem) => stems.has(stem))) groups.add(group);
  }
  const machineAppliance = stemsOf(["стиральная", "стиралка", "посудомоечная"]);
  if ([...VEHICLE_OBJECT_STEMS].some((stem) => stems.has(stem)) && ![...machineAppliance].some((stem) => stems.has(stem))) {
    groups.add("vehicle");
  }
  return groups;
}

export function highRiskObjectGroupsForText(text: string): Set<string> {
  return highRiskObjectGroups(new Set(tokenizeRussianStems(text)));
}

/** true — две фразы относятся к одному high-risk объекту (прибор, обувь и т.п.). */
export function sharesHighRiskObjectGroup(queryText: string, candidateText: string): boolean {
  const queryGroups = highRiskObjectGroupsForText(queryText);
  if (queryGroups.size === 0) return false;
  const candidateGroups = highRiskObjectGroupsForText(candidateText);
  return [...queryGroups].some((group) => candidateGroups.has(group));
}

const BROAD_OBJECT_GROUPS: Array<[string, Set<string>]> = [
  ["upholstery", stemsOf(["диван", "кресло", "обивка", "подлокотник"])],
  ["carpet", stemsOf(["ковер", "ковролин", "дорожка", "палас"])],
  ["mattress", stemsOf(["матрас"])],
  ["table-linen", stemsOf(["скатерть"])],
  ["bathroom", stemsOf(["ванная", "ванна", "туалет", "санузел", "душ", "душевая", "кабина", "унитаз", "раковина", "умывальник", "сантехника", "санфаянс", "кран", "смеситель"])],
  ["storage", stemsOf(["шкаф", "гардероб"])],
  ["balcony", stemsOf(["балкон", "лоджия"])],
  ["circulation", stemsOf(["коридор", "прихожая"])],
  ["bedroom", stemsOf(["спальня", "детская"])],
  ["living-room", stemsOf(["гостиная"])],
  ["utility-room", stemsOf(["кладовая", "подвал", "гараж", "офис"])],
  ["living-space", stemsOf(["квартира", "дом", "комната", "помещение"])],
  ["kitchen", stemsOf(["кухня", "кухонный", "кухонная", "кухонных"])],
  ["structure", stemsOf(["стена", "обои", "потолок", "потолке"])],
  ["hard-floor", stemsOf(["пол", "плитка", "ламинат", "паркет"])],
  ["hard-furniture", stemsOf(["стол", "столешница", "мебель", "фасад"])],
  ["material:plastic", stemsOf(["пластик", "пластиковый"])],
  ["material:wood", stemsOf(["дерево", "деревянный"])],
  ["material:ceramic", stemsOf(["керамика", "керамический"])],
  ["glazing", stemsOf(["окно", "стекло", "стеклопакет", "рама", "подоконник", "зеркало"])],
  ["clothing", stemsOf(["одежда", "пуховик", "футболка", "майка", "рубашка", "джинсы", "брюки", "шорты", "платье", "юбка", "кофта", "свитер", "толстовка", "блуза", "куртка", "пальто", "костюм", "пиджак"])],
];

function objectGroups(stems: Set<string>): Set<string> {
  const groups = highRiskObjectGroups(stems);
  for (const [group, groupStems] of BROAD_OBJECT_GROUPS) {
    if ([...groupStems].some((stem) => stems.has(stem))) groups.add(group);
  }
  return groups;
}

const SPECIFIC_LOCATION_GROUPS = new Set(["kitchen", "bathroom", "balcony", "circulation", "bedroom", "living-room", "utility-room"]);
const TARGET_GROUP_FAMILIES: Array<[string, Set<string>]> = [
  ["textile", new Set(["upholstery", "carpet", "mattress", "table-linen", "clothing"])],
  ["hard-floor", new Set(["hard-floor"])],
  ["hard-furniture", new Set(["hard-furniture", "storage"])],
  ["structure", new Set(["structure"])],
  ["glazing", new Set(["glazing"])],
];

function targetGroupFamilies(groups: Set<string>): Set<string> {
  const families = new Set<string>();
  for (const [family, familyGroups] of TARGET_GROUP_FAMILIES) {
    if ([...familyGroups].some((group) => groups.has(group))) families.add(family);
  }
  for (const group of groups) {
    if (group.startsWith("appliance:") || group === "shoes" || group === "vehicle") families.add(group);
  }
  return families;
}

const DELICATE_LEATHER_STEMS = stemsOf(["кожа", "кожаный", "экокожа", "замша", "замшевый", "нубук", "нубуковый"]);
const HARD_MATERIAL_STEMS = stemsOf([
  "пластик", "пластиковый", "дерево", "деревянный", "стекло", "стеклянный", "ламинат", "паркет",
  "плитка", "керамика", "керамический", "металл", "металлический", "сталь", "стальной", "алюминий", "алюминиевый", "хром", "хромированный",
]);

function intersectsAny(left: Set<string>, right: Set<string>): boolean {
  return [...left].some((stem) => right.has(stem));
}

const MATERIAL_FAMILY_PREFIXES: Array<[string, string[]]> = [
  ["plastic", ["пластик", "акрил", "пвх"]],
  ["natural-wood", ["дерев", "шпон"]],
  ["laminate", ["ламинат"]],
  ["parquet", ["паркет"]],
  ["wood-composite", ["лдсп", "мдф"]],
  ["ceramic", ["плитк", "керам", "фаянс", "санфаянс"]],
  ["glass", ["стекл"]],
  ["metal", ["метал", "стал", "алюмин", "хром"]],
  ["wool", ["шерс", "шерст"]],
  ["silk", ["шелк"]],
  ["cashmere", ["кашемир"]],
];

const DELICATE_TEXTILE_FAMILIES = new Set(["wool", "silk", "cashmere"]);

function stemMatchesPrefixFamily(stem: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => stem.startsWith(prefix));
}

function materialFamilies(stems: Set<string>): Set<string> {
  const families = new Set<string>();
  for (const [family, prefixes] of MATERIAL_FAMILY_PREFIXES) {
    if ([...stems].some((stem) => stemMatchesPrefixFamily(stem, prefixes))) families.add(family);
  }
  return families;
}

const COMBUSTIBLE_SOURCE_STEMS = stemsOf(["еда", "еды", "пища", "пищи", "табак", "сигарета", "сигаретный"]);
const ROUTINE_CHEMICAL_SOURCE_STEMS = stemsOf([
  "суперклей", "суперклея", "клей", "скотч", "затирка", "эпоксидная", "цемент", "пена", "грунтовка",
  "чай", "чая", "кофе", "какао", "вино", "вина", "сок", "шоколад", "мандарин", "икра", "еда", "пища",
  "кровь", "крови", "моча", "мочи", "воск", "воска", "парафин", "жвачка", "смола",
  "фломастер", "маркер", "чернила", "краска", "йод", "зеленка", "помада",
  "жир", "жира", "масло", "нагар", "копоть", "ржавчина", "соль", "реагент", "пот",
  "плесень", "грибок", "табак", "сигарета",
]);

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
  objectPrimaryHits?: number;
  objectTitleHits?: number;
  specializedFixtureObjectMatch?: boolean;
  postrenovationObjectMatch?: boolean;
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
  const odorObjectContextStems = new Set(
    [...SURFACE_OBJECT_CONTEXT_STEMS].filter((stem) => !MATERIAL_CONTEXT_STEMS.has(stem))
  );
  const nonSourceContextStems = new Set([
    ...(isOdorQuery ? odorObjectContextStems : NON_SOURCE_CONTEXT_STEMS),
    ...PROCESS_CONTEXT_STEMS,
    ...EVENT_CONTEXT_STEMS,
    ...ANIMAL_OWNER_STEMS,
    ...GRAMMAR_CONTEXT_STEMS,
  ]);
  const normalizedRaw = normalizedQuery.toLowerCase().replace(/ё/g, "е");
  // Отрицание действует локально в пределах предложения: «моча собаки есть, кошка не пометила»
  // всё ещё требует urine-протокола, а «мочи нет» — нет. Диалоговое «Моча? Нет.»
  // отрицает только токены внутри вопроса и не отменяет подтверждённую мочу в другом предложении.
  const urineSentences = normalizedRaw.match(/[^.!?;]+[.!?;]?/gu) ?? [normalizedRaw];
  let sawUrineToken = false;
  let hasPositiveUrineToken = false;
  urineSentences.forEach((sentence, sentenceIndex) => {
    const nextWords = (urineSentences[sentenceIndex + 1] ?? "").split(/[^a-zа-я0-9]+/u).filter(Boolean);
    const answerStartsWithNo = nextWords[0] === "нет" || nextWords[0] === "неа";
    // Вопрос может касаться только последней клаузы: в «моча на ковре, запах есть?»
    // моча уже подтверждена декларативно, а отрицается только наличие запаха.
    for (const clause of sentence.split(",")) {
      const queryWords = clause.split(/[^a-zа-я0-9]+/u).filter(Boolean);
      const asksOnlyAboutUrinePresence = queryWords.every((word) => {
        const stem = tokenizeRussianStems(word)[0];
        return (
          QUESTION_FUNCTION_WORDS.has(word) ||
          (stem !== undefined && (
            ANIMAL_URINE_EVIDENCE_STEMS.has(stem) ||
            ANIMAL_OWNER_STEMS.has(stem) ||
            SURFACE_OBJECT_CONTEXT_STEMS.has(stem) ||
            LOCATION_OBJECT_STEMS.has(stem) ||
            GENERIC_PROBLEM_STEMS.has(stem)
          ))
        );
      });
      // «Моча на ковре свежая?» — вопрос о состоянии уже подтверждённого пятна,
      // а не о наличии мочи. Отрицательный ответ на такой вопрос не должен стирать источник.
      const clauseQuestionAnsweredNo = answerStartsWithNo && clause.includes("?") && asksOnlyAboutUrinePresence;
      const urineTokenIndexes = queryWords
        .map((word, index) => ({ index, stem: tokenizeRussianStems(word)[0] }))
        .filter(({ stem }) => stem && ANIMAL_URINE_EVIDENCE_STEMS.has(stem));
      sawUrineToken ||= urineTokenIndexes.length > 0;
      hasPositiveUrineToken ||= urineTokenIndexes.some(
        ({ index }) =>
          !clauseQuestionAnsweredNo &&
          queryWords[index - 1] !== "не" &&
          queryWords[index - 1] !== "без" &&
          queryWords[index - 1] !== "нет" &&
          queryWords[index + 1] !== "нет"
      );
    }
  });
  const urineDenied = sawUrineToken && !hasPositiveUrineToken;
  const problemSourceStems = new Set(
    effectiveSubjectStems.filter(
      (stem) =>
        specificSubjectStems.has(stem) &&
        !ODOR_QUERY_STEMS.has(stem) &&
        !nonSourceContextStems.has(stem) &&
        !(urineDenied && ANIMAL_URINE_EVIDENCE_STEMS.has(stem))
    )
  );
  const rawQueryObjectStems = new Set(effectiveSubjectStems.filter((stem) => SURFACE_OBJECT_CONTEXT_STEMS.has(stem)));
  // Отрицание запаха в объекте исключает этот объект из доказательств и делает его
  // протокол actively incompatible, а не просто менее ранжированным. Разбор идёт по
  // клаузам/союзам, чтобы «нет запаха в стиральной машине» не приклеивалось к
  // холодильнику из предыдущей координированной клаузы.
  const objectRuledOutInQuery = (stem: string) => {
    const matchesStem = (word: string) => {
      if (!word.startsWith(stem)) return false;
      return stem.length <= 3 ? word === stem : word.length - stem.length <= 3;
    };
    const isOdorWord = (word: string | undefined) => word?.startsWith("запах") ?? false;
    const isNegationAt = (words: string[], index: number) =>
      (isOdorWord(words[index]) && words[index + 1] === "нет") ||
      (words[index] === "нет" && isOdorWord(words[index + 1])) ||
      (words[index] === "не" && words[index + 1]?.startsWith("пахнет"));
    const clauseBreaks = new Set(["а", "но", "или", "потому", "что"]);
    const prepositions = new Set(["в", "во", "из", "на"]);
    const isScanStop = (words: string[], index: number) => {
      const word = words[index];
      if (clauseBreaks.has(word ?? "")) return true;
      if (word !== "и") return false;
      const next = words[index + 1] ?? "";
      // «Холодильник и нет запаха» — координация клауз, а «холодильник и
      // микроволновка запаха нет» — координация объектов с общим отрицанием.
      return next === "нет" || next === "не" || isOdorWord(next) || next.startsWith("пахнет");
    };
    let sawPositiveMention = false;
    let sawNegativeMention = false;
    const objectSentences = normalizedRaw.match(/[^.!?;]+[.!?;]?/gu) ?? [normalizedRaw];
    objectSentences.forEach((sentence, sentenceIndex) => {
      const nextWords = (objectSentences[sentenceIndex + 1] ?? "").split(/[^a-zа-я0-9]+/u).filter(Boolean);
      const answerStartsWithNo = nextWords[0] === "нет" || nextWords[0] === "неа";
      sentence.split(",").forEach((clause) => {
        const clauseAsksAboutOdor = clause.includes("?") && /(?:запах|пахнет|воняет|вонь)/iu.test(clause);
        const questionAnsweredNo = answerStartsWithNo && clauseAsksAboutOdor;
        const words = clause.split(/[^a-zа-я0-9]+/u).filter(Boolean);
        const clausePresupposesUrine = words.some((word) => {
          const wordStem = tokenizeRussianStems(word)[0];
          return wordStem !== undefined && ANIMAL_URINE_EVIDENCE_STEMS.has(wordStem);
        });
        const negativeIndexes = new Set<number>();
        words.forEach((word, index) => {
          // В «моча на ковре пахнет? — нет» отрицается запах, но ковёр и моча
          // остаются presupposed contamination context. Такой вопрос не исключает объект.
          if (questionAnsweredNo && !clausePresupposesUrine && matchesStem(word)) negativeIndexes.add(index);
        });
        for (let index = 0; index < words.length; index += 1) {
          if (!clausePresupposesUrine && matchesStem(words[index])) {
            // «запаха в ванной нет» — genitive odor construction: отрицание стоит
            // после объекта, а не рядом с самим словом «запаха».
            if (
              words[index + 1] === "нет" &&
              words.slice(Math.max(0, index - 4), index).some((word) => isOdorWord(word))
            ) {
              negativeIndexes.add(index);
            }
            let sawPositiveOdorPredicate = false;
            for (let scan = index + 1; scan < Math.min(words.length, index + 6); scan += 1) {
              // «Холодильник пахнет и микроволновка не пахнет» — координация двух
              // клауз: первая уже завершена positive predicate. В coordinated noun
              // phrase «холодильник и микроволновка запаха нет» такого predicate нет.
              if (words[scan] === "и" && sawPositiveOdorPredicate) break;
              if (isScanStop(words, scan)) break;
              if (isNegationAt(words, scan)) {
                negativeIndexes.add(index);
                break;
              }
              // «Запаха» — чаще genitive в отрицательной конструкции, а не completed positive
              // predicate. Positive clause terminator — nominative «запах» или сам глагол.
              if (words[scan] === "запах" || words[scan].startsWith("пахнет") || words[scan].startsWith("воняет")) {
                sawPositiveOdorPredicate = true;
              }
            }
          }
          if (clausePresupposesUrine || !isNegationAt(words, index)) continue;
          let objectStart = index + 2;
          if (prepositions.has(words[objectStart] ?? "")) objectStart += 1;
          for (let scan = objectStart; scan < Math.min(words.length, objectStart + 5); scan += 1) {
            if (isScanStop(words, scan)) break;
            if (matchesStem(words[scan])) negativeIndexes.add(scan);
          }
        }
        words.forEach((word, index) => {
          if (!matchesStem(word)) return;
          if (negativeIndexes.has(index)) sawNegativeMention = true;
          else sawPositiveMention = true;
        });
      });
    });
    // Отрицание исключает объект, только когда нет другого positive mention: вопрос
    // «в машине запах? — нет» не является подтверждением машины, а отрицание запаха
    // на ковре не отменяет ковёр, уже подтверждённый как место загрязнения.
    return sawNegativeMention && !sawPositiveMention;
  };
  const negatedObjectStems = new Set([...rawQueryObjectStems].filter((stem) => objectRuledOutInQuery(stem)));
  // Negative odor evidence не стирает сам объект из запроса: «моча на ковре не пахнет»
  // всё ещё про ковёр. Но для compatibility-check объект, исключённый как источник запаха,
  // не должен заставлять positive объект («ванная») выглядеть несовместимым с washer.
  const allQueryObjectStems = new Set(rawQueryObjectStems);
  const queryObjectStems = new Set([...rawQueryObjectStems].filter((stem) => !negatedObjectStems.has(stem)));
  const positiveObjectStems = queryObjectStems;
  const hasAnimalHairOwner = effectiveSubjectStems.some((stem) => ANIMAL_OWNER_STEMS.has(stem));
  const hasAnimalHairNoun = effectiveSubjectStems.some((stem) => ANIMAL_HAIR_NOUN_STEMS.has(stem));
  // Одна и та же форма «шерсти» бывает материалом («ковёр из шерсти») и animal hair
  // («шерсть кошки»). Синтаксическая конструкция «из шерсти»/«шерстяной» важнее owner-контекста.
  const woolPrepositionalMatches = [...normalizedRaw.matchAll(/из\s+(?:[a-zа-я0-9]+\s+)?шерст[a-zа-я0-9]*/giu)];
  const aggregateFreeWoolConstruction = woolPrepositionalMatches.some((match) => {
    const previousWord = normalizedRaw.slice(0, match.index).trimEnd().split(/[^a-zа-я0-9]+/u).filter(Boolean).at(-1);
    return !["клок", "комок", "пучок"].includes(previousWord ?? "");
  });
  const woolMaterialConstruction = aggregateFreeWoolConstruction || /шерстян[a-zа-я0-9]*/iu.test(normalizedRaw);
  const hasUrineEvidence =
    !urineDenied && effectiveSubjectStems.some((stem) => ANIMAL_URINE_EVIDENCE_STEMS.has(stem));
  const animalHairDryCleanup = hasAnimalHairOwner && hasAnimalHairNoun && !hasUrineEvidence;
  const queryMaterialStems = new Set(
    effectiveSubjectStems.filter(
      (stem) => MATERIAL_CONTEXT_STEMS.has(stem) && !(hasAnimalHairOwner && ANIMAL_HAIR_NOUN_STEMS.has(stem) && !woolMaterialConstruction)
    )
  );
  const hasUnspecifiedProblem = effectiveSubjectStems.some((stem) => GENERIC_PROBLEM_STEMS.has(stem)) &&
    !effectiveSubjectStems.some((stem) => specificSubjectStems.has(stem) && !nonSourceContextStems.has(stem));
  const routineObjectCareQuery =
    actionStems.length > 0 &&
    queryObjectStems.size > 0 &&
    !effectiveSubjectStems.some((stem) =>
      GENERIC_PROBLEM_STEMS.has(stem) ||
      (!nonSourceContextStems.has(stem) && !ODOR_QUERY_STEMS.has(stem))
    );
  const machineStem = tokenizeRussianStems("машина")[0];
  const bareMachineQuery = Boolean(
    machineStem &&
      effectiveSubjectStems.includes(machineStem) &&
      !effectiveSubjectStems.some((stem) => stem.startsWith("стиральн") || stem.startsWith("посудомоечн"))
  );
  const combustionDenied = /(?:ничего\s+)?не\s+(?:горело|горела|горит|пригорело|пригорела|подгорело|подгорела)|не\s+пахнет\s+(?:гарью|дымом)|без\s+гари/iu.test(normalizedRaw);
  const positiveSmokeRaw = normalizedRaw
    .replace(/(?:не\s+пахнет\s+(?:гарью|дымом)|(?:гарью|дымом)\s+не\s+пахнет|(?:запаха\s+)?(?:гари|дыма)\s+нет|нет\s+(?:запаха\s+)?(?:гари|дыма)|без\s+(?:гари|дыма))/giu, " ");
  const positiveSmokeStems = tokenizeRussianStems(positiveSmokeRaw);
  const hasIndependentSmokeCue = positiveSmokeStems.some((stem) => INDEPENDENT_SMOKE_STEMS.has(stem));
  const hasCombustionCue =
    isOdorQuery &&
    (hasIndependentSmokeCue || (!combustionDenied && effectiveSubjectStems.some((stem) => BURN_EVENT_STEMS.has(stem))));
  // Пища в составе пластиковой упаковки/контейнера не делает сам plastic-safe protocol
  // доказанным: нагрев или щелочная обработка опасны, пока источник полимерный.
  const plasticPackagingDenied =
    /(?:без\s+(?:[a-zа-я0-9]+\s+)?(?:пластик|упаковк|пакет|пленк|контейнер)|(?:пластик|упаковк|пакет|пленк|контейнер)[a-zа-я0-9]*\s+не\s+было|нет\s+(?:пластик|упаковк|пакет|пленк|контейнер))/iu.test(normalizedRaw);
  const hasPlasticCombustionCue =
    !plasticPackagingDenied &&
    /(?:пригор|подгор|горит|горело|горела|дым)/iu.test(normalizedRaw) &&
    /(?:пластик|упаковк|пакет|пленк|контейнер)/iu.test(normalizedRaw);
  const positiveMeltingRaw = normalizedRaw
    .replace(/(?:ничего\s+не\s+(?:плавится|искрит)|не\s+(?:плавится|искрит)|(?:проводка|электрика|изоляция|шнур)\s+не\s+(?:плавится|искрит))/giu, " ");
  const meltingBenignSubstance = /(?:^|[^a-zа-я0-9])(?:воск[аеуом]*|свеч[аеуои]*|парафин[аеуом]*|стеарин[аеуом]*)(?:$|[^a-zа-я0-9])/iu.test(positiveMeltingRaw);
  const meltingHazardContext =
    /(?:провод|электр|изоляц|шнур|розетк|пластик|стиральн|посудомоечн|духовк|микроволновк|свч|холодильник|чайник|утюг|кондиционер|вытяжк)/iu.test(positiveMeltingRaw);
  const hasMeltingHazardCue =
    !meltingBenignSubstance &&
    meltingHazardContext &&
    tokenizeRussianStems(positiveMeltingRaw).some((stem) => MELTING_HAZARD_STEMS.has(stem));
  const positiveEventRaw = normalizedRaw
    .replace(/(?:не\s+было\s+(?:потопа|затопления|пожара|задымления)|(?:потопа|затопления|пожара|задымления)\s+не\s+было|без\s+(?:потопа|затопления|пожара|задымления))/giu, " ");
  const positiveEventStems = tokenizeRussianStems(positiveEventRaw);
  const hasLaundryContext = effectiveSubjectStems.some((stem) => PROCESS_CONTEXT_STEMS.has(stem));
  const hasRepairContext = effectiveSubjectStems.some((stem) => tokenizeRussianStems("ремонт").includes(stem));
  const genericQueryProblemStems = effectiveSubjectStems.filter((stem) => GENERIC_PROBLEM_STEMS.has(stem));
  const floorStem = tokenizeRussianStems("пол")[0];
  const woodFloorQuery = Boolean(
    floorStem &&
      queryObjectStems.has(floorStem) &&
      [...queryMaterialStems].some((stem) => stem.startsWith("дерев"))
  );
  // «Масляный деревянный пол» — это финиш покрытия, а не масляное пятно.
  // Adjacency важна: «масляное пятно на деревянном полу» остаётся источником загрязнения.
  if (woodFloorQuery && /маслян[a-zа-я0-9]*\s+(?:дерев[a-zа-я0-9]+\s+)?пол[a-zа-я0-9]*/iu.test(normalizedRaw)) {
    problemSourceStems.delete(tokenizeRussianStems("масляный")[0]);
  }
  // Отрицание действует на конкретный финиш в своей клаузе: «без лака и масла, но покрыт воском»
  // остаётся wax-finish, а не голым деревом. Поэтому сначала удаляем отрицательные упоминания,
  // затем ищем положительные.
  const finishPositiveScanText = normalizedRaw.replace(
    /(?:без\s+(?:лак[a-zа-я0-9]*\s+и\s+)?(?:масл[a-zа-я0-9]*|воск[a-zа-я0-9]*)|без\s+(?:маслян|восков)[a-zа-я0-9]*\s+покрыт[a-zа-я0-9]*|(?:маслян|восков)[a-zа-я0-9]*\s+покрыт[a-zа-я0-9]*\s+нет|нет\s+(?:маслян|восков)[a-zа-я0-9]*\s+покрыт[a-zа-я0-9]*|не\s+(?:покрыт|пропитан|обработан)[a-zа-я0-9]*\s+(?:масл[a-zа-я0-9]*|воск[a-zа-я0-9]*)|не(?:покрыт|пропитан|обработан)[a-zа-я0-9]*\s+(?:масл[a-zа-я0-9]*|воск[a-zа-я0-9]*))/giu,
    " "
  );
  const oilOrWaxStainCue =
    /(?:маслян[a-zа-я0-9]*\s+пятн[a-zа-я0-9]*|пятн[a-zа-я0-9]*\s+(?:от\s+)?(?:масл[a-zа-я0-9]*|воск[a-zа-я0-9]*))/iu.test(normalizedRaw);
  const positiveFinishConstruction =
    /(?:покрыт[a-zа-я0-9]*\s+(?:масл[a-zа-я0-9]*|воск[a-zа-я0-9]*)|(?:пропитан|обработан)[a-zа-я0-9]*\s+(?:масл[a-zа-я0-9]*|воск[a-zа-я0-9]*)|(?:маслян|восков)[a-zа-я0-9]*\s+покрыт[a-zа-я0-9]*|(?:маслян|восков)[a-zа-я0-9]*\s+(?:дерев[a-zа-я0-9]+\s+)?пол[a-zа-я0-9]*|пол[a-zа-я0-9]*\s+(?:под|со|с)\s+(?:маслом|воском)|(?:^|[,.;\s])с\s+(?:маслом|воском))/iu.test(finishPositiveScanText);
  const hasOilOrWaxFinish = positiveFinishConstruction && !oilOrWaxStainCue;
  const explicitlyNoFinish =
    normalizedRaw.includes("без покрытия") || normalizedRaw.includes("необработанн") || normalizedRaw.includes("непокрыт");
  const lacksOnlyLacquer = normalizedRaw.includes("без лака") || normalizedRaw.includes("нелакированн");
  const hasBareWoodCue = explicitlyNoFinish || (lacksOnlyLacquer && !hasOilOrWaxFinish);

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
        (stem) => allQueryObjectStems.has(stem) && (objectEvidenceStems.has(stem) || rawContainsStem(rawObjectEvidence, stem))
      ).length;
      const objectTitleHits = effectiveSubjectStems.filter(
        (stem) => allQueryObjectStems.has(stem) && (objectTitleStems.has(stem) || rawContainsStem(rawObjectTitle, stem))
      ).length;
      const candidateTitleSourceStems = tokenizeRussianStems(s.title).filter(
        (stem) => !TITLE_NON_SOURCE_STEMS.has(stem) && !ANIMAL_OWNER_STEMS.has(stem)
      );
      // Достаточно, чтобы пользователь назвал хотя бы один core-source протокола.
      // Альтернативы и эпитеты в title («кошачьей или собачьей», «красное вино»)
      // не обязаны совпадать все, но совсем без источника протокол не доказан.
      const candidateRequiresUrine = candidateTitleSourceStems.some((stem) => ANIMAL_URINE_EVIDENCE_STEMS.has(stem));
      const hasUnmatchedCandidateSource =
        candidateTitleSourceStems.length > 0 &&
        !candidateTitleSourceStems.some((stem) => effectiveSubjectStems.includes(stem));
      // «Помыть стекло/кресло» без названного вещества — routine object care. Протокол,
      // в title которого есть химический источник (суперклей, чай, вино), нельзя выбирать
      // только из-за совпадения поверхности: это превращает уходовый запрос в сольвент/пятновыводитель.
      const queryCookingApplianceObject = [...queryObjectStems].some((stem) => {
        const groups = highRiskObjectGroups(new Set([stem]));
        return groups.has("appliance:oven") || groups.has("appliance:microwave");
      });
      const inherentCookingSoil = queryCookingApplianceObject && /(?:жир|нагар|пригор|еда|пищ)/iu.test(s.title);
      const queryBathroomFixtureObject = [...queryObjectStems].some((stem) => {
        const groups = objectGroups(new Set([stem]));
        return groups.has("bathroom");
      });
      const inherentBathroomSoil = queryBathroomFixtureObject && /(?:нал[её]т|желтизн|ржавчин|известков)/iu.test(s.title);
      const routineSourceMismatch =
        routineObjectCareQuery &&
        s.problemType !== "general" &&
        hasUnmatchedCandidateSource &&
        !(inherentCookingSoil || inherentBathroomSoil) &&
        candidateTitleSourceStems.some((stem) =>
          ROUTINE_CHEMICAL_SOURCE_STEMS.has(stem) ||
          [...ROUTINE_CHEMICAL_SOURCE_STEMS].some((sourceStem) =>
            stem.length >= 4 && sourceStem.length >= 4 && (stem.startsWith(sourceStem) || sourceStem.startsWith(stem))
          )
        );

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
      // источнике запаха. Даже совпавший негорючий контекст вроде налёта/накипи
      // не является тем, что могло гореть.
      const combustibleSourceHit =
        !hasPlasticCombustionCue && [...matchedProblemSourceStems].some((stem) => COMBUSTIBLE_SOURCE_STEMS.has(stem));
      const combustionMismatch = hasMeltingHazardCue || hasPlasticCombustionCue || (hasCombustionCue && !combustibleSourceHit);
      const odorCausingSourceHit =
        odorSourceHits > 0 && [...matchedProblemSourceStems].some((stem) => ODOR_CAUSING_SOURCE_STEMS.has(stem));
      const combustionSourceHit = hasCombustionCue && combustibleSourceHit;
      const odorRelevant =
        s.problemType === "odor" ||
        odorCausingSourceHit ||
        combustionSourceHit ||
        [...ODOR_QUERY_STEMS].some((stem) => primaryStems.has(stem) || rawContainsStem(rawPrimary, stem));
      const applianceMismatch =
        bareMachineQuery && (rawPrimary.includes("стиральн") || rawPrimary.includes("посудомоечн"));

      const materialEvidenceStems = new Set(tokenizeRussianStems(`${s.material ?? ""} ${s.title}`));
      const candidateDelicateLeather = intersectsAny(materialEvidenceStems, DELICATE_LEATHER_STEMS);
      const queryHardMaterial = intersectsAny(queryMaterialStems, HARD_MATERIAL_STEMS);
      const queryDelicateLeather = intersectsAny(queryMaterialStems, DELICATE_LEATHER_STEMS);
      const queryMaterialFamilies = materialFamilies(queryMaterialStems);
      const candidateMaterialFamilies = materialFamilies(materialEvidenceStems);
      const queryDelicateTextileFamilies = [...queryMaterialFamilies].filter((family) => DELICATE_TEXTILE_FAMILIES.has(family));
      const unsupportedDelicateTextile = queryDelicateTextileFamilies.some((family) => !candidateMaterialFamilies.has(family));
      const sharesMaterialFamily = [...queryMaterialFamilies].some((family) => candidateMaterialFamilies.has(family));
      const candidateSupportsQueryMaterial =
        queryMaterialStems.size > 0 && (intersectsAny(queryMaterialStems, materialEvidenceStems) || sharesMaterialFamily);
      const exactNonMaterialObjectStems = effectiveSubjectStems.filter(
        (stem) =>
          allQueryObjectStems.has(stem) &&
          !queryMaterialStems.has(stem) &&
          (objectEvidenceStems.has(stem) || rawContainsStem(rawObjectEvidence, stem))
      );
      const exactNonMaterialObjectHit = exactNonMaterialObjectStems.length > 0;
      const exactApplianceObjectHit = exactNonMaterialObjectStems.some((stem) =>
        [...highRiskObjectGroups(new Set([stem]))].some((group) => group.startsWith("appliance:"))
      );
      const exactSpecializedFixtureObjectHit =
        exactApplianceObjectHit || exactNonMaterialObjectStems.some((stem) => SPECIALIZED_FIXTURE_STEMS.has(stem));
      const exactFloorObjectHit = Boolean(
        floorStem &&
          effectiveSubjectStems.includes(floorStem) &&
          queryObjectStems.has(floorStem) &&
          (objectEvidenceStems.has(floorStem) || rawContainsStem(rawObjectEvidence, floorStem))
      );
      // «Пол из дерева» бытовым языком почти всегда означает паркет/ламинат/деревянное
      // floor-покрытие. Это не делает деревянную мебель совместимой с МДФ-фасадами,
      // но позволяет floor-guide для паркета отвечать на общий запрос про деревянный пол.
      const woodFloorCareCompatible =
        exactFloorObjectHit &&
        queryMaterialFamilies.has("natural-wood") &&
        !hasBareWoodCue &&
        ["laminate", "parquet", "wood-composite"].some((family) => candidateMaterialFamilies.has(family));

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
      const queryHasConcreteObject = [...queryObjectStems].some((stem) => !LOCATION_OBJECT_STEMS.has(stem));
      const candidateHighRiskMismatch =
        candidateHighRiskGroups.size > 0 &&
        queryHasConcreteObject &&
        !sharesHighRiskGroup;
      const queryAllObjectGroups = objectGroups(queryObjectStems);
      const candidateAllObjectGroups = objectGroups(candidateObjectStems);
      const candidateTitleObjectStems = new Set([...objectTitleStems].filter((stem) => SURFACE_OBJECT_CONTEXT_STEMS.has(stem)));
      const candidateTitleObjectGroups = objectGroups(candidateTitleObjectStems);
      const sharesObjectGroup = [...queryAllObjectGroups].some((group) => candidateAllObjectGroups.has(group));
      // Если обе стороны явно назвали разные классы объектов («душ» и «квартира»,
      // «чайник» и «окно»), совпадение по химии или материалу не делает протокол переносимым.
      const queryTargetFamilies = targetGroupFamilies(queryAllObjectGroups);
      const candidateTargetFamilies = targetGroupFamilies(candidateAllObjectGroups);
      const targetFamilyMismatch =
        queryTargetFamilies.size > 0 &&
        candidateTargetFamilies.size > 0 &&
        ![...queryTargetFamilies].some((family) => candidateTargetFamilies.has(family));
      const querySpecificLocations = new Set([...queryAllObjectGroups].filter((group) => SPECIFIC_LOCATION_GROUPS.has(group)));
      // Для location compatibility canonical title важнее SEO-keyword: «балкон» в ключах
      // оконного гида — место установки окна, а не ограничение протокола балконом.
      const candidateSpecificLocations = new Set([...candidateTitleObjectGroups].filter((group) => SPECIFIC_LOCATION_GROUPS.has(group)));
      const wholeHomeCandidate = candidateTitleObjectGroups.has("living-space");
      const sharesSpecificLocation = [...querySpecificLocations].some((group) => candidateSpecificLocations.has(group));
      const locationMismatch =
        querySpecificLocations.size > 0 &&
        candidateSpecificLocations.size > 0 &&
        !sharesSpecificLocation &&
        !wholeHomeCandidate;
      const locationContainedByWholeHome = querySpecificLocations.size > 0 && wholeHomeCandidate;
      // Если протокол сам декларирует покрытие объекта в title/material (например, табак — стены),
      // формально разные target families не должны отменять доказанное покрытие.
      const declaredCoverageStems = new Set(tokenizeRussianStems(`${s.title} ${s.material ?? ""}`));
      const declaredTargetCoverage = [...allQueryObjectStems].some((stem) => declaredCoverageStems.has(stem));
      const effectiveTargetFamilyMismatch = targetFamilyMismatch && !declaredTargetCoverage;
      const incompatibleObjectGroups =
        queryObjectStems.size > 0 &&
        candidateObjectStems.size > 0 &&
        queryAllObjectGroups.size > 0 &&
        candidateAllObjectGroups.size > 0 &&
        ((!sharesObjectGroup && !locationContainedByWholeHome) || effectiveTargetFamilyMismatch || locationMismatch);
      const laundryDomainHit =
        [...LAUNDRY_DOMAIN_STEMS].some((stem) => primaryStems.has(stem) || rawContainsStem(rawPrimary, stem)) ||
        candidateHighRiskGroups.has("appliance:washing");
      const laundryMismatch = hasLaundryContext && queryObjectStems.size === 0 && !laundryDomainHit;
      // Negative object evidence блокирует объектный odor-протокол, если у кандидата нет
      // другого positive object match. Исключение — urine remediation: отсутствие запаха
      // не отменяет необходимость обработать уже подтверждённую мочу на этой поверхности.
      const negativeObjectHit = [...negatedObjectStems].some(
        (stem) => objectEvidenceStems.has(stem) || rawContainsStem(rawObjectEvidence, stem)
      );
      // Материал/подложка вроде плитки не может отменить явно исключённую комнату или
      // прибор: kitchen tile не делает bathroom grout protocol подходящим для кухни.
      const positiveOverrideObjectStems = [...positiveObjectStems].filter((stem) => !MATERIAL_CONTEXT_STEMS.has(stem));
      const positiveSubstrateObjectStems = [...positiveObjectStems].filter((stem) => MATERIAL_CONTEXT_STEMS.has(stem));
      const positiveHighObjectHit = positiveOverrideObjectStems.some(
        (stem) => objectEvidenceStems.has(stem) || rawContainsStem(rawObjectEvidence, stem)
      );
      const positiveSubstrateObjectHit = positiveSubstrateObjectStems.some(
        (stem) => objectEvidenceStems.has(stem) || rawContainsStem(rawObjectEvidence, stem)
      );
      // Подложка («плитка») может подтвердить протокол только когда нет конкурирующего
      // high-level объекта/комнаты. Иначе kitchen tile не должен открывать bathroom protocol.
      const positiveCandidateObjectHit = positiveHighObjectHit ||
        (positiveOverrideObjectStems.length === 0 && positiveSubstrateObjectHit);
      const positiveUrineObjectConflict = positiveOverrideObjectStems.length > 0 && !positiveCandidateObjectHit;
      const urineRemediationOverride = candidateRequiresUrine && hasUrineEvidence && !positiveUrineObjectConflict;
      const ruledOutObjectHit = negativeObjectHit && !positiveCandidateObjectHit && !urineRemediationOverride;
      const objectMismatch =
        ruledOutObjectHit ||
        laundryMismatch ||
        (involvesHighRiskObject && queryObjectStems.size > 0 && candidateObjectStems.size > 0 &&
          (queryHighRiskMismatch || candidateHighRiskMismatch)) ||
        incompatibleObjectGroups;
      // Текстильная экстракция не переносится на hard-material, а протокол для шенилла/рогожки
      // не считается безопасным для кожи, замши или нубука. Exact object («стекло чайника»)
      // может быть частью прибора, поэтому object match важнее формального material mismatch.
      const materialMismatch =
        (queryHardMaterial && !candidateSupportsQueryMaterial && !woodFloorCareCompatible && !exactApplianceObjectHit) ||
        (queryDelicateLeather && !candidateDelicateLeather && !s.id.startsWith("guide-")) ||
        unsupportedDelicateTextile;
      // Чёрное матовое/PVD-покрытие — отдельный высокорисковый финиш. Если пользователь
      // просто сказал «смеситель/кран», нельзя молча подменять объект протоколом,
      // чьи запреты и допуски написаны именно для чёрного матового покрытия.
      const candidateDarkMatteFinish = /ч[её]рн|матов|pvd/iu.test(s.material ?? "");
      const queryDarkMatteFinishCue = hasFixtureAttachedFinishCue(normalizedRaw);
      const darkMatteFinishMismatch = candidateDarkMatteFinish && queryBathroomFixtureObject && !queryDarkMatteFinishCue;
      const genericProblemEvidenceHit = genericQueryProblemStems.some(
        (stem) => primaryStems.has(stem) || rawContainsStem(rawPrimary, stem)
      );
      const genericProblemTypeCompatible = genericQueryProblemStems.every((stem) => {
        if (stem === tokenizeRussianStems("пыль")[0]) return s.problemType === "general" || s.problemType === "postrenovation";
        if (stem === tokenizeRussianStems("налет")[0]) return s.problemType === "stain" || s.problemType === "scale" || s.problemType === "general" || s.problemType === "postrenovation";
        return s.problemType === "stain" || s.problemType === "scale" || s.problemType === "general" || s.problemType === "postrenovation";
      });
      const postrenovationObjectMatch =
        hasRepairContext &&
        s.problemType === "postrenovation" &&
        (objectPrimaryHits > 0 || candidateSupportsQueryMaterial) &&
        (genericQueryProblemStems.length === 0 || genericProblemEvidenceHit);
      const candidateEventStems = new Set(
        tokenizeRussianStems(`${s.title} ${s.searchKeywords.join(" ")}`).filter((stem) => EVENT_SPECIFIC_STEMS.has(stem))
      );
      const eventFamily = (stem: string) => stem.startsWith("затоп") ? "затоп" : stem;
      const queryEventFamilies = new Set(
        positiveEventStems
          .filter((stem) => EVENT_SPECIFIC_STEMS.has(stem) || stem.startsWith("затоп"))
          .map(eventFamily)
      );
      if (positiveEventStems.some((stem) => stem.startsWith("залил"))) queryEventFamilies.add("затоп");
      const eventMismatch =
        candidateEventStems.size > 0 &&
        ![...candidateEventStems].some((stem) => queryEventFamilies.has(eventFamily(stem)));
      // Неназванная «пыль/налёт/грязь» не должна открыть протокол конкретного вещества только
      // потому, что он упоминает тот же материал. Общие object-care гиды и протоколы,
      // которые сами прямо называют этот тип загрязнения, остаются доступны.
      // Object-care гид может быть не general по problemType, но если он сам прямо называет
      // тип неназванного загрязнения («налёт» в ванной), он является доказанным safety-first ответом.
      const genericObjectCareGuide =
        s.id.startsWith("guide-") &&
        (s.problemType === "general" || (s.problemType === "scale" && genericProblemEvidenceHit));
      const inherentResidueObjectHit = exactNonMaterialObjectStems.some((stem) => INHERENT_RESIDUE_OBJECT_STEMS.has(stem));
      const genericProblemMismatch =
        hasUnspecifiedProblem &&
        !genericObjectCareGuide &&
        hasUnmatchedCandidateSource &&
        !postrenovationObjectMatch &&
        !(inherentResidueObjectHit && genericProblemTypeCompatible && ["stain", "scale", "postrenovation"].includes(s.problemType));
      // Шерсть животного — сухой механический контекст уборки, а не доказательство мочи.
      // При явной моче/метке pet-urine протокол остаётся доступным.
      const animalHairUrineMismatch = hasAnimalHairOwner && hasAnimalHairNoun && !hasUrineEvidence && candidateRequiresUrine;
      // Присутствие животного или обычный запах ковра не доказывают мочу: enzyme-soak
      // протокол применим только при явной моче/метке/письме на поверхности.
      const urineEvidenceMissing = candidateRequiresUrine && !hasUrineEvidence;
      // Явное совпадение объекта важнее абстрактно похожей химии: «плесень на балконе»
      // должна выбирать балконный протокол, а не просто любой гид про плесень.
      hits += objectPrimaryHits * 2 + objectTitleHits * 2;
      const broadGeneralGuide = s.id === "guide-generalnaya-uborka-kvartiry";
      const sourceMissing = problemSourceStems.size > 0 && odorSourceHits === 0;
      const weakEvidence = applianceMismatch || objectMismatch || materialMismatch || darkMatteFinishMismatch || genericProblemMismatch || routineSourceMismatch || eventMismatch || animalHairUrineMismatch || urineEvidenceMissing || combustionMismatch || sourceMissing || (isOdorQuery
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
        objectPrimaryHits,
        objectTitleHits,
        specializedFixtureObjectMatch: exactSpecializedFixtureObjectHit,
        postrenovationObjectMatch,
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
  const nonLocationSubjectStems = effectiveSubjectStems.filter((stem) => !LOCATION_OBJECT_STEMS.has(stem));
  const onlyGeneralSurfaceQuery = nonLocationSubjectStems.length <= 1 && actionStems.length > 0;

  scored.sort((a, b) => {
    if ((a.postrenovationObjectMatch ?? false) !== (b.postrenovationObjectMatch ?? false)) {
      return a.postrenovationObjectMatch ? -1 : 1;
    }
    const aExactFixtureProtocol =
      !a.isGuide && !a.weakEvidence && a.specializedFixtureObjectMatch && (a.objectPrimaryHits ?? 0) > 0 && a.specificPrimaryHits >= 2;
    const bExactFixtureProtocol =
      !b.isGuide && !b.weakEvidence && b.specializedFixtureObjectMatch && (b.objectPrimaryHits ?? 0) > 0 && b.specificPrimaryHits >= 2;
    if (aExactFixtureProtocol !== bExactFixtureProtocol) {
      return aExactFixtureProtocol ? -1 : 1;
    }
    if ((onlyGeneralSurfaceQuery || hasUnspecifiedProblem || animalHairDryCleanup) && a.isGuide !== b.isGuide) {
      return a.isGuide ? -1 : 1;
    }
    if (onlyGeneralSurfaceQuery) {
      const aExactObjectGuide = a.isGuide && (a.objectTitleHits ?? 0) > 0;
      const bExactObjectGuide = b.isGuide && (b.objectTitleHits ?? 0) > 0;
      if (aExactObjectGuide !== bExactObjectGuide) return aExactObjectGuide ? -1 : 1;
    }
    return (
      (b.objectPrimaryHits ?? 0) - (a.objectPrimaryHits ?? 0) ||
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
