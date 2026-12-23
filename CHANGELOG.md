# ChistoLab — журнал работ (CHANGELOG)

Хронологический лог по датам/этапам. Актуальное состояние проекта и правила —
в `AGENTS.md`. Формат записи: что сделано → ключевые файлы → проверки → деплой.
Ссылки на разовые audit-документы в старых записях — исторические: часть snapshot-документов удалена при repository cleanup 2026-12-23 и доступна в git history.

---

## 2026-12-23 — Repository cleanup: удаление prototype-веток, мёртвого кода и устаревших документов

- **Что сделано:** после merge PR #19 проведён audit локальных/remote веток и файловой системы. Все merged Devin-ветки удалены, локально и на GitHub осталась только `main`. Из репозитория убраны явно устаревшие артефакты: `prototype/` (163 файла старых home-v2/home-v3 экспериментов и дублированных шрифтов/assets), неиспользуемые `components/arc`, `MarketBadge`, `ThemeToggle`, старые UI-эксперименты, `lib/solutions/shelves` с orphan-тестом, полки `public/shelves`, три неиспользуемых Lovable-изображения, генераторы уже применённых seed-stage15/16/19, устаревшие `.eslintrc.json`, `vitest.config.ts`, `components.json` и epic-steam skill.
- **Docs curation:** удалены выполненные или устаревшие snapshot-документы первого SEO-плана, assistant/tech/cloudflare/product/growth audits. Актуальные правила перенесены/сохранены в `AGENTS.md`, `README.md`, `docs/art-brief.md`, текущем `docs/company-expansion-audit-2026-12-23.md` и новом компактном `docs/growth-strategy.md`; `.devin/rules/web-design-stack.md` исправлен под реально установленный стек.
- **Code cleanup:** `components/ui/fx` сокращён до фактически используемого `SpotlightCard`; неиспользуемые fx-классы/keyframes удалены из `globals.css`. Fallback cover mapping переведён с удалённых shelf-images на существующие предметные обложки. `scripts/screenshots.mjs` подключён как `npm run test:visual`, получил корректный разбор `--url` и понятную preflight-ошибку без сервера.
- **Infra cleanup:** удалён мёртвый `lib/opennext/cache-api-incremental-cache.ts` — фактический `open-next.config.ts` уже использует `static-assets-incremental-cache`. Неиспользуемый `CF_VERSION_METADATA` binding убран из `wrangler.jsonc`, `cloudflare-env.d.ts` регенерирован; `wrangler deploy --dry-run` подтвердил валидность конфигурации и итоговый список bindings.
- **Что сознательно сохранено:** `migrations/` и `db/manual-seeds/` как операционная история схемы/seed-миграций, активные `public/covers` и видео-постеры, production scripts (`indexnow`, Search Console, prod-seed verifier), актуальная company-expansion документация и тёмная тема для пользователей с уже сохранённым `ch_theme=dark`.
- **Проверки:** typecheck/lint чистые; tests 473/473; `next build` успешен (295 static/SSG routes); `opennextjs-cloudflare build` успешен; `wrangler deploy --dry-run` успешен, Total Upload 14 444.76 KiB / gzip 2 965.75 KiB. Единственные предупреждения dry-run — уже известные duplicate keys `diySteps`/`warnings` в bundled `.open-next` handler; они не введены cleanup и требуют отдельного анализа.
- **Деплой:** PR #20 merged (`6f85aa6`); production worker `clean-rate` задеплоен, version `feb27066-eecb-494c-87cc-d5c52bee78e5`, custom domains `chistolab.pro`/`www` активны. Live smoke: `/`, `/solutions/vino-na-divane`, `/companies/vabra`, `/sredstva/chem-zamenit-beliznu`, `/tekhnika/kak-pochistit-kofemashinu-ot-nakipi`, `/rating`, `/ceny`, `/sitemap.xml`, активные `/covers` и `/lovable/spray.jpg` — 200; удалённый `/shelves/odors.jpg` — 404; sitemap по-прежнему содержит 152 URL; production search по «чем заменить белизну» возвращает editorial guide. `verify:prod-seed` sync ok (58 solutions, 40 companies, 24 products, 196 intents, 192 prices); prod-D1 и пользовательские данные не изменялись, seed/миграции не требовались.

---

## 2026-12-23 — Company expansion audit wave: 12 компаний BY/RU после adversarial audit

- **Что сделано:** проведён read-only online audit рынка Минска и Москвы, затем второй adversarial-проход по регистрационным данным, контактам, ценам и точной карте услуг. Итоговая первая волна: 7 компаний Минска (Антония, Аклини, Клиника Чистоты, ЭКСПЕРТ, CLEANS, 3 Енота, ВАБРА) и 5 компаний Москвы (Москлининг, Аббикс, Бизнес-Сервис 24, НОВА, Братья Чистовы). Внешние рейтинги не копируются, все новые профили остаются `verified=false`, `promoted=false`, `ratingSource=unverified`.
- **Почему именно они:** Минск усилен сильными специализированными B2B/facility-операторами и прозрачными consumer/office сервисами; Москва — крупными B2B/facility-компаниями и двумя сильными смешанными сервисами. Сантэк Груп исключён после обнаружения расхождения «20+ лет» с регистрацией указанного юрлица в 2019; точные масштабные claims без независимого подтверждения убраны из публичных tags, а категории сужены до явно представленных услуг. Резерв и причины отсева — `docs/company-expansion-audit-2026-12-23.md`.
- **Данные:** `seed-data.ts` расширен до 40 компаний (Минск 21, Москва 16); добавлен идемпотентный `db/manual-seeds/seed-stage22.sql` с UPSERT компаний, `INSERT OR IGNORE` для 58 category links и 1 pending brand-equipment link (3 Енота → Kärcher). SQL не запускается автоматически: только после merge/deploy и разрешения владельца, затем вручную регистрируется в `d1_migrations`.
- **Ключевые файлы:** `db/seed-data.ts`, `db/manual-seeds/seed-stage22.sql`, `docs/company-expansion-audit-2026-12-23.md`, `tests/company-expansion.test.ts`, `tests/solutions-diagnostic.test.ts`.
- **Проверки:** typecheck/lint чистые; tests 481/481 (invariant органического порядка уточнён: удаление спонсора может добрать один следующий organic-slot без изменения относительного порядка); `next build` успешен (295 static/SSG routes, 40 company profiles и 40 OG profiles); `seed-stage22.sql` дважды исполнен в изолированной SQLite-проверке схемы (12 companies, 58 category links, 1 brand link, ms timestamps, без дублей; Сантэк отсутствует); локальный production smoke `/companies/vabra`, `/companies/cleanbros`, `/companies/bservice24`, `/companies/mosklining`, `/minsk/uborka-ofisov`, `/moscow/uborka-ofisov`, `/rating` — 200 с корректными title.
- **Деплой:** PR #18 merged (`43d9683`); production worker `clean-rate` задеплоен, version `47c01ea3-f4b2-4365-81a6-30d2ec4a0666`, custom domains `chistolab.pro`/`www` активны. Live smoke до seed: `/companies/vabra`, `/companies/cleanbros`, `/companies/bservice24`, `/companies/mosklining`, `/minsk/uborka-ofisov`, `/moscow/uborka-ofisov`, `/rating` — 200. Перед seed снят backup `backups/chistolab/prod-d1-companies-before-stage22-20261223.sql` (734K); `seed-stage22.sql` применён к prod-D1 (71 query, 237 rows written) и зарегистрирован в `d1_migrations` ровно один раз. Prod verification: companies=40 (Минск 21, Москва 16), category links=190, `santekgroup`=0, `verify:prod-seed` sync ok (58 solutions, 40 companies, 24 products, 196 intents, 192 prices); `/go` для VABRA/Братья Чистовы отдаёт 302 на официальные сайты, для исключённого Сантэк — 404. IndexNow: 152 URL, `api.indexnow.org` 200, Yandex 200; sitemap содержит новые профили без Сантэк. GSC sitemap resubmit: PUT 204, status GET 200, errors=0/warnings=0, обработка pending.

---

## 2026-12-22 — Product/SEO content wave 1: химия, pro-средства и техника с verified compatibility

- **Что сделано:** добавлена первая волна из 14 статических editorial-страниц по плану `docs`/attachment от 2026-12-22: 6 ingredient/substitution-хабов (кислородный vs хлорный отбеливатель, замены «Белизны», перкарбонат, уксус, аммиак, лимонная кислота), 5 pro-product страниц только для compatibilityVerified продуктов (2 Prochem + 3 Kiehl после проверки официальных product information) и 3 appliance-class гайда без brand-title doorway (кофемашина, посудомойка, робот-пылесос). Каждая страница открывается прямым ответом, содержит таблицу применимости, запреты, контролируемые шаги, ошибки, FAQ, источники и двусторонние ссылки на протоколы.
- **SEO/UX architecture:** созданы хабы `/sredstva` и `/tekhnika`, server-rendered shared templates, Article/Breadcrumb/HowTo/FAQ/Product schema без выдуманных offers/reviews; хабы и статьи добавлены в sitemap, `llms.txt`, footer и основную навигацию. Site search теперь возвращает editorial guides отдельной группой, solution pages получают обратные карточки гайдов, а product names в DIY-блоке ведут на проверочные гайды совместимости вместо только общего профиля бренда.
- **Данные:** `seed-data.ts` обновлён URL-источниками для 5 verified products; исправлена техкарта Prochem Neutral Pro-Spotter на B122, а для Kiehl дополнены manufacturer prohibitions. Добавлен идемпотентный `db/manual-seeds/seed-stage21.sql`; он не запускается автоматически и применяется только после deploy/разрешения владельца с последующей регистрацией в `d1_migrations`.
- **Ключевые файлы:** `lib/editorial/*`, `components/editorial/*`, `app/sredstva/*`, `app/tekhnika/*`, `app/api/search/route.ts`, `components/SmartSearch.tsx`, `app/solutions/[slug]/page.tsx`, `components/solution/DiyPanel.tsx`, `app/sitemap.ts`, `app/llms.txt/route.ts`, `db/manual-seeds/seed-stage21.sql`, `tests/editorial-content.test.ts`.
- **Проверки:** typecheck/lint чистые; tests 478/478; `next build` успешен; sitemap генерирует 140 URL без дублей и содержит все editorial URLs; JSON-LD representative pages валидно парсится; публичные URL источников проверены (CDC/Prochem/Kiehl/Bosch/DeLonghi/Roborock отвечают 200, Dreame/Solvay доступны через anti-bot/API или PDF endpoint). Grass сознательно исключён до отдельной проверки актуальных TDS/паспортов.
- **Responsive editorial verification:** записанный browser regression выявил и закрыл две проблемы первого экрана: прямой ответ поднят над H1 и полностью виден на desktop/mobile, desktop-навигация не переносится на 1024px, а comparison tables на mobile стали карточками с подписями колонок вместо горизонтального скролла и разрыва слов. Финальные viewport-замеры: прямой ответ 280/280px на 1024×768 и 384/384px на 390×844 для Prochem; clipped cells 0/15, page-level overflow/console/network errors отсутствуют.
- **Деплой:** PR #17 merged в `main`; production worker `clean-rate` задеплоен на `chistolab.pro`/`www` (version `982dd25b-47ac-47a4-bcfc-c81143e62086`). Live smoke: все 16 editorial hub/article URLs из sitemap — 200, representative pages содержат прямой ответ/verified pH, production search по «чем заменить белизну» и «кофемашина» возвращает нужные гайды. Перед apply снят backup `products` вне репозитория; `seed-stage21.sql` применён к prod-D1 (5 queries/5 rows written) и зарегистрирован в `d1_migrations` ровно один раз; `npm run verify:prod-seed` — sync ok (`solutions=58`, `companies=28`, `products=24`, `intents=196`, `prices=192`). IndexNow отправлен для 140 URL (`api.indexnow.org` 200, `yandex.com` 202); sitemap resubmit в GSC — HTTP 204, текущий status errors=0/warnings=0. Контроль первых impressions назначен через reminder на 2026-12-26.

---

## 2026-12-22 — Assistant quality hardening: химическая безопасность, retrieval evidence и Zero-PII demand capture

- **Production release предыдущего пакета:** PR #15 merged; worker `clean-rate` задеплоен на `chistolab.pro` (version `44f97720-d432-4982-ae15-b08f0b5e3671`). `/ceny`, `/contacts`, `/pyatna-na-odezhde`, CSV, sitemap и OG проверены live; IndexNow отправлен, sitemap повторно передан в Google Search Console.
- **Аудит функции:** полный аудит текстового ИИ-консультанта зафиксирован в `docs/assistant-quality-audit-2026-12-22.md`. Live production выборка показала критичные cross-surface/hazard дефекты: опасный вопрос про хлор+уксус получал протокол микроволновки и фактически неверное объяснение; чёрный кран уходил в протокол одежды; воск на паласе — в протокол скатерти.
- **Safety/evidence hardening:** добавлен deterministic refusal для смешивания хлора/«Белизны»/отбеливателей с кислотами, уксусом, аммиаком или перекисью без шагов и товаров (`safetyRefusal`, не засоряет Radar). LLM-ответ теперь проходит post-generation grounding validator: неподтверждённая high-risk химия или imperative mixing отклоняются, пользователь получает детерминированный протокол.
- **Retrieval:** объектная таксономия дополнена краном/смесителем, паласом/дорожкой и предметами одежды; визуальные атрибуты цвета/матовости больше не считаются химическим источником. Чёрный матовый/PVD faucet protocol не подставляется без явного признака такого финиша. Добавлен `tests/assistant-benchmark.test.ts` — 38 representative cross-surface кейсов.
- **API/privacy hardening:** `/api/assistant` стал JSON-only (415), читает body bounded stream с cap 16 KB независимо от `content-length` и использует strict fail-closed rate limiter для платного AI в production. Assistant misses больше не сохраняются как свободный текст: `domain-topic-v2` оставляет только слова редакционного словаря протоколов/интентов, неизвестные слова отбрасываются, а historical pre-v2 rows скрыты из Radar. `/privacy` честно раскрывает передачу текстового вопроса в Cloudflare Workers AI и этот более строгий domain-vocabulary capture.
- **UX/accessibility:** decision-critical сценарии/альтернативы/follow-up кнопки получили `min-h-11` на mobile и компактную высоту с `sm:`; скрытый checkbox чек-листа получил видимый `peer-focus-visible` ring.
- **Ключевые файлы:** `lib/assistant/engine.ts`, `lib/search/rank.ts`, `app/api/assistant/route.ts`, `lib/security/guard.ts`, `lib/db/queries.ts`, `app/privacy/page.tsx`, `components/assistant/AssistantPanel.tsx`, `tests/assistant-benchmark.test.ts`, `tests/assistant.test.ts`, `tests/launch-guards.test.ts`, `docs/assistant-quality-audit-2026-12-22.md`.
- **Review hardening второго раунда:** empty-state не показывает протоколы, отклонённые retrieval compatibility gate, и не переносит рекомендации между high-risk объектами; горячий цикл стиральной машины не предлагается при запахе гари/жжёного даже как альтернатива. Chemical-mixing gate различает опасное смешивание и исключение/раздельное применение («без хлора и уксуса», «по отдельности»). Чёрный/матовый/PVD finish cue теперь синтаксически привязан к сантехнике и не наследуется от соседней столешницы; общие формы «сантехника/санфаянс» распознаются как объект с технологически ожидаемым налётом, поэтому явная чёрная матовая сантехника получает exact protocol.
- **Follow-up hardening после повторного review:** явные запреты химии теперь сужают steps/products протокола: плесень «без хлора и уксуса» получает только подтверждённую кислородную ветку и не рекомендует хлорный гель; при отсутствии подтверждённой замены протокол честно блокируется conflict-ответом. Chemical clarification и protocol answers с explicit exclusions не создают quick replies, которые заменяли исходный запрос и теряли химический контекст. В «чёрном кухонном кране» кухонное adjective распознаётся как модификатор объекта, а не владелец финиша; countertop guard сохранён. Zero-PII demand topics разбивают hyphenated tokens, устраняя residual bypass с фамилией, склеенной с доменным словом. Chemical exclusion parser теперь связывает запрет только с агентом в scope («без абразива с лимонной кислотой» не исключает кислоту), распознаёт compact punctuation/скобки/прямые запреты/comma-separated lists и категорийные формы «без средств с хлором», а mention detector отличает совместимый запрет «хлор не используйте» от реальной рекомендации применения и учитывает clause boundaries. Опциональная vinegar-ветка в протоколе чайника удаляется при запрете уксуса без блокировки основного метода лимонной кислотой; budget/pro-time notes и LLM validator больше не возвращают explicitly excluded chemicals. Exclusion scopes удаляются из mixing analysis, а positive requests после запятой/скобок отделяются от запрета; colon/parentheses/colloquial «хлорки» обработаны в regression matrix; chemical-free/compatibility cautions не отменяют совместимые протоколы; modal/sequential/pouring/English co-use mixing и unrelated-negative validator cases закрыты regression-тестами.
- **Проверки:** typecheck/lint чистые; tests 472/472; `next build` успешен. Локальный smoke: `text/plain` → 415; валидный JSON → 200 protocol `vino-na-divane`; химический hazard → 200 safety refusal без шагов; body 20 KB → 413; `cache-control: private, no-store`.
- **Деплой:** PR #16 merged в `main`; worker `clean-rate` задеплоен на `chistolab.pro` (version `40acda5b-f77f-4931-bce9-736ef2058e44`). Production D1 не менялась. Live verification: `/`, `/ceny`, `/contacts`, `/pyatna-na-odezhde`, `/assistant`, `/sitemap.xml` — 200; `/api/assistant` отвечает 200 (не 503, strict limiter binding работает): хлор+уксус → deterministic safety refusal; чёрный матовый кран → правильный caution-протокол вместо одежды; плесень «не нужно хлора» → mold protocol. IndexNow отправлен (124 URL, api.indexnow.org и yandex — HTTP 200), sitemap повторно передан в Google Search Console (204).

