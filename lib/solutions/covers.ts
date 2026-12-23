import type { Solution } from "@/lib/types";

/**
 * Уникальная обложка на опубликованное решение; новые решения получают фолбэк по поверхности/типу.
 * Все опубликованные протоколы имеют предметную editorial illustration: сцену/материал и безопасные
 * инструменты без текста, логотипов, людей и имитации результатов испытаний.
 */
const SLUG_COVERS: Record<string, string> = {
  "vino-na-divane": "/covers/vino-na-divane.jpg",
  "kofe-na-tekstile": "/covers/kofe-na-tekstile.jpg",
  "krov-na-matrase": "/covers/krov-na-matrase.jpg",
  "mocha-i-zapah-matras": "/covers/mocha-i-zapah-matras.jpg",
  "poslestroy-zatirka-plitka": "/covers/poslestroy-zatirka-plitka.jpg",
  "poslestroy-okna-skotch": "/covers/poslestroy-okna-skotch.jpg",
  "zhir-vytyazhka-kuhnya": "/covers/zhir-vytyazhka-kuhnya.jpg",
  "vodny-kamen-dushevaya": "/covers/vodny-kamen-dushevaya.jpg",
  "uborka-ofisa-posle-korporativa": "/covers/uborka-ofisa-posle-korporativa.jpg",
  "zapah-syrosti-posle-potopa": "/covers/zapah-syrosti-posle-potopa.jpg",
  "flomaster-ruchka-na-divane": "/covers/flomaster-ruchka-na-divane.jpg",
  "vosk-zhvachka-na-kovre": "/covers/vosk-zhvachka-na-kovre.jpg",
  "zapah-zhivotnyh-kover": "/covers/zapah-zhivotnyh-kover.jpg",
  "chernaya-plesen-shvy-vannaya": "/covers/chernaya-plesen-shvy-vannaya.jpg",
  "nalet-chernaya-santehnika": "/covers/nalet-chernaya-santehnika.jpg",
  "sledy-reziny-kleya-laminat": "/covers/sledy-reziny-kleya-laminat.jpg",
  "zheltyy-nalet-unitaz": "/covers/zheltyy-nalet-unitaz.jpg",
  "chay-na-obivke": "/covers/chay-na-obivke.jpg",
  "sok-na-kovre": "/covers/sok-na-kovre.jpg",
  "shokolad-na-kovre": "/covers/shokolad-na-kovre.jpg",
  "krov-na-kovre": "/covers/krov-na-kovre.jpg",
  "plesen-na-stenah": "/covers/plesen-na-stenah.jpg",
  "zhir-na-kuhonnyh-fasadah": "/covers/zhir-na-kuhonnyh-fasadah.jpg",
  "pota-na-obivke": "/covers/pota-na-obivke.jpg",
  "mel-flomaster-na-oboyah": "/covers/mel-flomaster-na-oboyah.jpg",
  "gryaz-na-belyh-krossovkah": "/covers/gryaz-na-belyh-krossovkah.jpg",
  "zapah-v-stiralnoy-mashine": "/covers/zapah-v-stiralnoy-mashine.jpg",
  "zapah-v-holodilnike": "/covers/zapah-v-holodilnike.jpg",
  "zhir-v-duhovom-shkafu": "/covers/zhir-v-duhovom-shkafu.jpg",
  "zhir-i-zapah-v-mikrovolnovke": "/covers/zhir-i-zapah-v-mikrovolnovke.jpg",
  "nakip-v-chaynike": "/covers/nakip-v-chaynike.jpg",
  "sol-na-kozhanoy-obuvi": "/covers/sol-na-kozhanoy-obuvi.jpg",
  "sol-na-zamshevoy-obuvi": "/covers/sol-na-zamshevoy-obuvi.jpg",
  "razvody-na-puhovike-posle-stirki": "/covers/razvody-na-puhovike-posle-stirki.jpg",
  "nakip-v-uvlazhnitele-vozduha": "/covers/nakip-v-uvlazhnitele-vozduha.jpg",
  "bely-nalet-ot-uvlazhnitelya-na-mebeli": "/covers/bely-nalet-ot-uvlazhnitelya-na-mebeli.jpg",
  "kondensat-plesen-na-otkosah-okna": "/covers/kondensat-plesen-na-otkosah-okna.jpg",
  "zapah-tabaka-v-kvartire": "/covers/zapah-tabaka-v-kvartire.jpg",
  "vosk-ot-svechi-na-skateri": "/covers/vosk-ot-svechi-na-skateri.jpg",
  "glintveyn-na-kovre": "/covers/glintveyn-na-kovre.jpg",
  "mandarin-na-kovre": "/covers/mandarin-na-kovre.jpg",
  "krasnaya-ikra-na-kovre": "/covers/krasnaya-ikra-na-kovre.jpg",
  "blestki-na-kovre": "/covers/blestki-na-kovre.jpg",
  "smola-ot-elki-na-kovre": "/covers/smola-ot-elki-na-kovre.jpg",
  "kopot-ot-svechi-na-potolke": "/covers/kopot-ot-svechi-na-potolke.jpg",
  "sazha-na-stekle-kamina": "/covers/sazha-na-stekle-kamina.jpg",
  "reagenty-na-kovre-v-prihozhey": "/covers/reagenty-na-kovre-v-prihozhey.jpg",
  "zapah-syrosti-v-shkafu": "/covers/zapah-syrosti-v-shkafu.jpg",
  "mol-v-shkafu": "/covers/mol-v-shkafu.jpg",
  "shampanskoe-na-kovre": "/covers/shampanskoe-na-kovre.jpg",
  "mandarin-na-odezhde": "/covers/mandarin-na-odezhde.jpg",
  "zhir-na-skateri": "/covers/zhir-na-skateri.jpg",
  "igolki-elki-v-kovre": "/covers/igolki-elki-v-kovre.jpg",
  "hrustalnaya-lyustra": "/covers/hrustalnaya-lyustra.jpg",
  "plesen-na-balkone-zimoy": "/covers/plesen-na-balkone-zimoy.jpg",
  "reagenty-na-granitnyh-stupenyah": "/covers/reagenty-na-granitnyh-stupenyah.jpg",
  "uborka-gryazezashitnyh-kovrov": "/covers/uborka-gryazezashitnyh-kovrov.jpg",
  "razvody-na-nerzhaveyke-lifta": "/covers/razvody-na-nerzhaveyke-lifta.jpg",
};

