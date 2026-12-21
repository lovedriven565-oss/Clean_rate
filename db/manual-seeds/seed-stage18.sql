-- Этап 18: очистка демонстрационных счётчиков рекламных кампаний.
-- В prod analytics_events нет ни одного события с campaign_id, поэтому ненулевые
-- current_impressions/current_clicks являются шаблонными демонстрационными числами,
-- а не подтверждённой статистикой. Их нельзя показывать партнёру как результат.
-- Применение после review и подтверждения владельца:
--   npx wrangler d1 execute cleaning-rating-db --remote --file=db/manual-seeds/seed-stage18.sql
-- После успешного execute вручную зарегистрировать:
--   INSERT OR IGNORE INTO d1_migrations (name) VALUES ('seed-stage18.sql');
-- Идемпотентно: UPDATE по id, не удаляет кампании и не трогает лиды/аналитику.

UPDATE `campaigns`
SET `current_impressions` = 0, `current_clicks` = 0
WHERE `id` IN ('camp-grass-offices', 'camp-karcher-home', 'camp-kiehl-upholstery', 'camp-prochem-stainpro')
  AND (`current_impressions` != 0 OR `current_clicks` != 0);