---

## 2026-12-22 — Growth quality architecture: контакт, открытые цены, evergreen-хаб и mobile grid hardening

- **Что сделано:** добавлен публичный контакт редакции `info@chistolab.pro` в Organization schema, футер, `/contacts`, `/privacy`, `/terms`, sitemap и `llms.txt`. Создана `/ceny` — открытая карта цен по 6 услугам и 58 конкретным задачам с честной границей «не оферта и не аудированная рыночная выборка», Dataset/Breadcrumb JSON-LD, видимой версией данных, якорной навигацией по категориям, предметной OG-карточкой и машиночитаемой выгрузкой `/ceny/data.csv` (CC BY 4.0). Создан evergreen-хаб `/pyatna-na-odezhde` с безопасной универсальной инструкцией по типам пятен и явным запретом стирки при запрещающем ярлыке, рискам тканей, FAQ, ссылками на протоколы, источниками ACI/GINETEX и обратной контекстной перелинковкой из этих протоколов. Цена в hero-статистике и сметы решений теперь ведут в ценовой раздел; навигация и футер усиливают внутреннюю перелинковку.
- **Mobile/accessibility:** у адаптивных CSS-grid без базового шаблона явно добавлен `grid-cols-1`; на 320px скрывается бейдж `.PRO`, кнопка поиска получает компактные адаптивные подписи. Исправлен контраст подписи контакта в футере.
- **Измерение и стратегия:** добавлен `scripts/search-console-report.mjs` / `npm run search-console` для GSC Search Analytics, sitemap status и URL Inspection без внешних npm-зависимостей. Полный разбор фактов, гипотез и дорожной карты — `docs/growth-audit-2026-12-22.md`.
- **PR preview:** Workers Builds успешно собрал ветку, но не выдал URL: у worker не включён ни один Preview host. `preview_urls` намеренно не включён в этом PR, потому что тот же переключатель также открывает production-bound Version URLs; безопасный вариант — отдельное решение о workers.dev/custom-domain Previews с Access/noindex. Изоляция ресурсов уже задана в `previews` блоке.
- **Deploy target fix:** Cloudflare API показал, что custom domains `chistolab.pro`/`www` обслуживает worker `clean-rate`, а `cleaning-rating` — параллельный worker без доменов. `wrangler.jsonc` и документация выровнены под фактический production service, чтобы `npm run deploy` не обновлял orphan-worker.
- **Ключевые файлы:** `app/ceny/*`, `app/contacts/page.tsx`, `app/pyatna-na-odezhde/*`, `lib/prices.ts`, `lib/site.ts`, `components/Footer.tsx`, `components/Navbar.tsx`, `components/home/HeroStats.tsx`, `components/solution/PriceRange.tsx`, `scripts/search-console-report.mjs`, `tests/prices.test.ts`, `docs/growth-audit-2026-12-22.md`.
- **Проверки:** typecheck/lint чистые; tests 433/433; `next build` успешен (255 route entries). Локальные mobile Lighthouse: `/ceny` 96/100/100/100, `/pyatna-na-odezhde` 93/100/100/100; axe mobile 0 violations на `/`, `/ceny`, `/contacts`, `/pyatna-na-odezhde`; document horizontal overflow отсутствует на 320/360/390px; новые URL и CSV отдают 200.
- **Деплой:** на момент создания PR не выполнялся; production D1 не менялась. Фактический merge/deploy зафиксирован в следующей записи «Assistant quality hardening».

---

## 2026-12-21 — Видимость desktop-снега: контраст и быстрый старт

- **Что сделано:** снежинки стали крупнее (2.8–11.5px), плотнее (430 частиц) и контрастнее — глубокий ледяной синий вместо почти белого, иначе на светлой карточке hero их не было видно. Старт эффекта больше не ждёт `window load` (hero-видео с R2 задерживало его на секунды) — запуск по `requestIdleCallback` с таймаутом 1.2с.
- **Ключевые файлы:** `components/home/HeroSnowfall.tsx`, `components/home/HeroSnowfallLazy.tsx`.
- **Проверки:** typecheck/lint чистые; живой `chistolab.pro` — хлопья явно видны на белом фоне hero.
- **Деплой:** production, version `030b724f-3cd9-46b3-b983-573c676c8274`.

---

## 2026-12-21 — Production release partner-readiness

- **Деплой:** PR #10 merged в `main`; production worker `cleaning-rating` задеплоен, Version ID `71da42a6-0121-4038-a230-bbeaadeb2a35`.
- **Данные:** после deploy применены `seed-stage18.sql` (demo-счётчики очищены), `seed-stage19.sql` (3 B2B facility-протокола + intent/price/product rows) и `seed-stage20.sql` (brand/campaign URL fixes); все три файла вручную зарегистрированы в `d1_migrations`.
- **Post-release verification:** `npm run verify:prod-seed` — sync ok (`solutions=58`, `companies=28`, `products=24`, `intents=196`, `prices=192`); live smoke PASS: HTTP→HTTPS 301, новые solution pages 200, brand schema только `Brand`/`BreadcrumbList`, company без адреса — `Organization` без `priceRange`, `/go` Kärcher и Puzzi ведут на исправленные URL, sitemap содержит 121 URL включая новые протоколы.
- **Indexation ping:** IndexNow отправлен для 121 URL (`api.indexnow.org` и `yandex.com` — HTTP 200); sitemap повторно submitted в Google Search Console API (`204`, pending, 0 errors/warnings).

---

## 2026-12-21 — Partner readiness: чистые данные, измеримость, trust layer и mobile-perf

- **Данные и demo-метрики:** демонстрационные счётчики показов/кликов draft-кампаний обнулены в seed; добавлен read-only verifier `npm run verify:prod-seed` для контроля зеркала prod-D1 ↔ `seed-data.ts`. Создан точечный `seed-stage18.sql` только для очистки уже опубликованных demo-счётчиков в проде; массовый seed по-прежнему запрещён.
- **Аналитика переходов:** внешние коммерческие ссылки компаний, брендов и товаров переведены на серверный `/go` с allowlist назначений, `noreferrer`, отказом для draft-кампаний и Zero-PII событиями outbound. Поиск и demand-radar фильтруют scanner/headless-шум, чтобы технические проверки не смешивались со спросом. Внутренняя статистика остаётся без IP/cookies/user IDs. Сбой записи аналитики больше не может сломать сам outbound redirect; pageView/acquisition attribution дополняется после монтирования и в click-handler.
- **Trust layer без неподтверждённых реквизитов:** опубликована `/advertising` с правилами маркировки, допуска по химической безопасности, viewability и ограничениями статистики. Методология рейтинга и страницы для партнёров/брендов прямо разделяют проверку профиля, подтверждение бренда и рекламное размещение; erid остаётся обязательным для РФ-кампаний.
- **B2B-контент спроса:** добавлены 3 facility/B2B-протокола (грязезащитные ковры, реагенты на гранитных ступенях, разводы на нержавейке лифта) с проверенными источниками, предметными обложками, ценовыми сметами BY/RU/KZ и intent keywords. Всего в seed-fallback 58 published-протоколов. Создан идемпотентный `seed-stage19.sql` для прод-D1.
- **Mobile performance architecture:** статичная таксономия категорий вынесена из контентного seed в `lib/categories.ts`; client components больше не импортируют `db/seed-data`. Контакты компаний, решения и assistant-islands получают compact DTO вместо полных профилей/протоколов; pH-helper требует явный server-provided каталог. `/assistant` не сериализует все 58 протоколов до первого вопроса; query string читает маленький isolated `useSearchParams`-мост внутри Suspense, поэтому SSR/CLS сохраняются, а client-side переход на тот же маршрут с новым `?q=` повторно запускает консультацию. `/for-partners` разделён на server-rendered статику и маленький client conversion-section. Каталог `/solutions` использует лёгкие radio-pills без animation-layout библиотеки, декоративные иллюстрации каталога остаются lazy-load и на mobile следуют после текста задачи, чтобы не становиться LCP; нижние карточки — `content-visibility:auto`; карточки остаются серверным HTML, а фильтры лишь скрывают/показывают готовые элементы вместо повторного монтирования десятков React-карточек. Исправлен сброс фасетов каталога. Тяжёлая панель `NavSearch` подгружается только после открытия, а desktop inline search не выполняется в mobile viewport; статичный placeholder сохраняет ширину шапки до гидратации. Hotkeys разведены по контексту: desktop inline search фокусируется на внутренних страницах, компактная панель остаётся fallback на home, а на mobile открывается без скрытого desktop-состояния.
- **Lighthouse CI:** строгие пороги сохранены и распространены на `/solutions`, `/assistant`, `/for-partners`, `/advertising` (performance ≥0.85, accessibility/SEO 1, LCP ≤3.5с, TBT ≤800мс, CLS ≤0.05, медиана 3 прогонов). Добавлен regression-test `tests/performance-architecture.test.ts` против возврата seed-data и полных DTO в browser bundle.
- **Security hygiene:** после npm audit обновлены Next.js 16.3.3 → 16.5.3, OpenNext Cloudflare 1.20.3 → 1.21.2, wrangler 4.126.0 → 4.176.0 и runtime-зависимость `zod` 4.4.3 → 4.6.7; `.nvmrc` поднят до Node 22.24.0, а `@types/node` — до линии 22.x под актуальный Cloudflare toolchain. Неиспользуемая direct-зависимость `vitest` удалена; nested optional test chain закреплён override `vitest` 5.1.2/`vite` 8.4.4, поэтому critical/high advisories в production dependency audit отсутствуют. Остаточные low/moderate findings ограничены build-time OpenNext/esbuild/terser и не входят в runtime worker bundle. `cloudflare-env.d.ts` регенерирован актуальным wrangler; `cf:typegen` закреплён с `--strict-vars=false`, чтобы configured vars не превращались в негибкие литеральные типы.
- **Workers Builds preview:** для wrangler 4.176 настроен обязательный `previews` блок. Создана изолированная schema-only preview-D1 `cleaning-rating-preview` (применены только numbered schema migrations 0000–0011, без контентного seed), поэтому тестовые лиды/аналитика не попадают в прод; контент preview по-прежнему строится из seed-fallback, внешние счётчики выключены, rate-limit namespaces отделены, а R2 подключён read-only по фактическому использованию в `app/media`. Локальный `npx wrangler preview --json` завершился успешно.
- **Post-E2E hardening:** устранены дефекты независимой browser-проверки: mobile overflow `/solutions` (intrinsic width заменён height-only reservation), compact search получил measured viewport clamp на mobile/tablet и корректный stacking context поверх второго этажа navbar на desktop home, deferred video/seasonal islands сохраняют reserved height во время загрузки chunk, assistant для обуви предлагает только релевантные материалы и переключает протокол кожа ↔ замша после уточнения. После Devin Review дополнительно исправлены три edge-case: material refinement не перескакивает на другую задачу (смола не становится воском/иголками), home-витрина использует affiliate ids для рабочих outbound redirects, а новый `?q=` в assistant очищает устаревшие timing/material/selected protocol вместо скрытого наследования контекста.
- **SEO indexing hardening:** canonical host redirect закрыт на уровне `proxy.ts`: `http://chistolab.pro` и `http://www.chistolab.pro` теперь отвечают 301 на HTTPS apex с сохранением path/query, а не отдают полный HTTP-дубль сайта. Regression-тесты фиксируют поведение apex/www, сохранение query и отсутствие редиректа на localhost.
- **Thin-profile strengthening без выдуманных данных:** страницы компаний получили серверный блок «Что проверить перед заказом»: факты строятся только из реально заполненных полей профиля, а отсутствующие доказательства честно превращаются в вопросы перед заказом; добавлены договорные условия, контроль результата из category guides и ссылки на релевантные протоколы для точной постановки задачи. Профили брендов теперь раскрывают состав «Индекса доверия профи» (использование профи vs интерес читателей, веса формулы) и ссылаются на рекламную политику как границу независимости. Для закрытых рынков профили больше не ссылаются на несуществующие city/category landing pages: service badges ведут в `/rating?category=...`, а city breadcrumbs/полный гид показываются только для открытых рынков.
- **GSC/technical audit fixes:** после полного URL Inspection/API аудита убрана некорректная `Product` rich-result разметка со страниц-списков брендов, а профили компаний без подтверждённого street address больше не заявляют неполную `LocalBusiness` entity и честно используют `Organization`. Подтверждённо битые коммерческие destinations заменены на рабочие официальные/retailer URL для Kärcher, Dyson, Bosch, Dreame, Vileda, Ecolab и Bosch GAS/Dyson V15/Dreame L10s Pro; Puzzi 10/1 после review уточнён до точной карточки `moyushhij-pylesos-puzzi-10-1`, а `priceRange` не попадает в Organization fallback без адреса. Добавлен идемпотентный `seed-stage20.sql` для соответствующих brand/campaign URL в прод-D1. `verify:prod-seed` теперь контролирует не только присутствие контента, но и website/affiliate/CTA URL, чтобы такой дрейф не уходил в прод незамеченным. Мета-описание `/advertising` сокращено до читабельной длины.
- Проверки: typecheck/lint 0, тесты 423/423, production build успешен. Browser-QA production build: фильтры/поиск/reset/keyboard-навигация каталога, ответ assistant, выбор PRO на `/for-partners`, deferred mobile search, desktop hydration, hotkeys desktop/mobile, закрытие панели после перехода, Escape с возвратом фокуса и same-route переход assistant с новым `?q=` работают; outbound links содержат `pvid` и acquisition metadata. Для SEO-пакета дополнительно проверены mobile/desktop representative pages `/companies/spectrclean` и `/brands/prochem`: новые блоки присутствуют в серверном HTML, горизонтального overflow и console errors нет. Остальные ошибки приложения в console отсутствуют; единственный локальный 404 — ожидаемый `/media/hero-protocols-loop.mp4` в plain `next start` без R2 binding. Полный `@lhci/cli autorun` ранее прошёл по 9 URL в strict median mode: медианы performance 0.91–0.98, LCP 2049–2941мс, TBT 80–189мс, CLS 0, accessibility/SEO 1. `verify:prod-seed` до контролируемого релиза подтверждал ровно 35 ожидаемых drift items, включая 8 заменённых brand/campaign URL; после деплоя и seed-stage18/19/20 verifier уже должен быть чистым.

