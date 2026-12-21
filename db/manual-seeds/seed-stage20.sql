-- Этап 20: замена подтверждённо неработающих коммерческих ссылок брендов.
-- Идемпотентно: UPDATE по id; analytics_events, лиды и пользовательские данные не затрагиваются.
-- Применение только после merge/deploy и разрешения владельца:
--   npx wrangler d1 execute cleaning-rating-db --remote --file=db/manual-seeds/seed-stage20.sql
-- После успешного execute вручную зарегистрировать:
--   INSERT OR IGNORE INTO d1_migrations (name) VALUES ('seed-stage20.sql');

UPDATE `brands`
SET `website_url` = 'https://karchershop.by/',
    `affiliate_url` = 'https://karchershop.by/',
    `updated_at` = 1797871212274
WHERE `id` = 'karcher';

UPDATE `brands`
SET `affiliate_url` = 'https://www.21vek.by/search/?term=Dyson',
    `updated_at` = 1797871212274
WHERE `id` = 'dyson';

UPDATE `brands`
SET `website_url` = 'https://www.bosch-professional.com/gb/en/',
    `affiliate_url` = 'https://www.bosch-professional.com/gb/en/',
    `updated_at` = 1797871212274
WHERE `id` = 'bosch';

UPDATE `brands`
SET `website_url` = 'https://global.dreametech.com/',
    `affiliate_url` = 'https://global.dreametech.com/',
    `updated_at` = 1797871212274
WHERE `id` = 'dreame';

UPDATE `campaigns`
SET `cta_url` = 'https://karchershop.by/'
WHERE `id` = 'camp-karcher-home';
