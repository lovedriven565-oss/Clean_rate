-- Этап 11 (DRAFT, НЕ ПРИМЕНЁН): подключение новых редакционных ИИ-видео к трём протоколам.
-- Идемпотентно: точечные UPDATE по id. Пользовательские данные и аналитика НЕ затрагиваются.
-- Применять ТОЛЬКО после явного подтверждения владельца:
--   npx wrangler d1 execute cleaning-rating-db --remote --file=db/manual-seeds/seed-stage11.sql
-- После успешного execute вручную зарегистрировать:
--   INSERT OR IGNORE INTO d1_migrations (name) VALUES ('seed-stage11.sql');

UPDATE `solutions` SET `video_url` = 'https://chistolab.pro/media/chernaya-plesen-shvy-vannaya-9x16.mp4', `updated_at` = 1797352718089 WHERE `id` = 'chernaya-plesen-shvy-vannaya';
UPDATE `solutions` SET `video_url` = 'https://chistolab.pro/media/nalet-chernaya-santehnika-9x16.mp4', `updated_at` = 1797352718089 WHERE `id` = 'nalet-chernaya-santehnika';
UPDATE `solutions` SET `video_url` = 'https://chistolab.pro/media/zhir-na-kuhonnyh-fasadah-9x16.mp4', `updated_at` = 1797352718089 WHERE `id` = 'zhir-na-kuhonnyh-fasadah';