---

## 2026-12-21 — Desktop-снег в hero главной

- **Что сделано:** в первый экран главной добавлен сезонный WebGL-снег для desktop: многослойное падение, ветер, мерцание, разлёт частиц от курсора, морозное свечение и лёгкий световой луч. Эффект отключён на мобильных и широких touch-планшетах, при `prefers-reduced-motion` и Save-Data заменяется статичным frost-слоем; используется один canvas без DOM-частиц и React re-render на движении мыши.
- **Ключевые файлы:** `components/home/HeroSnowfall.tsx`, `components/home/HeroSnowfallLazy.tsx`, `components/home/hero-snowfall.module.css`, `components/home/PlatformHero.tsx`.
- **Проверки:** typecheck 0, lint 0, тесты 387/387, production build успешен; ручная проверка desktop `127.0.0.1:3111` — canvas активен, WebGL доступен, эффект виден в hero.
- **Деплой:** ожидает merge PR и production deploy.

---

## 2026-12-20 — Hotfix: retrieval-гейт против химически нерелевантных протоколов

- **Проблема:** production-verification запроса «запах горелого пластика в квартире» показал опасную подстановку протокола после потопа: совпадение только по общим словам «запах/квартира» выглядело как релевантность, хотя источник запаха и химия были другими.
- **Исправление:** токен-ранкер теперь различает generic-контекст, объект/поверхность и фактический источник загрязнения. Протоколы с совпадением только по generic-словам отбрасываются как слабое доказательство; при таком конфликте LLM-классификатор не вызывается и не может насильно выбрать ближайший протокол. Prompt LLM явно требует `NONE`, если протокол не применим химически/по поверхности.
- **Уточнения качества:** keyword subset-match разрешён только при наличии содержательного слова («после ремонтов» по-прежнему работает, а «запах в квартире» не наследует табак); добавлены синонимы сигаретного дыма; «пятно на диване» ведёт в общий гид дивана вместо угадывания вина; голое «в машине» не считается стиральной машиной; «убрать квартиру» ведёт в общий гид уборки. Предупреждения для засохших загрязнений больше не выдумывают химическое размягчение для сухих механических протоколов замши.
- **Review-исправления retrieval:** материал не считается источником пятна вроде «пятно на замшевом диване», поэтому обивка не уходит в протокол замшевых сапог; object-compatibility gate не переносит инструкции между обувью, техникой, автомобилем, санузлом, балконом и мягкой мебелью, но сохраняет совместимые текстильные аналогии; «дым» без табака больше не доказывает табачный протокол; плесень на балконе при запахе остаётся в балконном mold-протоколе, а пятновой гид клея не превращается в odor-протокол; материал в чужом протоколе («пластик» в суперклее) не считается доказательством устранения запаха этого материала.
- **Второй review-раунд:** горелый запах из стиральной машины больше не получает обычный горячий цикл — без подтверждённого combustion/электробезопасного протокола честно возвращается empty; запах плесени в душевой идёт в mold-remediation ванной, а не в кислотное удаление водного камня; «стекло чайника» не превращает оконный гид в инструкцию для чайника. Канонический объект в title получает больший вес, чем пересекающийся SEO-keyword («плесень на балконе» выбирает балконный протокол), а raw-stem fallback больше не ловит ложные подстроки вроде «еды» внутри «следы».
- **Третий review-раунд:** «гарь/пригорело» само по себе больше не считается доказательством безопасности: неизвестный запах гари из духовки и неуказанный запах кухни честно уходят в empty вместо прогрева духовки или обезжиривания вытяжки. Пищевые aliases для oven/microwave-гайда активируются только в combustion-запросе, поэтому «пятно от пищи» без поверхности не превращается в чистку техники, а явная «пригоревшая еда в духовке/микроволновке» сохраняет совместимый протокол. Лексика объектов дополнена ботинками/туфлями; процесс «после стирки» намеренно не считается объектом стиральной машины или химическим источником, поэтому жир на скатерти после стирки остаётся протоколом скатерти, горелый пластик во время стирки уходит в empty, а запах сырости после стирки не получает аварийный протокол потопа. Фото-категория текстильного запаха переведена с искусственного набора синонимов на когерентный запрос «запах мочи на матрасе», чтобы строгий retrieval не трактовал disjunctive keyword-bag как единый бытовой сценарий.
- **Дополнительное упрочнение после adversarial-матрицы:** событийный контекст («после», «ремонт», «время») больше не доказывает odor-протокол без названного источника; laundry-gate применяется только когда пользователь не назвал конкретный объект, поэтому кровь/моча на чехле матраса после стирки сохраняют матрасные протоколы. Текстильная химия не переносится на пластик/дерево/стекло и не считается безопасной для кожи/замши без явной поддержки материала; generic-пыль после ремонта ведёт в безопасный гид пола, а не в кислотный протокол затирки.
- **Четвёртый review-раунд:** mixed-material протоколы больше не отбрасываются из-за вторичного текстиля, если явно поддерживают названный hard-material: «суперклей на пластике» возвращает антиклей-гид, а нагар на керамической подошве утюга — протокол утюга. Добавлена точная форма «затхлость» для стиральной машины; «налёт на плитке после ремонта» снова ведёт в протокол цементного/эпоксидного налёта, а не в обычную мойку пола. Для производительности detail-hero обложка больше не preload'ится как первоприоритетная на mobile: она ниже прямого ответа, поэтому lazy-load и 640w-кандидат освобождают критический рендеринг текста без ослабления Lighthouse-порогов.
- **Пятый review-раунд:** «налёт», «затхлость», «сырость» и «пыль» больше не считаются самостоятельным химическим источником без объекта/контекста; «дома» не удаляется как action-word и не стирает объектную совместимость. Неуказанный налёт на ламинате ведёт только в общий безопасный гид пола, а не в кислотный протокол затирки; гарь с налётом в стиральной машине, затхлость дома и дым после стирки честно уходят в empty. Object/material compatibility стала структурной: добавлены утюг, стол, плитка, ламинат, сантехника и морфологические семейства материалов; духовой шкаф отличается от гардероба, потолок — от духовки, бытовая техника — от автомобиля/санузела/текстиля. Generic-пятно на столе больше не открывает протокол суперклея, а пятно на стекле чайника сохраняет безопасную scale-гипотезу именно потому, что объект совпал с водонагревательной техникой. Морфологический raw-stem fallback ограничен коротким окончанием, чтобы «вино» не совпадало с «виноградным».
- **Шестой review-раунд:** точные fixture-протоколы камина и душевой кабины получают приоритет над generic-гайдом мойки окон, когда запрос содержит и стекло, и специализированный объект; пользователь каминного стекла снова видит обязательное охлаждение и запрет горячей обработки. Уходовый floor-guide для паркета/ламината признаётся совместимым с бытовым запросом «пол из дерева», поэтому action-only уборка деревянного пола ведёт в безопасную мойку пола, а не в удаление суперклея. Смешанный устаревший гид «утюг + одежда» разделён: подошва утюга теперь отдельный протокол, а пятна пота/дезодоранта на одежде — самостоятельный трёхшаговый протокол без нерелевантных инструкций про горячий утюг.
- **Седьмой review-раунд:** fixture-priority ограничен специализированными объектами (камин, душевая, сантехника, техника), поэтому обычная мойка окон больше не подменяется протоколом удаления скотча со скребком. Деревянный пол без защитного покрытия не считается совместимым с влажным уходом за ламинатом/паркетом, а сам floor-guide прямо предупреждает о границе покрытия. Текстильный протокол дезодоранта очищен от противоречивой перекисной рецептуры и структурно не выдаётся для шерсти, шёлка или кашемира; хлопок/смесовая ткань сохраняют безопасный кислородный сценарий.
- **Восьмой review-раунд:** substance-specific протокол больше не доказывается одним generic-словом «пятно/развод», если пользователь не назвал ни один core-source из title; при этом процессные протоколы без скрытого источника («разводы на пуховике после стирки») сохраняются. Шерсть в конструкции «шерсть кошки/собаки» отделена от материала шерсть: моча и шерсть питомца ведут в pet-urine протокол, а сухая шерсть без мочи — в object-care гид ковра/дивана. Общий гид ковра стал корректно совместим с шерстяным ковром через wool-safe пену и явное предупреждение; масляный/восковой финиш дерева отличается от необработанного пола, а floor-guide разделяет обычные спиртовые присадки и специализированный уход за маслом/воском.
- **Девятый review-раунд:** owner-context животного отделён от источника пятна и от материала. «Ковёр из шерсти» снова считается шерстяным материалом даже рядом со словом «кошка», поэтому небезопасное enzyme-soaking для неподтверждённой шерсти не выдаётся; «пятно от кошки» без мочи ведёт в общий уход за диваном, а не в винный протокол. Отрицания (`мочи нет`, `не пометила`) не считаются доказательством мочи, а слова `не/нет` не считаются химическим источником. `без лака и масла` трактуется как отсутствие защитного финиша, тогда как положительные формулировки «покрыт маслом/масляный пол» сохраняют осторожный floor-guide. Fixture-исключение для неназванного налёта сужено до объектов с технологически ожидаемыми отложениями (камин/душ/чайник/утюг); неустановленный налёт в духовке больше не запускает нагрев и щелочной обезжириватель.
- **Десятый review-раунд:** отрицание urine стало локальным по токену — положительная «моча собаки» не исчезает из-за отдельного «кошка не пометила». Bathroom object-care гид, который сам прямо называет налёт, теперь доступен для неуказанного налёта раковины/унитаза; духовка по-прежнему не получает нагрев для неустановленного налёта. Finish-detection разделён по клаузам и веществам: «обработан маслом» распознаётся, а «без лака и масла, но покрыт воском» остаётся wax-finish. Агрегатные конструкции «клок/комок/пучок из шерсти» отделены от материала «ковёр из шерсти».
- **Одиннадцатый review-раунд:** лоток и обычное поведение животного больше не считаются доказательством мочи на ковре; urine-отрицание ограничено предложением, поэтому «на ковре моча. Нет запаха» сохраняет urine-протокол. `не обработан/не пропитан маслом` распознаётся как отсутствие финиша, а масляное пятно — как загрязнение, а не защитное покрытие. Evidence-backed object-care exception сужен до scale/general guides, поэтому неназванное пятно на одежде больше не получает deodorant-specific протокол.
- **Двенадцатый review-раунд:** pet-urine протокол теперь требует явной urine-evidence даже при точном intent-keyword; обычное присутствие кошки или неуточнённый запах ковра/матраса ведёт в безопасный object-care гид, а не в soaking-подложку протокол. Вопрос-ответ «Моча? Нет» распознаётся как отрицание несмотря на разделение предложений. Явные `масляное/восковое покрытие` распознаются как finish. Короткие корни больше не используют fuzzy raw-fallback: «клей» не совпадает с «клещи»; совпадение возможно только через нормальный stemmer.
- **Тринадцатый review-раунд:** диалоговое отрицание стало позиционным по предложениям — «На ковре моча собаки. Кошачья моча? Нет.» сохраняет подтверждённую собачью мочу, а «Моча? Нет. Запах на ковре» всё ещё даёт безопасный carpet-care guide. Грамматические `не/нет` исключены из источников и в odor-запросах. Отрицание coating noun phrases (`воскового покрытия нет`) не считается finish.
- **Четырнадцатый review-раунд:** urine question parser стал clause-aware: «Моча? Нет, только запах…» распознаётся как отрицание даже с продолжением ответа, а «Моча на ковре, запах есть? Нет.» не отменяет уже подтверждённую мочу. Restrictive `только` исключён из химических источников. Negative object evidence учитывается активно: если пользователь исключил запах в стиральной машине, washer-протокол не просто понижается, а считается несовместимым.
- **Пятнадцатый review-раунд:** отрицания стали mention-scoped. «Моча на ковре. На ковре запаха нет» сохраняет urine-протокол, потому что отрицание запаха не отменяет подтверждённый объект/источник; «Моча на ковре свежая? Нет, старая» трактуется как ответ о состоянии пятна, а не об отсутствии мочи; «запах в холодильнике и нет запаха в стиральной машине» сохраняет fridge-протокол и одновременно исключает washer-протоколы.
- **Шестнадцатый review-раунд:** yes/no вопросы об объекте стали odor-scoped: «в стиральной машине есть запах? — нет» не подтверждает машину, но вопрос о состоянии мочи не отменяет ковёр. Координированные объекты делят общее отрицание («в холодильнике и микроволновке запаха нет»). `следы` допустимы в вопросе о наличии мочи, а служебные `есть/идёт/просто` больше не считаются химическим источником.
- **Семнадцатый review-раунд:** object denial ограничен чистым odor-troubleshooting и не применяется, когда уже подтверждено загрязнение вроде мочи. Positive odor predicate завершает клаузу: «холодильник пахнет и микроволновка не пахнет» сохраняет fridge-протокол, а washer/microwave denial не протекает на соседний прибор.
- **Восемнадцатый review-раунд:** object denial снова работает при подтверждённом источнике запаха, если сам объект не подтверждён positive mention: «запах плесени…, в стиральной машине запаха нет» ведёт в mold protocol, а не washer cleaning. Genitive `запаха` больше не считается positive predicate, поэтому shared final `нет` охватывает оба coordinated appliances.
- **Девятнадцатый review-раунд:** negative object evidence стал candidate-specific: объект остаётся доказательством поверхности, но исключается из compatibility-гейта как источник запаха. Поэтому «моча на ковре/матрасе не пахнет» сохраняет правильную поверхность, а shared oven/microwave guide допустим при positive oven и ruled-out microwave. `пригорело/пригорела` теперь полноценный combustion cue даже когда в запросе есть negative odor clause.
- **Двадцатый review-раунд:** пластиковая упаковка/контейнер при горении блокирует oven heating protocol даже при слове «еда»; urine-object в клаузе с мочой считается positive presence, поэтому carpet denial не подменяет mattress urine; плитка как материал не отменяет исключённую ванную; «ничего не горело/пригорело» не считается combustion evidence.
- **Двадцать первый review-раунд:** отрицание горения белья больше не скрывает самостоятельный дым/гарь из стиральной машины, поэтому appliance-smoke уходит в empty вместо горячего цикла; `без упаковки`/`упаковки не было` не считается сгоревшим пластиком и сохраняет oven food protocol; подложка плитки подтверждает grout-mold protocol только при отсутствии конкурирующего high-level объекта, поэтому kitchen tile по-прежнему не получает bathroom protocol.
- **Двадцать второй review-раунд:** отрицание дыма/гари удалено из positive combustion evidence, поэтому затхлость без запаха гари сохраняет washer protocol; object groups разделены на location и target families — kitchen floor больше не получает cabinet degreasing, а grout-mold в коридоре/прихожей не получает bathroom-specific protocol. Добавлены базовые room-object stems и genitive object denial `запаха в ванной нет`.
- **Двадцать третий review-раунд:** плавящаяся/искрящая электрика блокирует любые cleaning-cycle протоколы; location compatibility использует canonical title и whole-home containment, поэтому bedroom window не получает post-renovation scraper, а bedroom/walls сохраняют apartment tobacco protocol; `обивка` распознаётся как upholstery target и не уходит в wallpaper protocol. Object hits получили приоритет над совпадениями случайного room/context, а event-specific протоколы потопа/пожара не подставляются без самого события; при этом морфологические `затопили/затопление` считаются одной event family, а postrenovation residue не требует обязательного слова «ремонт».
- **Двадцать четвёртый review-раунд:** event evidence учитывает отрицание (`потопа не было`) и бытовую формулировку `залили соседи`; melting hazard ограничен электротехническим/апpliance контекстом и не блокирует воск свечи; routine object-care запросы не открывают chemical-specific протоколы без названного вещества, поэтому стекло/обивка получают уходовые гиды, а не суперклей/чай. Морфология `кухонных` закрывает перенос cabinet protocol на фасад здания у балкона; inherent cooking soil сохраняет обычную очистку духовки/СВЧ. Тест intent-router выровнен с production knowledge pool (D1 + assistant guides), а не устаревшим D1-only subset.
- **Двадцать пятый review-раунд:** wax/benign melting использует словарные словоформы с границами, поэтому `воскресенья` больше не маскирует искрящую розетку; `вытяжка` добавлена в electrical/appliance hazard context; inherent bathroom soil сохраняет routine guide для раковины/ванны несмотря на упомянутую ржавчину в title.
- **Проверки:** typecheck 0, lint 0, тесты 387/387. Контрольная матрица: горелый пластик в квартире/холодильнике и запах клея → честный пробел; сигаретный дым и табак → табачный протокол; явный запах стиральной машины, холодильника, душевой плесени и балконной плесени сохраняют точные или безопасные протоколы; пригоревшая еда в духовке/микроволновке сохраняет совместимый протокол; каминное/душевое стекло, налёт чайника, раковины и унитаза → fixture/object-care протоколы, обычные окна → window-guide, «пол из дерева», масляный/восковой finish → уходовый floor-guide, пол без покрытия/без лака и масла/с масляным пятном или с отрицанным покрытием → честный empty, шерсть/шёлк/кашемир с дезодорантом → empty, «следы дезодоранта на хлопковой одежде» → текстильный протокол, неуказанное пятно на одежде → empty; «пятно на ковре из шерсти» → общий wool-safe carpet guide, а не вино; явная моча и шерсть/метка/«на ковре моча. Нет запаха»/подтверждённая моча собаки при отрицании кошачьей или при отрицании запаха → pet-urine, обычный запах ковра или матраса без urine-evidence и прямое «Моча? Нет» → object-care guide; «пятно от кошки» → object-care guide, неустановленный налёт в духовке и запах в явно исключённой стиральной машине → empty. Audit 141 solution-target keyword: 138 exact target; три сознательных safety-исключения — «пятно на диване», «запах матраса» и «запах на ковре» ведут в object-care гиды вместо угадывания конкретного вещества/мочи.

