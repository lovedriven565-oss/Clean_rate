#!/usr/bin/env node
/**
 * Search Console report без внешних зависимостей.
 *
 * Источник credentials (приоритет):
 * 1. GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON — JSON service account целиком;
 * 2. GOOGLE_APPLICATION_CREDENTIALS — путь к JSON-файлу.
 *
 * Примеры:
 *   node scripts/search-console-report.mjs --site=sc-domain:chistolab.pro
 *   node scripts/search-console-report.mjs --inspect=/,/rating,/solutions --out=docs/gsc-report.md
 *   node scripts/search-console-report.mjs --base=https://chistolab.pro --inspect=/ceny
 */
import { createSign } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

function parseArgs(argv) {
  const args = {
    site: "sc-domain:chistolab.pro",
    days: 28,
    inspect: "",
    out: "",
    rowLimit: 100,
    base: "",
  };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith("--")) continue;
    const equals = item.indexOf("=");
    const flag = equals >= 0 ? item.slice(0, equals) : item;
    let value = equals >= 0 ? item.slice(equals + 1) : argv[index + 1];
    if (equals < 0) index += 1;
    if (value === undefined) value = "";
    if (flag === "--site") args.site = value;
    if (flag === "--days") args.days = Number(value);
    if (flag === "--inspect") args.inspect = value;
    if (flag === "--out") args.out = value;
    if (flag === "--rows") args.rowLimit = Number(value);
    if (flag === "--base") args.base = value;
  }
  return args;
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

function loadCredentials() {
  const raw = process.env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON;
  if (raw) return JSON.parse(raw);
  const path = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (path) return JSON.parse(readFileSync(path, "utf8"));
  throw new Error("Нет GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON или GOOGLE_APPLICATION_CREDENTIALS");
}

async function accessToken(credentials) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: credentials.client_email,
    scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const signature = signer.sign(credentials.private_key, "base64url");
  const assertion = `${unsigned}.${signature}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(`OAuth token error: ${JSON.stringify(json)}`);
  return json.access_token;
}

function siteApi(site, suffix) {
  return `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}${suffix}`;
}

async function apiJson(token, url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  const text = await response.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!response.ok) throw new Error(`${response.status} ${url}: ${JSON.stringify(json).slice(0, 800)}`);
  return json;
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function rangeEndingYesterday(days) {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3); // Search Console обычно публикует данные с задержкой ~2 дня.
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { startDate: isoDate(start), endDate: isoDate(end) };
}

async function queryAnalytics(token, site, range, dimensions, rowLimit) {
  return apiJson(token, `${siteApi(site, "/searchAnalytics/query")}`, {
    method: "POST",
    body: JSON.stringify({
      startDate: range.startDate,
      endDate: range.endDate,
      ...(dimensions.length ? { dimensions } : {}),
      rowLimit,
      dataState: "final",
    }),
  });
}

function totals(rows) {
  return (rows ?? []).reduce(
    (acc, row) => ({
      clicks: acc.clicks + row.clicks,
      impressions: acc.impressions + row.impressions,
    }),
    { clicks: 0, impressions: 0 }
  );
}

function table(headers, rows) {
  const escape = (value) => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(escape).join(" | ")} |`),
  ].join("\n");
}

function fmtPosition(value) {
  return Number.isFinite(value) ? value.toFixed(1) : "—";
}

function pct(part, whole) {
  return whole ? `${((part / whole) * 100).toFixed(1)}%` : "0.0%";
}

function defaultBase(site) {
  if (site.startsWith("sc-domain:")) return `https://${site.slice("sc-domain:".length)}`;
  return site.replace(/\/$/, "");
}

