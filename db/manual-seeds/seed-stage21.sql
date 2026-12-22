-- Этап 21: верификация compatibility-данных pro-химии первой SEO-волны.
-- Идемпотентно: UPDATE по id; analytics_events, лиды и пользовательские данные не затрагиваются.
-- Порядок релиза по AGENTS.md: сначала deploy нового static bundle, затем apply seed и регистрация.
-- Применение только после merge/deploy и разрешения владельца:
--   npx wrangler d1 execute cleaning-rating-db --remote --file=db/manual-seeds/seed-stage21.sql
-- После успешного execute вручную зарегистрировать:
--   INSERT OR IGNORE INTO d1_migrations (name) VALUES ('seed-stage21.sql');

UPDATE `products`
SET `compatibility_verified` = 1,
    `compatibility_source` = 'https://prochem.co.uk/pdf/pssb144.pdf — Prochem Product Specification Sheet B144: water/solvent alkaline spotter для ковров и тканей, incl. wool с pre-test',
    `updated_at` = 1797941689908
WHERE `id` = 'prod-prochem-stainpro';

UPDATE `products`
SET `compatibility_verified` = 1,
    `compatibility_source` = 'https://prochem.co.uk/pdf/pssb122.pdf — Prochem Product Specification Sheet B122: WoolSafe-approved neutral spotter для ковров и обивочных тканей',
    `updated_at` = 1797941689908
WHERE `id` = 'prod-prochem-spotter';

UPDATE `products`
SET `prohibited_surfaces` = '["marble","limestone","enamel","natural_wood","brass","anodized_aluminum","polyamide"]',
    `compatibility_verified` = 1,
    `compatibility_source` = 'https://www.kiehl-group.com/ix_pim_assets/doc/doc_Produktinformation/j4006_pi_Powerfix-Gel_en.pdf — Kiehl Powerfix-Gel product information: toilet bowls/urinals, pH concentrate approx. 0.5, acid-sensitive surfaces can be damaged',
    `updated_at` = 1797941689908
WHERE `id` = 'prod-kiehl-powerfix';

UPDATE `products`
SET `compatibility_verified` = 1,
    `compatibility_source` = 'https://www.kiehl-group.com/ix_pim_assets/doc/doc_Produktinformation/j4033_pi_Sanikal-eco_en.pdf — Kiehl Sanikal-eco product information: acid/chlorine-free sanitary cleaner, calciferous surfaces such as marble may take matt finish',
    `updated_at` = 1797941689908
WHERE `id` = 'prod-kiehl-sanikal';

UPDATE `products`
SET `prohibited_surfaces` = '["upholstery","natural_wood","aluminum","linoleum","water_based_paint"]',
    `compatibility_verified` = 1,
    `compatibility_source` = 'https://www.kiehl-group.com/ix_pim_assets/doc/doc_Produktinformation/j5520_pi_Grasset-plus_en.pdf — Kiehl Grasset-plus product information: alkali grease remover; do not use on linoleum, aluminium and water-based paint; food-contact surfaces rinse with drinking water',
    `updated_at` = 1797941689908
WHERE `id` = 'prod-kiehl-grassetplus';