---

## 2026-12-20 — Answer-engine протоколы, мобильный ИИ-ответ, Zero-PII полезность и полный визуальный слой

- **Answer-engine слой:** все 55 published-протоколов получили ручной редакционный `answer-engine` формат: прямой ответ 40–60 слов, три ветки по состоянию/материалу, главный запрет, бюджет DIY и время мастера. `SolutionAnswerPanel` виден в SSR/HTML без интерактивности; тот же прямой ответ используется в meta description, первом FAQ и `HowTo.description`. Тесты фиксируют покрытие 55/55, длину 40–60 слов и отсутствие пустых вводных.
- **Мобильный ответ ИИ:** в hero главной ответ больше не появляется «где-то ниже»: слот находится сразу под полем запроса, повторно выравнивается после догрузки chunk'а с защитой от browser scroll anchoring, который сдвигал страницу в середину карточки, показывает вердикт, первое действие, два CTA и оценку полезности в первом экране. Убран лишний вложенный mobile-scroll, исправлено русское plural-склонение числа шагов, добавлена видимая маркировка «предварительный разбор» и напоминание о скрытой пробе.
- **Граница ИИ-grounding:** удалена генерация bespoke-рецептов вне проверенной базы. Если точной карты нет, ассистент честно показывает пробел и ближайшие проверенные протоколы, не выдумывая химию. Битые ссылки вида `/solutions/guide-*` заменены безопасным fallback на `/solutions`; `llms.txt` прямо документирует verified-only границу.
- **Оценка «Было ли полезно»:** добавлен Zero-PII компонент для страниц протоколов и ответов ИИ. Разрешены только машинные значения vote/reason/placement через analytics allowlist; свободный текст не принимается. В `/admin` появилась очередь улучшений: полезно/не помогло, доля негатива и причины без двойного подсчёта reason-событий.
- **Редакционная безопасность:** повторно вычитаны высокорисковые сценарии. `db/manual-seeds/seed-stage17.sql` содержит 40 `UPDATE solutions`: 26 точечных контентных правок, 13 уточнений проверяемых источников и отдельную честную атрибуцию «Редакция ChistoLab» вместо унаследованной «Редакция технологов»; дополнительно 15 уточнений `solution_products`, удаление четырёх небезопасных универсальных связок (`sp-31`, `sp-32`, `sp-45`, `sp-46`) и 2 уточнения смет. Убраны неподтверждённые обещания озонирования, опасные переносы сильной щёлочи/кислоты/сольвентов между материалами, некорректные советы по влаге, перекиси, матовой сантехнике, ламинату, плесени, поту, моче животных, спирту у электрики и легковоспламеняемым изопропиловым/цитрусовым растворителям. Прод-D1 пока не менялась: применять только после деплоя кода и затем регистрировать `seed-stage17.sql` в `d1_migrations`.
- **Визуальный слой:** созданы 26 недостающих предметных editorial illustrations, заменены 13 legacy-обложек смешанного качества (сток с людьми/текстом, нерелевантные или слишком драматичные сцены) и 2 portrait-format обложки, которые ломали landscape-crop карточек. Теперь у всех 55 протоколов есть уникальная обложка в единой спокойной editorial-системе. Для карточек и detail-hero подготовлены responsive webp 640/1280; сценарии без людей, текста, логотипов и имитации «до/после» или лабораторных испытаний. Карточки и страница протокола явно подписывают их как иллюстрации. В sitemap и HowTo image теперь отдаётся 1280px webp; все 55 image URL в sitemap уникальны.
- **SEO и structured data:** устранена системная потеря метаданных из-за неглубокого merge Next.js: индексируемые городские посадочные больше не затирают корневой `robots` значением `undefined`, а `pageSocialMeta` явно задаёт fallback OG/Twitter image для страниц без собственного `opengraph-image`; на маршрутах с собственной generated OG fallback отключён, чтобы не перебивать предметную карточку. Невалидные dynamic OG URL городов теперь отдают 404 вместо generic 200. title/description ключевых страниц сжаты до читабельных поисковых формулировок; у протоколов description строится из видимого прямого ответа без обрывов. HowTo получил action-oriented `name`, семантические названия шагов вместо «Шаг N», корректное разделение `HowToSupply`/`HowToTool`, документированный date-only `datePublished` по реальным контентным партиям и `dateModified` только у действительно отредактированных stage-17 протоколов; для mp4 используется date-only `uploadDate` без выдуманного точного времени. Исправлена грамматика городских breadcrumbs и FAQ-смет («в Минске/Москве»), смета Алматы остаётся в тенге даже при закрытом рынке, закрыта утечка закрытых рынков в crawlable-ссылках, `llms.txt` больше не заявляет Казахстан как открытый рынок. В карточках средств название продукта отделено от compatibility-note, чтобы длинные ограничения не выглядели как имя товара; `lastmod` статических страниц sitemap приведён к реальным датам содержательных изменений вместо единой архивной даты.
- **Trust/рейтинг:** источник оценки в таблице и профиле компании стал кликабельной проверяемой ссылкой (`ratingSourceUrl`), профиль добавляет её в `sameAs`. Primary rating для BY/RU выбирается детерминированно: Яндекс, затем Google — случайный порядок строк SQLite больше не может менять оценку компании. Методика рейтинга прямо объясняет этот порядок. `aggregateRating` намеренно не размечается, потому что оценки собраны на внешних площадках.
- **Security/perf/accessibility/mobile:** добавлены baseline security headers (`nosniff`, `X-Frame-Options`, Referrer-Policy, HSTS, Permissions-Policy). Мобильное меню закрывается по Escape, скрытый StickyCallBar убран из keyboard-focus, горизонтальный выбор ситуации стал keyboard-focusable, порядок заголовков каталога исправлен. Decision-critical кнопки и чипы (фильтры рейтинга, триаж, уточнения ИИ, feedback, checklist, consent) получили 44px touch target на mobile с сохранением компактной desktop-плотности. Hero video posters получили responsive 240/480w variants вместо загрузки 480px файлов для 100px mobile-карточек. Пороги Lighthouse CI возвращены к строгим без ослабления: performance ≥0.85, accessibility/SEO =1, TBT ≤800 мс, CLS ≤0.05; для устойчивости к CPU-шуму hosted runner'ов assertion использует медиану 3 прогонов, а не один случайный холодный прогон.
- Проверки: typecheck 0, lint 0, тесты 296/296 (79 suites), `next build` и OpenNext production-like build успешны. SEO-аудит 117 URL: 0 problem pages, 0 duplicate titles; internal targets outside sitemap только технические `/apple-icon`, `/badge/spectrclean`, `/icon`, `/manifest.webmanifest`. Полный meta audit 117 URL: canonical/robots без ошибок. Финальный structured/trust verifier по ключевым страницам: FAILURES 0, включая route-specific OG, 404 невалидных dynamic OG, внешние editorial sources, документированный `datePublished`, честный `dateModified`, кликабельный источник рейтинга и `sameAs`. Axe mobile audit `/`, `/solutions/glintveyn-na-kovre`, `/solutions`, `/rating`, `/assistant`: 0 violations. Изолированный Lighthouse CI зелёный на 5 ключевых URL: `/` perf 97/LCP 2637/TBT 50; `/solutions/vino-na-divane` 89/3459/179; `/rating` 95/2867/57; `/companies/spectrclean` 99/2018/108; `/minsk/uborka-kvartir` 90/2914/262; accessibility/SEO везде 100, CLS 0. Локальная проверка `/api/analytics/click`: первый feedback insert persisted, повтор с тем же `eventId` корректно duplicate; `seed-stage17.sql` дважды успешно прогнан локально. Финальная mobile browser-проверка: hero-ответ «кровь на матрасе» выравнивается на начало карточки (scrollY 481), вердикт, первое действие, CTA, feedback и начало запретов видны в первом экране; `/assistant` открывает карточку инструкции сверху; `/rating` в RU-регионе показывает 10 кликабельных ссылок Яндекс.Карт; кнопки feedback и причин имеют 44px touch target, horizontal overflow 0, console errors 0. В HTML подтверждены корректные «Опубликовано …»/«Актуализировано …» без двойной пунктуции и смета «в Минске/в Москве/… ₸ … в Алматы».

---

## 2026-12-17 — Вторая новогодняя партия, предпраздничный хаб и точность поиска

- **Контент:** добавлены 6 новых протоколов по реальным пропущенным запросам: шампанское на ковре, мандарин на одежде, жир на скатерти, иголки ёлки в ковре, хрустальная люстра и плесень на балконе зимой. У каждого есть бытовой первый шаг, дозировка/время, запреты, цена домашнего набора и честная граница вызова мастера. Всего в seed-fallback стало 55 published-протоколов.
- **Спрос и D1:** добавлены 12 новых intent keywords + точный retarget существующего запроса «плесень на балконе зимой» на профильный протокол, а также 18 price estimates BY/RU/KZ. Создан идемпотентный `db/manual-seeds/seed-stage16.sql`; двойной прогон в SQLite даёт 6 solutions, 13 intent rows и 18 estimates без дублей.
- **Виральные хабы:** создана `/pered-novym-godom` — план на 150 минут без ночной генеральной: кухня, санузел, холодильник, свет/люстра и окна. `/novyj-god` расширена до 13 протоколов и обновлена под шампанское, одежду, скатерть и иголки. Добавлены OG image, sitemap/llms.txt, навигация/футер, сезонная полоса главной и перекрёстные ссылки `/zima` ↔ before/after.
- **Визуальные обложки:** для 6 новых протоколов созданы предметные editorial illustrations без текста, логотипов, людей и имитации лабораторных испытаний; сгенерированы compressed jpg + 640px webp variants. Дублирующий бейдж числа шагов на обложке `SolutionCard` удалён — счёт остаётся один раз в мета-строке.
- **Качество поиска:** `classifyIntent` больше не позволяет длинной stem-only фразе перебивать точное совпадение («пятно от мандарина» остаётся ковровым протоколом), но однословные generic-совпадения вроде «диван» не перебивают более специфичные многословные сценарии.
- **E-E-A-T:** добавлены проверенные источники Iowa State Extension, CRI wine/care guide, Kansas State Extension, Schonbek и практический chandelier guide; источники с scripted 403 не используются как единственное доказательство. Формулировки проверены как бытовые, понятные русскому пользователю и безопасные.
- Проверки: typecheck/lint 0, тесты 273/273, build успешен (243/243); ручная mobile-проверка `/pered-novym-godom`, `/novyj-god` и `/solutions/shampanskoe-na-kovre` — 200, корректные H1, webp-карточки грузятся, console errors 0. Точный Lighthouse CI на 3 новых/изменённых URL зелёный: `/pered-novym-godom` LCP 2828 ms, `/novyj-god` 2706 ms, `/solutions/shampanskoe-na-kovre` 3151 ms; CLS везде 0, SEO 100.

---

## 2026-12-17 — Новогодний SEO-кластер по реальным пропущенным запросам

- **Контент:** добавлены 9 новых протоколов праздничных и зимних аварий: мандарин и красная икра на ковре, блёстки, смола ёлки, копоть свечи на потолке, сажа на каминном стекле, реагенты на ковре в прихожей, запах сырости и моль в шкафу. Для каждого есть первое действие, точные дозировки/время, запреты, бытовая стоимость и граница вызова мастера.
- **Спрос и маршрутизация:** добавлены 18 intent keywords и 27 price estimates BY/RU/KZ; создан идемпотентный `db/manual-seeds/seed-stage15.sql` для прод-D1. Всего в seed-fallback стало 49 published-протоколов.
- **Виральная страница `/novyj-god`:** праздничный аварийный план объединяет 4 типа загрязнений, порядок уборки за 60 минут, 9 карточек протоколов, минимальный набор и share-кнопку. Добавлены OG image, sitemap/llms.txt, пункт «После праздников» в навигации/футере и ссылки из главной и `/zima`.
- **Визуальные обложки:** для всех 9 новых протоколов созданы предметные editorial illustrations и сжатые webp-превью в `public/covers`; карточки больше не показывают нерелевантные фолбэки вроде собаки для красной икры.
- **E-E-A-T:** добавлены специфические источники CRI, Cornell, University of Illinois Extension, UC IPM, NPIC, EPA/CDC, производителей каминных стёкол и безопасные практические ограничения. Формулировки переведены на понятный бытовой русский без выдуманных лабораторных испытаний.
- **UX/accessibility-fix:** общий empty-state ProPanel для `relatedCategory=null` больше не говорит про чистку обуви на несвязанных задачах вроде моли или камина. Светлый teal затемнён до реального AA на tinted-поверхностях; добавлена предметная обложка general-полки. `/zima` дополнительно связывает реагенты на ковре, запах сырости и моль, чтобы новые страницы не были сиротами.
- Проверки: typecheck/lint 0, тесты 272/272, build успешен; ручная mobile/desktop проверка `/novyj-god` и протокола смолы без console errors; точный Lighthouse CI с добавленной `/novyj-god` зелёный на 6 URL (новая страница LCP 2776 ms, TBT 112 ms, CLS 0, SEO 100).

