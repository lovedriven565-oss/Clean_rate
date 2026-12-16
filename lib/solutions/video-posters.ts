const VIDEO_POSTERS: Record<string, string> = {
  "chernaya-plesen-shvy-vannaya": "/video-posters/chernaya-plesen-shvy-vannaya.webp",
  "gryaz-na-belyh-krossovkah": "/video-posters/gryaz-na-belyh-krossovkah.webp",
  "nalet-chernaya-santehnika": "/video-posters/nalet-chernaya-santehnika.webp",
  "vino-na-divane": "/video-posters/vino-na-divane.webp",
  "vodny-kamen-dushevaya": "/video-posters/vodny-kamen-dushevaya.webp",
  "zhir-na-kuhonnyh-fasadah": "/video-posters/zhir-na-kuhonnyh-fasadah.webp",
};

/** Постер из реального кадра ролика, а не тематическая обложка протокола. */
export function solutionVideoPoster(slug: string): string | undefined {
  return VIDEO_POSTERS[slug];
}