async function inspectUrl(token, site, base, path) {
  const inspectionUrl = path.startsWith("http") ? path : `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const json = await apiJson(token, "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
    method: "POST",
    body: JSON.stringify({ inspectionUrl, siteUrl: site, languageCode: "ru-RU" }),
  });
  const result = json.inspectionResult?.indexStatusResult ?? {};
  return {
    url: inspectionUrl,
    verdict: result.verdict ?? "—",
    coverageState: result.coverageState ?? "—",
    indexingState: result.indexingState ?? "—",
    pageFetchState: result.pageFetchState ?? "—",
    lastCrawlTime: result.lastCrawlTime ?? "—",
    googleCanonical: result.googleCanonical ?? "—",
    userCanonical: result.userCanonical ?? "—",
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!Number.isFinite(args.days) || args.days < 1) throw new Error("--days должен быть положительным числом");
  const credentials = loadCredentials();
  const token = await accessToken(credentials);
  const range = rangeEndingYesterday(args.days);
  const previousEnd = new Date(`${range.startDate}T00:00:00Z`);
  previousEnd.setUTCDate(previousEnd.getUTCDate() - 1);
  const previousStart = new Date(previousEnd);
  previousStart.setUTCDate(previousStart.getUTCDate() - (args.days - 1));
  const previousRange = { startDate: isoDate(previousStart), endDate: isoDate(previousEnd) };

  const [currentTotalResponse, previousTotalResponse, pages, queries, devices, countries, sitemaps] = await Promise.all([
    queryAnalytics(token, args.site, range, [], 1),
    queryAnalytics(token, args.site, previousRange, [], 1),
    queryAnalytics(token, args.site, range, ["page"], args.rowLimit),
    queryAnalytics(token, args.site, range, ["query"], args.rowLimit),
    queryAnalytics(token, args.site, range, ["device"], 10),
    queryAnalytics(token, args.site, range, ["country"], 20),
    apiJson(token, siteApi(args.site, "/sitemaps")),
  ]);

  const current = totals(currentTotalResponse.rows);
  const previous = totals(previousTotalResponse.rows);
  const ctr = current.impressions ? current.clicks / current.impressions : 0;
  const previousCtr = previous.impressions ? previous.clicks / previous.impressions : 0;

  const inspectPaths = args.inspect
    ? args.inspect.split(",").map((item) => item.trim()).filter(Boolean)
    : [];
  const inspections = [];
  for (const path of inspectPaths) {
    try {
      inspections.push(await inspectUrl(token, args.site, args.base || defaultBase(args.site), path));
    } catch (error) {
      inspections.push({ url: path, verdict: "ERROR", coverageState: error instanceof Error ? error.message : String(error) });
    }
  }

  const topPages = (pages.rows ?? []).map((row) => [
    row.keys[0], row.clicks, row.impressions, `${(row.ctr * 100).toFixed(1)}%`, fmtPosition(row.position),
  ]);
  const topQueries = (queries.rows ?? []).map((row) => [
    row.keys[0], row.clicks, row.impressions, `${(row.ctr * 100).toFixed(1)}%`, fmtPosition(row.position),
  ]);
  const deviceRows = (devices.rows ?? []).map((row) => [row.keys[0], row.clicks, row.impressions, pct(row.clicks, current.clicks)]);
  const countryRows = (countries.rows ?? []).map((row) => [row.keys[0], row.clicks, row.impressions, pct(row.impressions, current.impressions)]);
  const sitemapRows = (sitemaps.sitemap ?? []).map((item) => [
    item.path,
    item.lastSubmitted ?? "—",
    item.lastDownloaded ?? "—",
    item.errors ?? 0,
    item.warnings ?? 0,
    item.contents?.map((content) => `${content.type}:${content.submitted}`).join(", ") ?? "—",
  ]);
  const inspectionRows = inspections.map((item) => [
    item.url,
    item.verdict,
    item.coverageState,
    item.indexingState,
    item.pageFetchState,
    item.lastCrawlTime,
    item.googleCanonical,
  ]);

  const output = `# Google Search Console report — ${args.site}

Сгенерировано: ${new Date().toISOString()}  
Сервисный аккаунт: ${credentials.client_email}  
Свойство: \`${args.site}\`  
Период: ${range.startDate} — ${range.endDate}; сравнение: ${previousRange.startDate} — ${previousRange.endDate}

## Сводка

- Клики: **${current.clicks}** (прошлый период: ${previous.clicks})
- Показы: **${current.impressions}** (прошлый период: ${previous.impressions})
- CTR: **${(ctr * 100).toFixed(2)}%** (прошлый период: ${(previousCtr * 100).toFixed(2)}%)

## Топ страниц

${table(["Страница", "Клики", "Показы", "CTR", "Позиция"], topPages)}

## Топ запросов

${table(["Запрос", "Клики", "Показы", "CTR", "Позиция"], topQueries)}

## Устройства

${table(["Устройство", "Клики", "Показы", "Доля кликов"], deviceRows)}

## Страны

${table(["Страна", "Клики", "Показы", "Доля показов"], countryRows)}

## Sitemaps

${table(["Sitemap", "Отправлен", "Скачан", "Ошибки", "Предупреждения", "Содержимое"], sitemapRows)}
${inspectionRows.length ? `
## URL Inspection

${table(["URL", "Вердикт", "Coverage", "Indexing", "Fetch", "Последний crawl", "Google canonical"], inspectionRows)}
` : ""}
`;

  if (args.out) writeFileSync(args.out, output);
  process.stdout.write(output);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