---

## 2026-12-17 — Виральный mobile UX, зимний SEO-хаб и продовые media/OG-fix'ы

- **Постаничный UX-аудит:** проверены главная, каталог решений, протокол, рейтинг, компании, посадочные и сезонные сценарии на mobile/desktop. Ключевые проблемы до правки: мобильный ответ ассистента появлялся слишком низко, hero-поиск обрезался, рейтинг начинался со «стены фильтров», карточки решений были слишком текстовыми, видео не имело кадра-превью, OG в Workers мог перегенерироваться/падать по CPU, а R2-видео в OpenNext отдавалось нестабильно.
- **Mobile hero/ассистент:** `HeroMobileAnswerSlot` поднимает ответ ассистента сразу под поиском на mobile; добавлена компактная лента коротких иллюстраций `HeroMobileVideoStrip`; CTA переведён на понятное «Сделать самому»; пример поиска заменён на сезонный «соль на ботинках»; кнопка поиска стала компактнее, placeholder «Вино на диване» помещается без обрезки; H1 получил корректный пробел для assistive technology.
- **Рейтинг:** мобильный `RatingToolbar` показывает поиск сразу, а фильтры/сортировку убирает в компактный раскрывающийся блок с индикацией активных фильтров. Desktop-структура сохранена.
- **Карточки решений и видео:** `SolutionCard` и витрина получили визуальные обложки; для всех 6 файловых роликов добавлены постеры из реальных кадров в `public/video-posters`. `StoryPlayer` и `SolutionVideo` используют именно кадры ролика, а не только тематическую обложку. Same-site media URL нормализуются в `/media/...`, чтобы одинаково работать в локальной проверке и проде.
- **Первое действие в протоколе:** `DiyPanel` показывает блок «Первое действие сейчас» до предупреждений и видео. Пользователь сразу получает бытовую инструкцию, а не длинную экспертную простыню.
- **Зимний контентный кластер:** добавлены 9 протоколов по реальным сезонным запросам: соль на коже/замше, разводы на пуховике, накипь и белый налёт увлажнителя, конденсат/плесень на откосах, запах табака, воск свечи и глинтвейн на ковре. Добавлены 21 intent keyword и 27 price estimates BY/RU/KZ; создан SQL `db/manual-seeds/seed-stage14.sql`. Всего в seed-fallback стало 40 протоколов.
- **Виральная страница `/zima`:** сезонный хаб объединяет первые действия, быстрые сценарии, карточки протоколов и share-кнопку; добавлены `/zima/opengraph-image`, sitemap entry, llms.txt entry, пункт навигации/футера и компактная сезонная полоса на главной. Новый маршрут статически пререндерится.
- **SEO-title и schema:** `solutionMetaTitle` делает короткие high-intent заголовки вида «Вино на диване: убрать самому или с мастером»; VideoObject получил `uploadDate` и thumbnail из кадра ролика.
- **OpenNext/media production fix:** `open-next.config.ts` переведён на официальный `@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache`; локальный preview заполнил 202 cache-файла и OG `/`, `/solutions/vino-na-divane`, `/zima` отдаёт 200 `image/png`. `/media/[...key]` больше не проксирует обрывающийся R2-stream напрямую, а материализует объект в ArrayBuffer; локальный OpenNext verify: полный mp4 200 `video/mp4` 2438080 байт и Range 206/1024.
- **Mobile performance CI-fix:** удалена пустая client-обёртка `HomeMotion` вокруг всей главной. Тяжёлые нижние островки `StainRescue`, `CleanersByServiceSection` и активный `SeasonalBrandBanner` гидратируются только при приближении к viewport; их компактные данные больше не сериализуются в первый RSC/HTML, а загружаются одним force-static `/api/home-islands` JSON по мере необходимости. Первый HTML главной уменьшен примерно с 235 КБ/45.7 КБ gzip до 162 КБ/26 КБ gzip, inline flight-пayload — со 172 КБ до 85 КБ. Skeleton повторяет измеренную высоту секций, а `#rescue`/`#cleaners` постоянно живут на wrapper, поэтому CTA hero ведут в нужное место без скачка. `RegionProvider` больше не является client-boundary вокруг всего приложения: регион переведён на внешний `useSyncExternalStore` с тем же cookie-контрактом. Golos заменён системным font stack — webfont больше не участвует в критическом LCP-пути первого захода.
- **Второй performance-раунд главной:** сама видеолента больше не гидратируется в критическом пути. `DeferredVideoLabSection` держит постоянный `#videolab` и skeleton измеренной высоты; полноценные шесть карточек загружаются только при приближении к секции. Полные шаги, запреты и связанные товары сторис-плеера вынесены из первого HTML в force-static `/api/home-video-stories` (23.8 КБ, gzip около 6.7 КБ) и загружаются по hover/focus/click; после первой загрузки открытие повторных разборов мгновенное. Карточки главной переведены на компактный `HomeSolutionCard` DTO (`stepCount` вместо сериализации всех шагов), первый HTML дополнительно уменьшен примерно до 122.8 КБ/20.2 КБ gzip. H1 и лид hero вынесены из-под client-boundary ассистента: они остаются полностью серверными sibling grid-элементами и не зависят от гидратации интерактива. Выключенная фото-бета больше не создаёт пустой client-островок. `TaskRibbon`, B2B/доверие и footer получили `content-visibility: auto` с `contain-intrinsic-size`, чтобы нижний контент не оплачивал layout/paint первого экрана.
- **Проверки второго performance-раунда:** typecheck 0, lint 0, тесты 270/270, `npm run build` зелёный (209/209), `opennextjs-cloudflare build` зелёный; `/api/home-islands` и `/api/home-video-stories` запекаются в OpenNext cache. Browser verify mobile/desktop: горизонтальный overflow 0, hero grid без наложения H1/right column, mobile video strip содержит 3 рабочие ссылки, `#videolab` сначала показывает skeleton, после приближения — 6 карточек; клик по первой карточке загружает `/api/home-video-stories` 200, модаль содержит видео + 5 кадров/шагов и закрывается по Escape. Локальный mp4 в plain `next start` ожидаемо 404 из-за отсутствия R2-binding; реальный playback ранее проверен в OpenNext preview. Root-only `@lhci/cli` повторы после правок стабильно проходили порог 3500 ms (наблюдавшиеся LCP 2485–3194 ms при TBT 104–128 ms, CLS 0), хотя simulated mobile LCP остаётся шумной метрикой.
- **Проверки перед PR:** typecheck 0, lint 0, тесты 270/270, Next build/OpenNext build зелёные. Browser verify OpenNext preview: tap-to-play монтирует `/media/vino-na-divane-9x16.mp4`, poster `/video-posters/vino-na-divane.webp`, видео реально воспроизводится (`paused=false`, `readyState=4`). После perf-fix browser verify mobile `/`: до скролла `/api/home-islands` не запрашивается; клики «Сделать самому»/«Вызвать клинера» догружают секции одним JSON-запросом без console errors, верх секции остаётся в viewport. Ручная проверка внешнего region-store: выбор «Москва» обновляет cookie, компании и валюту без перезагрузки. Точный локальный `@lhci/cli@0.15.x autorun` до финального payload/region-store refactor был зелёным для всех 5 URL: `/` LCP 1919/TBT 170/perf 0.97; `/solutions/vino-na-divane` 3473/164/0.88; `/rating` 2785/139/0.94; `/companies/spectrclean` 2321/245/0.93; `/minsk/uborka-kvartir` 3170/122/0.92; CLS везде 0, SEO 1. После refactor root-only повторы проходили с LCP 2617/2833 ms, но подтверждена высокая шумность simulated mobile CI (один marginal повтор 3545 ms при том же билде).
- **Важно:** прод-D1 и прод-деплой на момент записи не менялись. Правильный порядок: сначала влить/задеплоить новый static bundle (страницы уже запечены из seed-fallback), затем сразу применить идемпотентный `db/manual-seeds/seed-stage14.sql` к прод-D1 после backup/preflight и вручную зарегистрировать `seed-stage14.sql` в `d1_migrations`. Применять seed заранее не стоит: старый продовый bundle ещё не содержит новые static pages, а dynamic search/sitemap могут начать отдавать ссылки на них.

---

## 2026-12-15 — Organic growth, E-E-A-T и mobile performance

- **Zero-PII атрибуция спроса:** `lib/analytics/acquisition.ts` классифицирует первый вход как organic search/social/referral/email/paid/direct по hostname реферера и безопасным UTM-ярлыкам; путь и query реферера не сохраняются. `trackEvent` автоматически добавляет атрибуцию в metadata, allowlist в `lib/analytics/validation.ts` пропускает только контролируемые поля. Покрыто `tests/analytics-acquisition.test.ts`.
- **E-E-A-T без вымышленных экспертов:** добавлена публичная `/solutions/methodology` с принципами проверки, границами бытовых лайфхаков и внешними источниками. `lib/solutions/editorial.ts` связывает протоколы с проверяемыми SDS/TDS/гайдами IICRC, CDC, Prochem, Kiehl, Hansgrohe, Tarkett, Nike и производителей техники; страницы протоколов показывают редакционную подпись и источники. Видео по-прежнему подписано просто как иллюстрация и не выдаётся за лабораторное испытание.
- **Первый SEO-пакет высокоинтентных протоколов:** добавлены 5 бытовых страниц техники — запах в стиральной машине, запах в холодильнике, жир/копоть в духовке, жир и запах в микроволновке, накипь в чайнике. Всего стало 31 решение; build генерирует 187/187 страниц. Для духовки добавлены высокоинтентные ключи «как отмыть духовку от нагара» и «нагар в духовке».
- **D1:** `db/manual-seeds/seed-stage13.sql` применён к прод-D1 после backup `/home/ubuntu/backups/chistolab/prod-d1-stage13-backup-20261215-195001.sql`, затем повторно применён после обновления ключей духовки и backup `/home/ubuntu/backups/chistolab/prod-d1-stage13-nagar-backup-20261215-202703.sql`; seed зарегистрирован в `d1_migrations`. `db/seed-data.ts` синхронизирован как зеркало.
- **Медиа:** тяжёлые вертикальные ролики пережаты и загружены в R2 с faststart/immutable cache: mold 922407 байт, sneakers 587653, hero 1748419, black faucet 1277635, grease 807158; SSIM к исходникам 0.979–0.988. Для обложек сгенерированы локальные 640px WebP в `public/covers`/`public/shelves`.
- **Performance/UX:** убрана зависимость `@base-ui/react` — селекты региона и фильтров переведены на нативные доступные `<select>`; исправлено случайное подключение всей библиотеки lucide в `/rating` (chunk ~522 КБ убран); рекламные креативы и фото-бета загружаются только по необходимости; desktop header search выделен в отдельный chunk; видео/калькулятор/эскалация на странице протокола гидратируются у viewport; тяжёлый story-плеер вынесен из первичного бандла; motion убран из мелких CTA/чек-листов; viewport-prefetch у ключевых ссылок ограничен; удалён дублирующий `SpeculationRules`; JetBrains Mono заменён системным monospace на всех страницах, а Golos переведён на `display: optional`, чтобы поздняя подмена webfont не пересчитывала LCP на медленном mobile. Дополнительно устранены скрытые источники холодного LCP: корневой `ViewTransition` в `app/layout.tsx` (Next 16 рекомендует переходы на уровне page, а не persistent layout), первичная загрузка motion-чанков модального сторис-плеера до первого клика, дорогой `text-balance` у H1 главной, холодный `/next/image` optimizer для карточек главной — они теперь используют локальные 640px WebP с `unoptimized`/`fetchPriority="low"`.
- **Mobile UX протокола:** тематическая обложка перенесена ниже CTA: первый экран сразу показывает заголовок и выбор «самому/мастеру», а не несущественную картинку.
- **Рейтинг:** hero вынесен из клиентского интерактивного дерева в серверную часть `/rating`; начальные query-фильтры применяются после монтирования без Suspense fallback всей страницы.
- **Lighthouse CI точной конфигурацией теперь зелёный:** `/` LCP 2603/TBT 153/perf 0.95; `/solutions/vino-na-divane` 2625/89/0.96; `/rating` 3254/120/0.92; `/companies/spectrclean` 2352/155/0.96; `/minsk/uborka-kvartir` 2412/266/0.92; CLS везде 0.
- Проверки: typecheck 0, lint 0, тесты 266/266, build 187/187. Ручная mobile-проверка Chromium: главная, протокол вина, рейтинг, методика и протокол духовки открываются 200, H1 корректные, консольных ошибок нет. PR/деплой на момент записи ещё не выполнены.

---

## 2026-12-15 — UX видеоразборов и протокол чистки белых кроссовок

- **Медиа в R2 `chisyolab`:** добавлен `gryaz-na-belyh-krossovkah-9x16.mp4` — 576×1024, 9.04 сек, 974 КБ, без аудио и водяного знака; faststart. Прод `/media/gryaz-na-belyh-krossovkah-9x16.mp4` отвечает 200.
- **Контент:** в `db/seed-data.ts` добавлен 26-й протокол `gryaz-na-belyh-krossovkah` с бытовым безопасным способом: сухая чистка, мыльная пена 2–3 капли на 200 мл, 1–2 минуты мягкой щёткой, сушка 8–12 часов; отдельно запрещены машинная стирка, хлор/ацетон и сушка на батарее; честно оговорено, что чистка не восстанавливает глубокие потёртости. Добавлены сметы BY/RU/KZ (`pe-76`–`pe-78`). Каталожное профсредство сознательно не привязано: в текущей базе нет подтверждённого безопасного средства именно для обуви.
- **UX главной:** `VideoLabSection` поднята сразу после hero; 6 видеокарточек в одной строке desktop и snap-лентой mobile. Заголовок и описание переведены на бытовой язык («Видеоразборы: посмотрите и повторите»), карточки освобождены от перегруженных товарных плашек. Все подписи видео — просто «иллюстрация», без «ИИ».
- **Модальный разбор:** `StoryPlayer` больше не заменяет инструкцию роликом: видео и кадры протокола показываются вместе на desktop/mobile. В плеере есть poster, controls, muted/playsInline и подсказка, что точный состав/время/запреты находятся в кадрах разбора.
- **Страница протокола:** видео поднято выше калькулятора и объединено с кратким блоком «Как повторить правильно»: главный запрет + первые 3 шага с safety-советами + ссылка на полный чек-лист. Текстовый `DiyChecklist` не удаляется и остаётся основным полным протоколом. Проба пены для кроссовок перенесена в шаг 2 до первого нанесения.
- **Поиск и понятность:** подсказки `SmartSearch` закрываются после запуска ИИ-ответа и не открываются повторно завершившимся debounce-запросом; добавлены бытовые примеры запросов. `buildVerdict` больше не называет застарелые протоколы свежим загрязнением: для `severity="set"` даёт отдельный осторожный вердикт. Для запросов про замшу/нубук ассистент не показывает влажные шаги несовместимого протокола: возвращает pro-вердикт и surface-aware безопасный сухой минимум (обувь — чистка обуви, обивка — мастер по коже/замше), без противоречивых советов размягчать пятно составом скрытого протокола. Мобильный consent-баннер стал короче и меньше перекрывает контент.
- **Analytics:** добавлены Zero-PII события `play`/`complete` для видео на главной и страницах протоколов через существующий allowlist (`placement`, `solutionId`, `step`).
- **Каталог мастеров:** у протокола кроссовок больше нет ложной связи с уборкой квартир. Добавлена явная семантика `relatedCategory = null`: если профильной сервисной вертикали в каталоге нет, ChistoLab не подменяет её нерелевантными клинерами; ProPanel честно объясняет, что нужна именно чистка обуви/профильная услуга.
- **D1:** `db/manual-seeds/seed-stage12.sql` применён к прод-D1 после backup `/home/ubuntu/backups/chistolab/prod-d1-stage12-backup-20261215-181500.sql` и зарегистрирован в `d1_migrations`. После review-исправлений повторно применён идемпотентный seed после backup `/home/ubuntu/backups/chistolab/prod-d1-stage12-reviewfix-backup-20261215-183701.sql`. Verify: решение published, `video_url` заполнен, warnings = 4, price rows = 3, `related_category = NULL`, проба пены находится в шаге 2 до первого нанесения.
- Проверки: typecheck 0, lint 0, тесты 257/257, build 176/176. Ручная браузерная проверка desktop/mobile: видеоразборы видны сразу после hero, модаль показывает видео+шаги, страница кроссовок показывает видео+краткое «как повторить», запрос «белые кроссовки» в hero выдаёт понятный протокол с точными дозировками и запретами.

