import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  // Prerendered cache entries упаковываются в Workers static assets при билде.
  // Это особенно важно для OG/иконок: @vercel/og не должен рендерить PNG на каждом
  // продовом запросе — в Workers это упирается в CPU-limit. ISR-ревалидация в
  // продукте не используется: контентные страницы обновляются новым деплоем.
  incrementalCache: staticAssetsIncrementalCache,
  // Маршрутизация проверяет кеш до запуска Next.js — меньше CPU на хите.
  // PPR не используется, поэтому интерсепция безопасна.
  enableCacheInterception: true,
});