const SURFACE_COVERS: Partial<Record<Solution["surface"], string>> = {
  kitchen: "/covers/zhir-vytyazhka-kuhnya.jpg",
  bathroom: "/covers/vodny-kamen-dushevaya.jpg",
  upholstery: "/covers/kofe-na-tekstile.jpg",
  mattress: "/covers/mocha-i-zapah-matras.jpg",
  window: "/covers/poslestroy-okna-skotch.jpg",
  carpet: "/covers/vosk-zhvachka-na-kovre.jpg",
  floor: "/covers/poslestroy-zatirka-plitka.jpg",
  wall: "/covers/mel-flomaster-na-oboyah.jpg",
  other: "/covers/gryaz-na-belyh-krossovkah.jpg",
};

const TYPE_COVERS: Partial<Record<Solution["problemType"], string>> = {
  stain: "/covers/vino-na-divane.jpg",
  odor: "/covers/zapah-syrosti-posle-potopa.jpg",
  postrenovation: "/covers/poslestroy-zatirka-plitka.jpg",
  scale: "/covers/vodny-kamen-dushevaya.jpg",
};

/** Обложка решения: сначала точная по slug, затем по поверхности (точнее), затем по типу проблемы. */
export function solutionCover(s: Pick<Solution, "slug" | "problemType" | "surface">): string {
  return SLUG_COVERS[s.slug] ?? SURFACE_COVERS[s.surface] ?? TYPE_COVERS[s.problemType] ?? "/covers/uborka-ofisa-posle-korporativa.jpg";
}

/** Webp-производная для LCP/превью и image SEO; исходный jpg остаётся canonical-архивом. */
export function solutionCoverWebp(s: Pick<Solution, "slug" | "problemType" | "surface">, width: 640 | 1280 = 640): string {
  return solutionCover(s).replace(/\.jpg$/, `-${width}.webp`);
}