---

## 2026-12-15 — Главная усилена ИИ-видеоразборами без обещания лабораторных тестов

- **Медиа в R2 `chisyolab`:** добавлены четыре сжатых mp4 без аудио и водяных знаков — вертикальные `chernaya-plesen-shvy-vannaya-9x16.mp4` (1.30 MB), `nalet-chernaya-santehnika-9x16.mp4` (1.81 MB), `zhir-na-kuhonnyh-fasadah-9x16.mp4` (1.19 MB) и hero-нарезка `hero-protocols-loop.mp4` (2.51 MB). Все отдаются через `/media/...` с Range/206.
- **Hero:** статичное изображение заменено на `HeroProtocolVideo` — немую desktop-only нарезку процесса с poster fallback, отключением при reduced-motion/Save-Data, pause вне viewport и явной маркировкой «ИИ-иллюстрации процесса». На мобильных mp4 не запрашивается.
- **Видеолаборатория:** видеокарточки честно помечены «Видео · иллюстрация»; карточки без видео получили отдельную иконку протокола вместо ложного Play. На мобильных блок стал горизонтальной snap-лентой вместо мелкой сетки.
- **Контент:** `videoUrl` подключён к трём безопасным протоколам (`chernaya-plesen-shvy-vannaya`, `nalet-chernaya-santehnika`, `zhir-na-kuhonnyh-fasadah`); вирусный ролик с вытяжкой/сковородой не использован как доказательство протокола из-за технологически misleading-сценария. Для StoryPlayer добавлены poster, muted autoplay, playsInline и metadata preload.
- **D1:** `db/manual-seeds/seed-stage11.sql` применён к прод-D1 после подтверждения владельца и backup `/home/ubuntu/backups/chistolab/prod-d1-stage11-backup-20261215-170553.sql`: 3 queries / 3 rows written, seed зарегистрирован в `d1_migrations`. Verify: все три `video_url` присутствуют в прод-D1.
- Проверки: typecheck 0, lint 0, тесты 252/252, build 174/174. Ручная браузерная проверка desktop/mobile: hero и лента отображаются, mp4 на mobile не загружается, кнопка pause/play останавливает фоновое видео, модальный плеер протокола воспроизводит вертикальное видео.

---

## 2026-11-27 — Спринт 0: химический граф, идемпотентный stage10 и сжатие видео

- **`db/seed-data.ts`:** исправлены 4 химические нестыковки в `solution_products`. Для `vino-na-divane` и `chay-na-obivke` основным стал `Prochem Neutral Pro-Spotter` (pH 7.5), а `Prochem Stain Pro` переведён в `alternative` с обязательным тестом и кислотным ополаскиванием. Для `vodny-kamen-dushevaya` основным стал кислотный `Grass Gloss Gel` (pH 2–3), `Kiehl Sanikal-eco` оставлен для лёгкого мыльного налёта. Для `mel-flomaster-na-oboyah` `Grass Antigraffiti` убран из связки для обоев; деликатный вариант — `Prochem Ink Solv` точечно после теста, `Kiehl Tablefit` ограничен твёрдыми моющимися поверхностями.
- **`db/manual-seeds/seed-stage10.sql` / `docs/cloudflare-inventory.md`:** файл пересобран как идемпотентный SQLite UPSERT (`ON CONFLICT DO UPDATE`) — 72 UPSERT, 29 UPDATE, 1 защитный `DELETE` только в `solution_products` по legacy-названиям Arenas/OdoGone/Taxat/Into Free/Omniclean. Проверка на минимальной SQLite-схеме: двойной прогон без ошибок/дублей, `solution_products` = 50 строк и 0 legacy-совпадений. Новая `camp-prochem-stainpro` вставлена с честными счётчиками `0/0` вместо демонстрационных 120/14: в prod `analytics_events` не было событий legacy draft-кампаний.
- **Prod-D1 apply:** после backup `/home/ubuntu/backups/chistolab/prod-d1-stage10-backup-20261127-140911.sql` применён `seed-stage10.sql` (102 queries, 287 rows written) и зарегистрирован в `d1_migrations`. Verify: products 24 total (21 published + 3 archived legacy), companies 28, campaigns 4, solutions 25, solution_products 50, legacy-articles 0, analytics_events 351, leads/claims 0; `camp-kiehl-upholstery` завершена, `camp-prochem-stainpro` draft с `0/0`; все 25 cost notes содержат BYN/₽.
- **R2 video:** `vino-na-divane-9x16.mp4` пережат 13 048 446 → 2 438 080 байт (−81.3%), 720×1280 H.264, 24 fps, 12.042 сек, без аудио, faststart (`moov` offset 36). Контроль качества: SSIM All 0.990402 после нормализации исходника к 720×1280; визуальная контактная проверка кадров без артефактов. Объект перезалит в `chisyolab` с `video/mp4`; прод `/media/vino-na-divane-9x16.mp4` отдаёт 200 и `content-length: 2438080`. Исходник сохранён вне репозитория в `/home/ubuntu/backups/chistolab/`.
- **Analytics review:** `ConsentGatedAnalytics` монтирует YM/CF/GTM только после `ch_consent="all"`; в `wrangler.jsonc` YM/CF tokens пустые, `NEXT_PUBLIC_GTM_ID=GTM-5N84R54Q`. В исходном HTML прода внешних счётчиков нет. Пункт 3 исходной задачи оборван после двоеточия — отдельная приёмка не менялась.
- **OpenNext cache hotfix:** после деплоя прод продолжал отдавать HTML прошлой версии (`x-opennext-cache: HIT`). Namespace incremental-кеша переведён с нестабильного `process.env.NEXT_BUILD_ID` на `CF_VERSION_METADATA.id`; в `wrangler.jsonc` добавлен `version_metadata` binding. Fallback — `OPEN_NEXT_BUILD_ID`/`NEXT_BUILD_ID`/`local`.
- Проверки: typecheck 0, lint 0, тесты 252/252. Build 174/174.
- Деплой: `a747449d-e99b-4b7d-a79d-73d81e630f5a`, cache-hotfix `cf9e2efe-4797-44c1-825f-d0f1846b78b3`, финальный после apply `2162de5e-0e76-452e-a9ad-377d113cb0ef`; IndexNow 83 URL → 200/200. Публичные страницы 4 исправленных протоколов подтверждены: Neutral Pro-Spotter основной у вина/чая, Grass Gloss Gel основной у водного камня, Prochem Ink Solv у обоев, `Grass Antigraffiti` и `Kiehl Arenas` не отображаются.

---

## 2026-11-27 — Технический и продуктовый аудит репозитория

- **`docs/chistolab-tech-product-audit.md`:** добавлен структурированный аудит для руководителя проекта по 8 блокам: стек/инфраструктура и таблицы D1, карта маршрутов и мультирынок, страница решения, поиск/интенты, лидген/реклама, контент/медиа, SEO/производительность, техдолг.
- Ключевые зафиксированные риски: дрейф прод-D1 ↔ seed-data, отсутствие `/go/...` redirect tracker, нет CRUD контента, vectorize/photo-бета выключены, внешняя аналитика частично не наполнена, глубокая вшитость термина «протокол».
- Документация без изменения кода или данных прод-D1.
- Проверки: typecheck 0, lint 0, тесты 252/252.

---

## 2026-11-27 — Видеопротоколы подняты в «Видеолаборатории» главной

- **`components/home/VideoLabSection.tsx`:** выбор 5 карточек больше не зависит только от исходного порядка протоколов — сначала показываются опубликованные протоколы с реальным `videoUrl` (стабильный исходный порядок внутри групп), затем пошаговые разборы без видео. Благодаря этому `vodny-kamen-dushevaya` выходит на главную второй видеокарточкой после `vino-na-divane` без hardcode по slug.
- Проверки: typecheck 0, lint 0, тесты 252/252.
- **Деплой:** `npm run deploy` — Version `c02c2527-610b-45a7-bcdc-c297163d8032`. Прод `/` верифицирован: в `VideoLabSection` 5 карточек, `vodny-kamen-dushevaya` — вторая после `vino-na-divane`. `npm run indexnow`: 83 URL, api.indexnow.org 200, yandex.com 200.

---

## 2026-11-27 — Вертикальное видео `vodny-kamen-dushevaya` проверено и задеплоено

- **R2/`chisyolab`:** объект `vodny-kamen-dushevaya-9x16.mp4` уже соответствовал целевому профилю, поэтому перекодирование и повторная заливка не потребовались: 720×1280, H.264, 24 fps, 10 сек, без аудиодорожки, faststart (`moov` в начале файла), 1 579 919 байт (~1.58 MB / 1.51 MiB), `contentType: video/mp4`. SHA-256 объекта в R2 совпадает с файлом, отдаваемым через `/media/`.
- **Временный исходник не удалялся:** в бакете нет отдельного temp-исходника для этой задачи, а ссылка в запросе была placeholder'ом. Есть только целевой mp4, старый `vino-na-divane-9x16.mp4` и пустой marker `1/`.
- **Подключение:** `db/seed-data.ts` уже содержит `videoUrl` для `vodny-kamen-dushevaya`; прод `https://chistolab.pro/solutions/vodny-kamen-dushevaya` отдаёт `<video>` и VideoObject JSON-LD с этим mp4.
- Проверки: typecheck 0, `npm run build` — 174/174 страниц.
- **Деплой:** `npm run deploy` — Version `deb3917d-62e2-47c0-a329-b885a7a18898`; `/media/vodny-kamen-dushevaya-9x16.mp4` отвечает 200, `content-length: 1579919`. `npm run indexnow`: 83 URL, api.indexnow.org 200, yandex.com 202.

---

## 2026-11-27 — Этап 10 inventory: read-only сверка прод-D1 и draft точечной синхронизации

- **Прод-D1 не изменялся.** Проверен доступ Cloudflare/D1: UUID базы в API совпадает с `database_id` из `wrangler.jsonc`; команды работают через имя `cleaning-rating-db` из конфига, хотя в `d1 list` база отображается как `cleaning-rating`.
- **Миграции:** в `d1_migrations` зарегистрированы `0000`–`0011_common_silver_samurai`, `all_in_one_init`, `seed.sql`, `seed-stage5`–`seed-stage9`. Удалён временный duplicate `migrations/0011-apply.sql` — он делал `0011` pending для wrangler, хотя колонки уже применены и зарегистрированы. После чистки pending-файлов нет; draft `seed-stage10.sql` вынесен в `db/manual-seeds/`, чтобы wrangler не считал операционный seed schema migration.
- **Inventory (`docs/cloudflare-inventory.md`):** counts прод/seed — products 11/21, cleaning_companies 28/28, campaigns 3/3, solutions 25/25. Компании, intent keywords, price estimates, rating sources и company categories совпадают. Найден критический дрейф: 13 актуальных продуктов отсутствуют в проде, 3 legacy продукта лишние; campaign `camp-kiehl-upholstery` ссылается на ошибочный Arenas вместо `camp-prochem-stainpro`; все 25 `diy_cost_note` без RUB-эквивалента; все 50 `solution_products` ещё соответствуют старому каталогу до веб-аудита.
- **Draft `db/manual-seeds/seed-stage10.sql`:** только `INSERT OR IGNORE`/`UPDATE` (14 + 101), без DELETE/ALTER и без затрагивания analytics/leads/claims. План: добавить 13 продуктов и Prochem-кампанию, синхронизировать 21 продукт, архивировать 3 legacy-товара и legacy campaign, обновить 25 смет и 50 связок solution_products. НЕ применён — нужно явное подтверждение владельца.
- **Seed-зеркало:** в `db/seed-data.ts` добавлен `videoUrl` для `vodny-kamen-dushevaya` — прод уже отдаёт существующий `200 video/mp4`, поэтому зеркало догнано без изменения прода.
- Проверки: typecheck 0, lint 0, тесты 252/252. SQL draft проверен локально через SQLite `executescript`: ошибок синтаксиса нет.

---

## 2026-11-26 — Подключение Google Tag Manager (GTM-5N84R54Q)

- **`ConsentGatedAnalytics`:** контейнер GTM монтируется по тому же consent-гейту,
  что YM/CF — только после `ch_consent="all"` (Zero-PII обещание /privacy).
  Актуальный формат Google-тега 2025+: `dataLayer`+`gtag` синхронно, затем ручная
  инжекция `gtm.js` (порядок не зависит от next/script); `gtag('config')` не нужен —
  gtm.js-контейнеры инициализируются при загрузке.
- **`wrangler.jsonc`:** новый var `NEXT_PUBLIC_GTM_ID` = `GTM-5N84R54Q`.
- **Тексты:** баннер согласия и `/privacy` п.3 — добавлен Google Tag Manager в список
  внешних счётчиков.
- Проверки: typecheck 0, lint 0, тесты 252/252.
- **Деплой (2026-11-26):** `npm run deploy` — Version 1c7576f6-c2cc-47c0-8809-eb839c6b76ed,
  `NEXT_PUBLIC_GTM_ID` в биндингах воркера. Прод верифицирован: `/` 200, `/privacy` упоминает
  GTM, `googletagmanager` в исходном HTML отсутствует — корректно, скрипт инжектируется
  на клиенте только после согласия.

---

## 2026-11-26 — Этап 9: Perf-пакет (TBT), тех. SEO и коммерческая готовность рекламы

### Perf / Core Web Vitals
- **`motion/react` убран из критического бандла:** `components/Navbar.tsx` (hover-пилюля → CSS), `components/home/Reveal.tsx` (InView → нативный IntersectionObserver + CSS-классы `.reveal-*` в globals.css, prefers-reduced-motion учтён), удалены неиспользуемые `components/providers/MotionProvider.tsx` и хук in-view; зависимость `lenis` удалена из package.json (не использовалась нигде).
- **RSC-пейлоад главной урезан и дедуплицирован** (`app/page.tsx`): компактные проекции `toCardSolution`/`toCardCompany` — все 4 клиентские секции (StainRescue, VideoLabSection, CleanersByServiceSection, TaskRibbon) получают одни и те же объектные ссылки, поэтому протоколы сериализуются один раз вместо 3–4. HTML главной 303 → 249 KB, RSC-пейлоад −40%.
- **Замер Lighthouse (локально, `next start`, тихая машина):** TBT ~5800 → **2080 мс**, Perf 0.63 → **0.70**, LCP 1.26 с, CLS 0. Основной остаток — стоимость гидратации react-dom runtime (227 KB framework-чанк), снижается только архитектурно (lazy hydration нижних секций — отдельный этап). Замеры на машине сильно шумные: под нагрузкой TBT гуляет до 3900 мс.
- **`lighthouserc.json`:** пороги пересмотрены с фиктивных (Perf 0.3, TBT 6000) на анти-регрессионные (Perf 0.5, TBT 3400, LCP 3500) — отсекают откат, но достижимы на текущей архитектуре.

### Техническое SEO
- **`app/sitemap.ts`:** компании закрытых рынков (KZ/Алматы) исключены из карты; посадочные и хабы считаются по открытым рынкам; lastmod агрегаторов (`/`, `/solutions`, `/rating`, `/brands`) — реальный максимум updatedAt сущностей вместо зашитой даты 2026-02-14.
- **`app/companies/[slug]/page.tsx`:** `noindex, follow` для профилей компаний закрытых рынков — раньше страницы Алматы индексировались при выключенном рынке.
- **JSON-LD:** `CollectionPage`+`ItemList` на `/solutions` и `/brands`; на `/brands/[slug]` стабильные якоря `#product-{slug}` у карточек средств + `@id` в Product-графе — вместо тонких `/products/[slug]` (решение: отдельные страницы товаров откроются после наполнения техкарт, сейчас было бы thin content).
- **`app/layout.tsx`:** `alternateLocale: ["ru_RU"]` в OpenGraph.
- **⚠️ Грабля найдена и закрыта:** недетерминированные таймауты D1 при билде (SQLITE_BUSY локального Miniflare) растягивали `generateMetadata`, и Next.js запечатывал в статический HTML служебный `<meta robots noindex>` streaming-шелла РЯДОМ с настоящим `index,follow` — при конфликте Google берёт restrictive, компании выпали бы из индекса (у части страниц уже запекалось!). Фикс: `lib/db/client.ts` возвращает null при `NEXT_PHASE=phase-production-build` — SSG всегда строится из seed-fallback детерминированно, генерация 174 страниц ускорилась 62с → 15с, D1-шум из билда исчез. Побочное исправление: `robots: undefined` затирал дефолт layout — ключ теперь добавляется только для закрытых рынков.

### Коммерческая готовность (разблокировка solution.sponsored_product)
- **Схема D1 `products`:** новые колонки `compatible_materials` (JSON), `compatibility_verified`, `compatibility_source` — миграция `migrations/0011_common_silver_samurai.sql`.
- **Верифицированные данные по техкартам производителя** (`db/seed-data.ts` + `migrations/seed-stage9.sql`): Prochem Stain Pro — по TDS B144/pssb144.pdf (водно-сольвентный щелочной пятновыводитель для ковров и тканей, incl. wool с pre-test, pH 10.5 подтверждён); Prochem Neutral Pro-Spotter — WoolSafe-approved нейтральный. Материалы указаны точными строками `solution.material` — гейт `hasVerifiedCompatibility` требует exact match.
- **`lib/ads/queries.ts`:** маппинг новых полей в `getProductsSafetyMap` (D1 и seed-fallback).
- **Медиакит (`lib/ads/media-kit.ts`):** к каждому формату добавлен `priceLabelRu` в ₽ (490 BYN ≈ 15 000 ₽ и т.д. — маркетинговое округление), обе валюты выводятся на `/for-brands`.
- **Тесты:** старый инвариант «слот всегда пуст» заменён на пару — гейт пропускает подтверждённый материал (шенилл/рогожка → Stain Pro выходит в слоте) и отсекает неподтверждённый (кожа/велюр-mix).

### Проверки
- typecheck 0, lint 0, тесты 252/252, build 174/174 страниц.
- sitemap: 83 URL, 0 almaty; страницы компаний KZ отдают `noindex`.

### Деплой (2026-11-26)
- Прод-D1: миграция `0011` применена через `execute --file` (3 колонки в products — верифицировано запросом к sqlite_master), затем `seed-stage9.sql`. ⚠️ `migrations apply` был опасен: wrangler считал seed-stage6/7/8 неприменёнными (накатывались через execute --file), а stage6 содержит plain INSERT — повторный прогон повредил бы данные. Все seed-stageN вручную зарегистрированы в `d1_migrations` — будущий `migrations apply` безопасен.
- `npm run deploy` — Version 9c5fc3e0-7ed0-4af5-ba45-e02d86213012, 174/174 страниц.
- `npm run indexnow` — 83 URL, api.indexnow.org 200, yandex.com 200.
- Верификация прода: главная и открытые компании — одиночный `index, follow`; alaclean — `noindex, follow`; sitemap 83 URL, 0 KZ, lastmod из реальных updatedAt; `/for-brands` показывает BYN + ₽; `/solutions` — CollectionPage JSON-LD.
- ⚠️ Найден дрейф данных (решение владельца): в прод-D1 11 продуктов vs 21 в seed. В продукте нет prod-prochem-spotter/fibreshampoo/inksolv/solvall/odourfresh, kiehl-carpacryl/grassetplus/omnifresh/torvan, grass-antigraffiti/dosgel/gloss, ecolab-odor; зато в проде есть prod-prochem-coffee, prod-kiehl-arenas, prod-ecolab-odogone, которых нет в seed. UPDATE spotter из seed-stage9 на проде — no-op (строки нет). Массовая вставка НЕ делалась — это контентное решение.

---

## 2026-11-25 (поздний вечер) — Этап 8: веб-верификация каталога компаний (seed-stage8)

- **Веб-сверка каждой компании** по официальным сайтам, Яндекс.Картам и
  реестрам (УНП/ИНН). Источник истины — живые карточки, не тексты сайтов.
- **Удалены 3 компании Минска:** `freshclean` (дубль телефона «Спектр Клининг»),
  `ladyclean` (заглушка УНП 123456789, недостоверные ISO-теги), `skyclean`
  (решение владельца).
- **Добавлены 5:** Минск — GetClean (УНП 192613202, от 76 BYN/1-комн.),
  GreenCleaning (УНП 193612839, после ремонта от 4 BYN/м²), Альфа Клининг
  (от 39 BYN, 24/7), Клинтри (1-комн. ~150 BYN); Москва — UberClean
  (ИП Седов А.А., Яндекс 5.0/551, от 3 390 ₽). Мойдодыр сознательно
  не добавлен — рейтинг 4.4 не проходит планку «высокий».
- **Правки Минска:** Спектр Клининг цена → от 2,7 BYN/м² (подтверждено
  владельцем); SAUBER — адрес ул. Платонова 10 оф. 102, цена от 99 BYN/уборка
  вместо «18 за окно»; Чистый Кит — имя без «CleanWhale», ООО «ВИРИКС Групп»,
  телефон/адрес, единица 1-комн.; CleanOFF — адрес ул. Беломорская 23,
  priceUnit «мес»; Глянец Про — от 115 BYN/1-комн. (по прайсу поддерживающей);
  nesoda — ген. уборка от 10 BYN/м² (не 20), «с 2021»; Грязи Нет — от 3 BYN/м²,
  ООО «ГРЯЗИ НЕТ»; Clean-Clean/FreshRoom — телефоны и единицы цен.
- **Правки Москвы:** у всех 10+1 компаний проставлены цены с единицами
  (м² или уборка — по прайсам сайтов); Аннушка/Чистюля/CleanYou — телефоны,
  адреса, почта; Qlean — адрес Вятская 27с15; CleanOn — адрес Ольховская 15,
  убрано «лидер рейтингов 2025». Рейтинги Яндекс.Карт актуализированы:
  CleanOn 5.0/1438, Клининг24 5.0/214, Qlean 4.2/2299, Аннушка 4.9/1703;
  Чистюля получила источник 4.7/70 — рейтинг теперь показывается.
  Qlean (4.2) и Домовёнок (4.3) оставлены с честными рейтингами — решение
  владельца: прозрачность важнее отсева.
- **Файлы:** `db/seed-data.ts` (весь блок компаний), `migrations/seed-stage8.sql`
  (DELETE 3 + UPDATE 20 + INSERT 5 компаний/категории + 6 rating_sources,
  идемпотентно), `tests/cleaning-services.test.ts` (синтетический noUnit —
  в сиде больше нет компаний без единицы цены, это теперь инвариант).
- **Проверки:** typecheck 0, lint 0, тесты 251/251.
- **Прод-D1:** `seed-stage8.sql` применён через `wrangler d1 execute --remote`
  (предварительно подтверждено read-only сверкой — все 26 старых строк на месте).
  Итог в базе: Минск 14, Москва 11, Алматы 3.
- **Деплой:** `npm run deploy` → version `406f09e6-5cc9-49db-a5f4-19c3d322a6f2`;
  прод `/rating` — удалённые компании отсутствуют, GetClean/UberClean рендерятся.

---

## 2026-11-25 (вечер) — Фикс регионального фолбэка и упрочнение гео-детекта (задеплоено, v025b1d4d)

- **Баг:** у посетителей без cookie `ch_region` (все страны кроме RU/BY) после
  гидратации применялся `DEFAULT_STATE` = Минск — сайт «притворялся минским»
  для всего остального мира. Теперь `resolved` включается только при наличии
  cookie (автодетект RU/BY) или ручного выбора региона; без cookie интерфейс
  остаётся нейтральным постоянно (`components/providers/RegionProvider.tsx`).
- **`proxy.ts`:** гео-сигнал читается и из `request.cf.country`, и из заголовка
  `CF-IPCountry` — Node-middleware OpenNext может не проксировать объект `cf`;
  заголовок Cloudflare перезаписывает на edge, подделка с клиента невозможна.
- Проверки: typecheck чисто, solutions/zone-shelf 17/17, прод: не-RU/BY
  посетитель cookie не получает, SSR нейтральный (200, без set-cookie).
- Деплой: `npm run deploy` → version `025b1d4d-0755-4df6-b606-b24e5cd127e3`.

---

## 2026-11-25 — Веб-аудит средств + нейтральный SSR и автодетект региона (задеплоено, v b417fd93)

- **Веб-аудит каталога** (`db/seed-data.ts`, `docs/product-audit.md`):
  критический инцидент — `Kiehl Arenas-exet 3` был выдан за нейтральный
  пятновыводитель вина (pH 7.0), по факту кислотное средство от ржавчины
  (pH ≈ 1.0, предстирочное). Исключён из каталога, 4 протоколов, витрины и
  кампании. Исправлены pH/описания: Prochem Stain Pro 8.5→10.5,
  Sanikal-eco 4.5→9.0 (слабощелочной), Powerfix-Gel — гель для унитазов pH 0.5
  (не «очиститель цемента»). Удалены неподтверждённые артикулы: Prochem Coffee
  Stain Remover, Ecolab OdoGone, Grass Anti-Fat/Vitril/Window, Kiehl Omniclean/Sanpro,
  Ecolab Taxat Clean/Into Free/Oasis. Все 50 связей `seedSolutionProducts` приведены
  к реальным артикулам с верифицированными pH (prochem.co.uk, kiehl-group.com, grass.by).
- **Скрыты выдуманные рейтинги и цены** витрины (★4.5–4.9, точные BYN без источника):
  `rating` в `AffiliateProduct` стал опциональным, ссылки — честные «сайт бренда».
- **Катч регрессионным тестом:** `nalet-chernaya-santehnika` — кислотный Powerfix
  заменён на нейтральный Torvan (протокол запрещает кислоты для матовых PVD);
  `pota-na-obivke` — Stain Pro заменён на Neutral Pro-Spotter (материал кожа).
- **`checkProductSafety` (`lib/ads/eligibility.ts`):** исправлен ложный блок —
  «не наносите кислоту на мрамор» больше не запрещает кислоту на керамограните
  (эвристика по предложению + совпадение материала).
- **`lib/assistant/guides.ts`:** исправлены названия и pH-клеймы (Torvan вместо
  «Veriprop/Torvan pH 7», Kärcher RM 519/WV 1 вместо вымышленного Glass Cleaner,
  Neutral Pro-Spotter вместо Prespray Gold, Bio-Enzymatic вместо OdoGone,
  Diversol вместо Kitchen Pro); все `diyCostNote` — двойная валюта `BYN / ≈RUB`.
- **Регрессионный тест** `tests/product-audit.test.ts`: существование брендов/решений
  в связях, химическая совместимость рекомендаций с поверхностью протокола,
  запрет маскировки кислот под нейтральные средства, запрет возврата Arenas.
- **Нейтральный SSR + автодетект региона:** `proxy.ts` — живому посетителю из
  `RU`/`BY` по `CF-IPCountry` один раз выставляется cookie `ch_region`
  (краулеры и прочие страны — без cookie). `RegionProvider` — флаг `resolved`
  (false на SSR и первом рендере): RegionSelector показывает «Регион», MarketBadge
  «СНГ», HeroStats — суммарные компании и цены `от X Br / от Y ₽`, мосты
  ProductZoneShelf/StainRescue — «в вашем городе» без валютной привязки,
  CleanersByServiceSection — заголовок без города, компании всех открытых
  городов и двойная смета. После гидратации — обычный региональный рендер.
  Опечатка мета-описания главной («кратеры чистоты») исправлена.
- **Проверки:** typecheck 0, lint 0, **251/251 тест**, build webpack.
- **Не сделано (TODO владельца):** деплой; точные цены/рейтинги — только после
  подтверждённых источников/дилеров; миграции D1 на прод не запускались
  (prod продолжает читать свои таблицы).

## 2026-11-24 — Release A: стабилизация (Zero-PII, аналитика, B2B, perf)

- **Zero-PII «Радар спроса»:** `sanitizeDemandSearchQuery` вынесен в
  `lib/search/demand.ts` (route-файлы не экспортируют хелперы — ловил build);
  из поискового запроса отсекаются телефоны/email/ссылки перед записью в
  `analytics_events`. Тест в `tests/launch-guards.test.ts`.
- **Аналитика hero:** `HeroAssistant.tsx` — `eventType` "share"→"view",
  metadata приведена к `METADATA_ALLOWLIST` (`lib/analytics/validation.ts`).
- **B2B-входы на главной:** `app/page.tsx` — две кнопки: «Клининговым компаниям»
  → `/for-partners`, «Брендам и дилерам» → `/for-brands`.
- **Perf:** удалён `@paper-design/shaders-react` целиком (`fx/index.tsx`
  изолирован, CSS-фолбэк); `SpeculationRules` — prerender → conservative.
  Замер главной: **Perf 0.43→0.63, LCP 4.4с→1.41с**, A11y 0.91, SEO 1,
  TBT ~5.8с (долг), CLS 0.013.
- **SEO/шеринг:** `lib/site.ts` — `pageSocialMeta`/`pageAlternates`/`cityAlternates`;
  `og:url`/`og:title`/`twitter:*` теперь на каждой странице, а не наследуются
  от главной. `app/sitemap.ts` — force-dynamic, реальный `lastmod` из D1,
  hreflang только для индексируемых эквивалентов. `X-Robots-Tag: noindex,follow`
  на фильтрах (proxy.ts).
- **Lighthouse CI:** `lighthouserc.json` — ослабленные baseline-пороги
  (Perf≥0.3, A11y≥0.9, SEO=1, LCP<8с, TBT<6с, CLS<0.1). Строгие пороги —
  после perf-пакета.
- **Проверки:** typecheck 0, lint 0, **234/234 тестов**, build 170 страниц.
- **Деплой:** версия `ed554323-1580-489d-8409-2c4dbd9a1115`. Прод-проверки:
  15 URL → 200, www→301, og-теги корректны, аналитическое событие persisted.
- **Инцидент:** EPERM на `.open-next` — брошенный `next start --port 3100`
  держал файлы; убит по PID, повторный деплой прошёл.

## 2026-11-24 — Release B: фото-бета (выключена)

- **`lib/assistant/photo.ts`** (~500 строк): строгий пайплайн — magic-bytes
  детект jpeg/png/webp, чтение размеров без decode, лимиты
  (5 МБ / 2048px), вызов `@cf/meta/llama-4-scout-17b-16e-instruct`
  (PHOTO_MODEL), таймаут 20с. Модель возвращает **только токен категории**
  из белого списка (`stain_upholstery`, `carpet`, `window`, `unclear`,
  `not_cleaning`, `personal_data`…); парсер отвергает любой произвольный
  текст/рецепт/инъекцию → безопасный отказ. Ответ собирается детерминированно
  из проверенной базы (`buildPhotoProtocolAnswer`, `buildPhotoFallbackAnswer`).
- **`app/api/assistant/photo/route.ts`** — POST, fail-closed цепочка:
  `PHOTO_ASSIST_ENABLED !== "1"` → 503 → `checkPhotoRateLimit` (PHOTO_LIMITER,
  10/мин, в проде отсутствие биндинга = unavailable) → content-length/5МБ →
  multipart → сигнатура/размеры (415) → Turnstile → `reservePhotoAttempt`
  (атомарный D1-бюджет `ai_usage_daily`, 40/день, fail-closed без D1) →
  AI-вызов → ответ `no-store`. Фото/EXIF не пишутся никуда; аналитика —
  только `resultKind`.
- **`lib/assistant/photo-budget.ts`** + `db/schema.ts` таблица `ai_usage_daily`
  + миграция `migrations/0010_worthless_puff_adder.sql` (аддитивная).
- **UI:** `components/assistant/PhotoAssist.tsx` — клиентское сжатие до
  ~1.5 МБ / 1600px, выбор материала, Turnstile, честные отказы; рендерится
  только при `NEXT_PUBLIC_PHOTO_BETA="1"`. Подключён в `PlatformHero`
  (`HeroPhotoAssist`) и `AssistantPanel`. Ответ фото идёт в общий
  `applyPhotoAnswer`/рендер панели.
- **Правовая база:** `app/privacy/page.tsx` — п.6 «Фото-разбор (бета)»
  (транзитная обработка Workers AI, без хранения, EXIF не пишется);
  `app/terms/page.tsx` — п.6 с дисклеймером «не экспертное заключение».
- **`wrangler.jsonc`:** vars `PHOTO_ASSIST_ENABLED=""`, `PHOTO_DAILY_BUDGET="40"`,
  `NEXT_PUBLIC_PHOTO_BETA=""`; rate-limit `PHOTO_LIMITER` (namespace 2105, 10/60s).
- **Тесты:** `tests/photo-assist.test.ts` — 13 тестов (magic bytes, размеры,
  валидация, парсер-инъекции, протокол/fallback, бюджет-фейк D1, гейты роута).
  Итого **247/247**, typecheck 0, lint 0, build 170 страниц.
- **Деплой:** миграция 0010 применена к прод-D1 (`seed-stage6/7` упали на
  UNIQUE solutions.slug — старые сиды, не критично); версия
  `59c4b360-e99c-4948-934a-b119907e1c0e`. Прод: `/api/assistant/photo` →
  `{"error":"photo_disabled"}`, все страницы 200, биндинги AI/PHOTO_LIMITER
  подтверждены.
- **Включение беты** = `PHOTO_ASSIST_ENABLED="1"` + `NEXT_PUBLIC_PHOTO_BETA="1"`
  в wrangler vars + редеплой (отдельное решение владельца).

---

## 2026-11-18/20 — Этап 7: SEO-фундамент

- KZ выключен (`KZ.enabled=false`, данные/сметы KZT сохранены); 301 www→apex
  в `proxy.ts` (matcher без `/api`); футер — только индексируемые ссылки;
  `app/sitemap.ts` → force-dynamic с `lastmod` из D1 (`getEntityTimestamps`);
  IndexNow (`scripts/indexnow.mjs`, ключ в `public/`); реальные рейтинги
  8 компаний Москвы (`ratingSource:"yandex"` + `rating{}` из Яндекс.Карт).
- **Правило данных:** `updated_at`/`created_at` — в миллисекундах
  (старое `unixepoch()` дало lastmod «1970» на проде).
- Деплой `84d64d05`; `seed-stage7.sql` (8 rating_sources) применён;
  `npm run indexnow` — 84 URL → 202.
- `npm run indexnow` запускать после деплоев с изменением URL.

## 2026-11 — Этап 6: протокол «Мел/фломастер на обоях» + поверхность wall

- Новая `SolutionSurface` `wall` («Стены и обои») во всех enum'ах;
  протокол `mel-flomaster-na-oboyah` (25-е решение), 7 intent-ключей,
  сметы BY/RU/KZ. `seed-stage6.sql` применён к прод-D1 точечно.
- **Инцидент:** apex `chistolab.pro` NXDOMAIN при живом www —
  `wrangler triggers deploy` перепривязал custom domain.

## 2026-11 — Видеохостинг на R2

- Бакет `chisyolab`, биндинг `MEDIA`; `app/media/[...key]/route.ts` —
  Range/304/whitelist-расширений (svg/html не отдаём); вертикаль `9x16`
  по имени файла; первый ролик `vino-na-divane-9x16.mp4` на проде.
- Загрузка: `wrangler r2 object put "chisyolab/<slug>-9x16.mp4" --remote`.
- **Грабля:** не передавать `Headers` в `bucket.get()` — dev-прокси падает
  с DevalueError; `cf:typegen` пишет литералы vars → env читать как
  `string | undefined`.

## 2026-11 — Упрощение главной + заглушки рекламных слотов + тарифы

- Тарифы PRO: цена основателя BY 290/RU 9000/KZ 49000 на 6 мес
  (`PRO_FOUNDER_MONTHS`), далее 390/12000/65000; `?format=` на /for-brands.
- `buildSlotPlaceholder` + `AdSlotPlaceholder` (strip/card/poster) —
  «место свободно» вместо пустых дыр; `search.sponsored_result` → null.
- Главная: 7→6 блоков, новый H1 «Уберите любое пятно — сами или с мастером».
- `cleanerCardPrice` — прайс компании с её единицей всегда.

## 2026-11-15 — SEO/GEO-спринт

- Хабы `/[city]`, посадочные `/[city]/[category]` (порог индексации ≥2
  компаний — `LANDING_INDEX_MIN_COMPANIES`), `CATEGORY_GUIDES`,
  `cityAlternates` (x-default = первый индексируемый рынок кластера).
- E-E-A-T: `solutions.reviewed_by`/`sources` (миграция 0009),
  `SOLUTION_REVIEWER`/`SOLUTION_DEFAULT_SOURCES`/`SOLUTION_SEED_DATE`
  (`lib/solutions/editorial.ts` — фиксированная дата, НЕ Date.now()).
- `/llms.txt`, JSON-LD докрутка (Brand+Product, LocalBusiness priceRange,
  BreadcrumbList на /for-partners), `serializeJsonLd` экранирует `<`.
- **`migrations/seed.sql` на проде ЗАПРЕЩЁН** — DELETE'ит analytics_events,
  campaigns, profile_claims, rating_sources.

## 2026-11 — Монетизация «время размещения» + ИИ на Scout

- `ANSWER_MODEL` → `@cf/meta/llama-4-scout-17b-16e-instruct` (~×7 дешевле 70B,
  мультимодальный — задел под фото); фолбэк `llama-3.1-8b-instruct-fp8-fast`.
- `initOpenNextCloudflareForDev()` в next.config — AI/D1 работают в `next dev`.
- Misses-лог: `mode:"empty"` → analytics `assistant.miss` → «Радар спроса».
- Честность данных: внешние рейтинги без источника → `ratingSource:"unverified"`,
  объект `rating` убран (seed.sql — 0 rating_sources до проверки).
- Дилерские поля `dealerName`/`promoCode` → ShelfProduct → карточки;
  `campaigns.promo_code` (миграция 0008).
- `lib/ads/media-kit.ts` — форматы/цены-плейсхолдеры для /for-brands.

## 2026-11 — Пострелизные фиксы прода (критично для понимания)

- **Маппер D1:** `toCompanyRow()` в `lib/db/queries.ts` — drizzle отдаёт
  camelCase+boolean, старый `as CompanyRow` терял verified/promoted/контакты/
  цены/coverImage на проде. При смене схемы держать маппер в синхроне.
- **404 на `/[city]/[category]` в воркере:** `dynamicParams=false` +
  пустой incremental cache → NoFallbackError → закешированный 404.
  `dynamicParams` НЕ отключать нигде — валидность через `notFound()`.
- **OG/icon 500:** шрифты через fs не работают в воркере →
  `ogFonts()`: fs → `env.ASSETS` → fetch `SITE_URL/fonts/*`.
- **Incremental cache:** ключ с `NEXT_BUILD_ID`; `set()` пропускает status≥400.
- Прод-D1: миграции 0006/0007 применены; `price_estimates.unit` исправлен.

## 2026-11 — Доводка визуала до эталона Lovable

- Токены `--ink/--lime/--teal` реально определены в `:root`/`.dark`
  (раньше были только в `@theme` — классы молча не работали).
- Порядок главной: `PlatformHero → ProductZoneShelf → SeasonalBrandBanner →
  VideoLabSection → CleanersByServiceSection → TaskRibbon → trust → B2B`.
- `curl` к localhost требует `--noproxy "*"` (VPN-прокси перехватывает loopback).

## 2026-11 — Редизайн в стиле Lovable (этапы 3–4, plan-2fa43d9a)

- Двухэтажная шапка, `PlatformHero`, `ProductZoneShelf`, `SeasonalBrandBanner`,
  `VideoLabSection` (сторис-плеер), `CleanersByServiceSection`.
- Этапы 1–2: шрифты Golos Text + JetBrains Mono, токены.

## 2026-11 — Главная ChistoLab 2.0 (plan-09dd577c)

- Hero-диагностика в 3 тапа: `RadioCards` + `listAllProblems`/`listSurfaces`;
  реестровые компоненты `components/ui/*` (text-effect, in-view, animated-*,
  bento-grid) и `components/arc/radio-cards`.
- Правила: `motion.create` в рендере запрещён (линт static-components) —
  модульная карта `motionComponents`; `AnimatedBackground` управляемый;
  Arc `foundation.css` не подключать, CSS-переменные Arc — HSL-триплеты.
- `/suppliers` удалён (404).

## 2026-11 — Трансформация, фаза 1 (локально)

- Совместимость товаров НЕ подтверждается pH/брендом/таргетингом: для
  `solution.sponsored_product` нужны материал+поверхность+источник —
  товарный слот закрыт до проектирования данных (`ProductSafetyProfile`
  имеет `compatibleMaterials`/`compatibilitySource`/`compatibilityVerified`,
  но в D1 не сохраняются).
- Свободные ответы ИИ помечаются предварительными и непроверенными.

## 2026-11 — ИИ-технолог v2 + дизайн-апгрейд + hero-ИИ

- Фото-диагностика убрана из `/api/assistant` (VISION_MODEL удалён) —
  заменена точечным триажем; химические синонимы `SOLUTION_CHEMICAL_ALIASES`
  в `lib/search/rank.ts`; 3-уровневый retrieval (Vectorize→токены→LLM).
- `AssistantPanel` — полный дашборд ответа (светофор, чек-лист, средства,
  смета, мастера, follow-up). `useAssistantConsult` — общий хук.
- Hero: `HeroAssistantProvider` + `HeroAnswerSlot` (ответ без CLS, карточка
  через `next/dynamic ssr:false` при первом запросе).
- Дизайн: Aurora только CSS (шейдеры позже удалены в Release A), плавающая
  glass-капсула Navbar, TaskTicker с fx-mask, bento-манифест принципов
  (позже удалён в 2.0).

## 2026-11 — Epic Games + Steam + Textura Lab (plan-d70d7461)

- Скилл `.devin/skills/epic-steam-lab/`; Lenis-колесо отключено в
  MotionProvider (нативный скролл). Чипы триажа `Свежее/Высохло/Замывали`
  → `?timing=` на `/assistant`. *(капсула hero позже удалена в 2.0)*

## 2026-11 — Фазы 3–4 + Linear Precision UI

- Скилл `.devin/skills/linear-style-ui/`; хоткеи `/`/`⌘K`, `.linear-beam`,
  микро-анимации BeforeAfter/DiyChecklist.
- **Zero-PII лиды:** `lib/privacy/pii.ts` — лиды транзитом в Telegram,
  в D1 только `tg-sha256:<16hex>` хеш (`PII_HASH_PEPPER`); при падении
  Telegram в проде → 503 (контакт не теряется).
- `lib/partners.ts` — валютные сметы PRO, `NON_OFFER_DISCLAIMER`,
  prefill-заявки; «Радар спроса» в /admin.

## 2026-11 — Zero-Risk Sponsorship

- Модель: PRO = полка на первом экране, не лидогенерация; отчёты по
  звонкам клиенту не обещаются.
- `splitSponsors` — спонсоры отдельным блоком «Реклама — не участвует
  в рейтинге» НАД органикой; место #1 всегда органическое (тест-страж).
- Гео-чистка: Брест выкл, СПб/миллионники РФ `enabled:false` до данных.
- `lib/landing.ts` — чистый синхронный модуль (без D1 в клиентском бандле).
- `/admin` — `getCompanyEventStats` (контакты компаний за 30 дн).

## 2026-11 — Адаптация под chistolab.pro + ИИ v2 (ранее)

- `SITE_NAME="ChistoLab"`, `SITE_DOMAIN="chistolab.pro"`, монограмма CL;
  wrangler routes custom_domain для apex+www.
- ИИ v2 без фото: точечный триаж, `AssistantPanel`, `SmartSearch`-интеграция.

## Ранние спринты (сжато)

- **Спринт 1, шаги 1–6:** мультирегиональность (`lib/markets.ts`,
  RegionProvider+cookie `ch_region`), продуктовый граф (solutions/
  intent_keywords/price_estimates, миграция 0002), AI-ready поиск
  (`intent-router`, `/api/search`), страницы решений «Два пути»
  (`/solutions/[slug]` SSG, JSON-LD HowTo/FAQ/Breadcrumb), редизайн
  главной (RegionSelector, Navbar, trust bar), SEO-техника (`lib/site.ts`
  pageAlternates — Next не мерджит alternates между layout и page,
  каждая страница вызывает сама).
- **Этап 3 «Запуск»:** erid/маркировка РФ (`campaigns.erid`, миграция 0007,
  RU без erid → не eligible), ConsentBanner+ch_consent (YM/CF только после
  «Принять»), placement-воронка в аналитике, StoryPlayer через dynamic,
  skip-link, lighthouserc+CI job.
- **Спринт 2:** дизайн-токены sponsor/verified/prosChoice, StatusBadge,
  «Индекс доверия профи» (`lib/brand-score.ts`, BrandLeaderboard).
- **Блоки 2–3 (Ad Engine):** campaigns-плейсменты/таргетинг/лимиты
  (миграция 0004), `lib/ads/eligibility.ts` (pH-безопасность, релевантность,
  гео, erid), серверный рендер рекламы (CLS=0, `AdImpression` viewability
  IAB ≥50%/1с), `AdBadge` «РЕКЛАМА», шаблоны SponsoredProductCard/
  CategoryPartnerBanner/EditorialPartnerBlock, `getEligibleAdsForCategories`.
- **Визуальный язык C (стадии 1–4):** палитра-токены (BRAND_COLORS в
  lib/site.ts для OG/favicon/manifest), shape lock, CompanyTable —
  единственный список компаний, `components/home/*` реестровые компоненты.
- **Спринт «Прямо сейчас»:** демо-кампании → draft, RU/Москва открыта
  (10 реальных компаний, `ratingSource:"unverified"`), видеоразборы
  (`solutions.video_url`, миграция 0005), DIY→Pro мостик
  (`DiyEscalation`), тарифы /for-partners, AI без Vectorize.
- **Этап 3.5+4:** 16 протоколов (всего 25), video stories, View Transitions,
  RU/Москва, мобильные исправления.
- **Прод онлайн (2026-10-16):** workers.dev `clean-rate.happydayera` →
  позже chistolab.pro; D1 инициализирована миграциями 0000–0005+seed.
