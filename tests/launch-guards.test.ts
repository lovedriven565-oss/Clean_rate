import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, describe, it } from "node:test";
import { GET as searchGET } from "../app/api/search/route.js";
import { POST as partnerLeadPOST } from "../app/api/partner-lead/route.js";
import { POST as brandLeadPOST } from "../app/api/brand-lead/route.js";
import { ENABLED_MARKETS, MARKETS, getCity, getCityBySlug, getMarket, getMarketByCity, openCities } from "../lib/markets.js";
import { formatCompanyPriceFrom, formatMarketCurrency } from "../lib/format.js";
import { getFooterLandingLinks, getIndexableLandings, landingStaticParams } from "../lib/landing.js";
import { getFallbackCompanies } from "../lib/db/fallback.js";
import { SITE_DOMAIN, SITE_MONOGRAM, SITE_NAME, SITE_TLD, SITE_URL, absoluteUrl, pageAlternates } from "../lib/site.js";
import { isValidPhone } from "../lib/telegram.js";
import { isObviousAutomationRequest, verifyTurnstile } from "../lib/security/guard.js";
import { extractDemandTopicQuery, sanitizeDemandSearchQuery } from "../lib/search/demand.js";

const realFetch = globalThis.fetch;
const envBackup = { ...process.env };

afterEach(() => {
  globalThis.fetch = realFetch;
  process.env = { ...envBackup };
});

function jsonRequest(url: string, body: unknown): Request {
  return new Request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

describe("deployment architecture", () => {
  it("targets the worker that actually serves chistolab.pro custom domains", () => {
    const wrangler = readFileSync("wrangler.jsonc", "utf8");
    assert.match(wrangler, /"name": "clean-rate"/);
    assert.doesNotMatch(wrangler, /"name": "cleaning-rating"/);
    assert.match(wrangler, /"pattern": "chistolab\.pro"/);
    assert.match(wrangler, /"pattern": "www\.chistolab\.pro"/);
  });
});

describe("search cache", () => {
  it("never shares a region-dependent answer through the CDN", async () => {
    const res = await searchGET(new Request("http://localhost/api/search?q=диван", { headers: { cookie: "ch_region=BY:minsk" } }));
    const cacheControl = res.headers.get("Cache-Control") ?? "";
    assert.match(cacheControl, /private/);
    assert.doesNotMatch(cacheControl, /public|s-maxage/);
    assert.equal(res.headers.get("Vary"), "Cookie");
  });

  it("surfaces editorial chemistry and appliance guides in site search", async () => {
    const res = await searchGET(new Request("http://localhost/api/search?q=чем заменить белизну&country=BY", { headers: { "user-agent": "Mozilla/5.0" } }));
    assert.equal(res.status, 200);
    const body = await res.json() as { guides?: { href: string; title: string }[] };
    assert.ok(body.guides?.some((guide) => guide.href === "/sredstva/chem-zamenit-beliznu"));
  });
});

describe("lead forms", () => {
  const validPartner = { companyName: "Чистый <b>дом</b>", phone: "+375 29 123-45-67", consent: true };

  it("escapes user input before sending HTML to Telegram", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "test-token";
    process.env.TELEGRAM_CHAT_ID = "1";
    let sentText = "";
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      sentText = JSON.parse(String(init?.body)).text;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await partnerLeadPOST(
      jsonRequest("http://localhost/api/partner-lead", { ...validPartner, message: "<script>alert(1)</script>" })
    );
    assert.equal(res.status, 200);
    assert.match(sentText, /Чистый &lt;b&gt;дом&lt;\/b&gt;/);
    assert.match(sentText, /&lt;script&gt;/);
    assert.doesNotMatch(sentText, /<script>/);
  });

  it("requires explicit consent on the server", async () => {
    const res = await partnerLeadPOST(jsonRequest("http://localhost/api/partner-lead", { ...validPartner, consent: false }));
    assert.equal(res.status, 400);
  });

  it("rejects a missing Turnstile token when the secret is configured", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    const partner = await partnerLeadPOST(jsonRequest("http://localhost/api/partner-lead", validPartner));
    assert.equal(partner.status, 403);
    const brand = await brandLeadPOST(
      jsonRequest("http://localhost/api/brand-lead", {
        brandName: "Grass",
        website: "",
        contactName: "Анна",
        contact: "anna@example.by",
        role: "dealer",
        goal: "",
        consent: true,
      })
    );
    assert.equal(brand.status, 403);
  });
});

describe("analytics automation filter", () => {
  it("filters scripts and empty user-agents but keeps normal browsers", () => {
    assert.equal(isObviousAutomationRequest(new Request("http://localhost")), true);
    assert.equal(isObviousAutomationRequest(new Request("http://localhost", { headers: { "user-agent": "curl/8.0" } })), true);
    assert.equal(isObviousAutomationRequest(new Request("http://localhost", { headers: { "user-agent": "HeadlessChrome/120" } })), true);
    assert.equal(
      isObviousAutomationRequest(new Request("http://localhost", { headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1" } })),
      false
    );
  });
});

describe("turnstile verification", () => {
  it("is skipped without a secret (local dev)", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    assert.equal(await verifyTurnstile(undefined, new Request("http://localhost")), true);
  });

  it("trusts only a successful siteverify answer", async () => {
    process.env.TURNSTILE_SECRET_KEY = "secret";
    globalThis.fetch = (async () => new Response(JSON.stringify({ success: false }))) as typeof fetch;
    assert.equal(await verifyTurnstile("token", new Request("http://localhost")), false);
    globalThis.fetch = (async () => new Response(JSON.stringify({ success: true }))) as typeof fetch;
    assert.equal(await verifyTurnstile("token", new Request("http://localhost")), true);
  });
});

describe("market focus", () => {
  it("opens Belarus and Russia (Moscow); KZ stays configured but closed until launch", () => {
    assert.deepEqual(
      ENABLED_MARKETS.map((m) => m.countryCode),
      ["BY", "RU"]
    );
    assert.deepEqual(
      openCities(MARKETS.BY).map((c) => c.slug),
      ["minsk"]
    );
    assert.deepEqual(
      openCities(MARKETS.RU).map((c) => c.slug),
      ["moscow"]
    );
    // Городской конфиг KZ цел: рынок закрывается одним флагом и вернётся без правок данных.
    assert.equal(MARKETS.KZ.enabled, false);
    assert.deepEqual(
      openCities(MARKETS.KZ).map((c) => c.slug),
      ["almaty"]
    );
  });

  it("resolves every enabled market from the region cookie", () => {
    assert.equal(getMarket("RU").countryCode, "RU");
    // Cookie закрытого рынка откатывается на дефолт — устаревшая KZ не ломает регион.
    assert.equal(getMarket("KZ").countryCode, "BY");
    assert.equal(getMarket("XX").countryCode, "BY");
  });

  it("hides cities that are not launched yet from the region selector and landings", () => {
    assert.equal(getCity("RU", "spb").slug, "moscow");
    assert.equal(getCity("BY", "brest").slug, "minsk");
    assert.equal(getCity("KZ", "astana").slug, "almaty");
    assert.equal(getCityBySlug("spb"), undefined);
    assert.equal(getCityBySlug("brest"), undefined);
    assert.equal(getCityBySlug("ekb"), undefined);
    assert.equal(getCityBySlug("astana"), undefined);
    assert.equal(getCityBySlug("moscow")?.market.countryCode, "RU");
    // Закрытый рынок не даёт ни одного города в посадочных и хабах.
    assert.equal(getCityBySlug("almaty"), undefined);
    const cities = new Set(landingStaticParams().map((p) => p.city));
    assert.ok(cities.has("minsk"));
    assert.ok(cities.has("moscow"));
    assert.ok(!cities.has("almaty"));
    assert.ok(!cities.has("brest"));
    assert.ok(!cities.has("spb"));
    assert.ok(!cities.has("kazan"));
    assert.ok(!cities.has("astana"));
  });

  it("synchronously builds footer SEO links only for open cities and filters indexable landings", () => {
    const footerLinks = getFooterLandingLinks(3);
    assert.equal(footerLinks.length, 6);
    assert.ok(
      footerLinks.every((l) => l.href.startsWith("/minsk/") || l.href.startsWith("/moscow/"))
    );
    assert.ok(
      footerLinks.every((l) => !l.href.startsWith("/brest/") && !l.href.startsWith("/spb/") && !l.href.startsWith("/astana/"))
    );

    const indexable = getIndexableLandings(getFallbackCompanies());
    assert.ok(indexable.length > 0);
    assert.ok(indexable.every((p) => p.city === "minsk" || p.city === "moscow"));
    assert.deepEqual(getIndexableLandings([]), []);
  });

  it("shows Moscow prices in rubles", () => {
    assert.match(formatMarketCurrency(2500, getMarket("RU")), /₽|RUB/);
  });

  it("emits a single canonical for global pages without fake regional hreflang", () => {
    const alternates = pageAlternates("/");
    const languages = alternates.languages ?? {};
    assert.deepEqual(Object.keys(languages).sort(), ["ru", "x-default"]);
    assert.equal(languages.ru, "https://chistolab.pro/");
    assert.equal(alternates.canonical, "https://chistolab.pro/");
  });

  it("exposes ChistoLab brand identity and chistolab.pro canonical domain", () => {
    assert.equal(SITE_NAME, "ChistoLab");
    assert.equal(SITE_DOMAIN, "chistolab.pro");
    assert.equal(SITE_TLD, ".pro");
    assert.equal(SITE_MONOGRAM, "CL");
    assert.equal(SITE_URL, "https://chistolab.pro");
    assert.equal(absoluteUrl("/solutions"), "https://chistolab.pro/solutions");
  });

  it("formats company prices and map links by the company city", () => {
    assert.match(formatCompanyPriceFrom(35, { city: "Минск", priceUnit: "м²" }), /Br|BYN/);
    assert.equal(getMarketByCity("Москва").mapsHost, "yandex.ru");
  });

  it("accepts phone numbers of any market within E.164 bounds", () => {
    assert.equal(isValidPhone("+375 29 123-45-67"), true);
    assert.equal(isValidPhone("+7 (999) 123-45-67"), true);
    assert.equal(isValidPhone("12345"), false);
    assert.equal(isValidPhone("1".repeat(16)), false);
  });
});

describe("admin surface", () => {
  it("is open in dev and requires Cloudflare Access in production", async () => {
    const { isAdminAllowed } = await import("../lib/admin/guard.js");
    process.env.NEXTJS_ENV = "development";
    assert.equal(isAdminAllowed(new Headers()), true);
    process.env.NEXTJS_ENV = "production";
    assert.equal(isAdminAllowed(new Headers()), false);
    assert.equal(
      isAdminAllowed(new Headers({ "cf-access-authenticated-user-email": "owner@chistolab.pro" })),
      true
    );
  });

  it("stays closed when the environment is not configured in a production build", async () => {
    const { isAdminAllowed } = await import("../lib/admin/guard.js");
    const env = process.env as Record<string, string | undefined>;
    delete env.NEXTJS_ENV;
    env.NODE_ENV = "production";
    assert.equal(isAdminAllowed(new Headers()), false);
    env.NODE_ENV = "development";
    assert.equal(isAdminAllowed(new Headers()), true);
  });

  it("returns 404 for the CSV report without admin access", async () => {
    const { GET } = await import("../app/api/admin/report/route.js");
    process.env.NEXTJS_ENV = "production";
    const res = await GET(new Request("http://localhost/api/admin/report"));
    assert.equal(res.status, 404);
  });

  it("exports a parseable CSV report with BOM and campaign columns", async () => {
    const { GET } = await import("../app/api/admin/report/route.js");
    process.env.NEXTJS_ENV = "development";
    const res = await GET(new Request("http://localhost/api/admin/report"));
    assert.equal(res.status, 200);
    assert.match(res.headers.get("Content-Type") ?? "", /text\/csv/);
    const buf = new Uint8Array(await res.arrayBuffer());
    assert.deepEqual([...buf.slice(0, 3)], [0xef, 0xbb, 0xbf]);
    const text = new TextDecoder().decode(buf.slice(3));
    assert.match(text.split("\r\n")[0], /Кампания.*CTR/);
  });
});

describe("input hardening", () => {
  const brand = {
    brandName: "Grass",
    website: "",
    contactName: "Анна",
    contact: "anna@example.by",
    role: "dealer",
    goal: "",
    consent: true,
  };

  it("accepts only http(s) brand websites", async () => {
    const bad = await brandLeadPOST(jsonRequest("http://localhost/api/brand-lead", { ...brand, website: "javascript:alert(1)" }));
    assert.equal(bad.status, 400);
    const ok = await brandLeadPOST(jsonRequest("http://localhost/api/brand-lead", { ...brand, website: "https://grass.by" }));
    assert.equal(ok.status, 200);
  });

  it("survives a malformed region cookie and a very long query", async () => {
    const res = await searchGET(
      new Request(`http://localhost/api/search?q=${"а".repeat(5000)}`, { headers: { cookie: "ch_region=%E0%A4%A" } })
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as { query: string };
    assert.ok(body.query.length <= 200);
  });

  it("strips phones, emails and links from demand-radar queries (Zero-PII)", () => {
    assert.equal(sanitizeDemandSearchQuery("вино на диване"), "вино на диване");
    assert.equal(sanitizeDemandSearchQuery("уборка позвонить +375 29 123-45-67"), "уборка позвонить");
    assert.equal(sanitizeDemandSearchQuery("пятно anna@example.by срочно"), "пятно срочно");
    assert.equal(sanitizeDemandSearchQuery("смотри https://spam.example/page?id=1"), "смотри");
    assert.equal(sanitizeDemandSearchQuery("+375 29 123-45-67"), null);
    assert.equal(sanitizeDemandSearchQuery("!!!"), null);
    assert.equal(sanitizeDemandSearchQuery("/etc/passwd"), null);
    assert.equal(sanitizeDemandSearchQuery("/proc/self/environ"), null);
    assert.equal(sanitizeDemandSearchQuery(".env"), null);
    assert.equal(sanitizeDemandSearchQuery("encodeURIComponent(e)"), null);
    assert.equal(sanitizeDemandSearchQuery("http://169.254.169.254/latest/meta-data"), null);
    assert.ok((sanitizeDemandSearchQuery("слово ".repeat(50)) ?? "").length <= 80);

    const topicCorpus = ["пятно кофе на диване", "запах пластика в квартире", "следы на ковролине в офисе"];
    assert.equal(
      extractDemandTopicQuery("у Ольги на улице Ленина 15 пятно кофе на диване", topicCorpus),
      "пятно кофе на диване"
    );
    assert.equal(extractDemandTopicQuery("запах горелого пластика в квартире", topicCorpus), "запах пластика в квартире");
    assert.equal(extractDemandTopicQuery("у Ольги на улице Ленина 15", topicCorpus), null);
  assert.equal(extractDemandTopicQuery("Петрова-пятно на диване", topicCorpus), "пятно на диване");
  });

  it("rejects an oversized assistant payload before parsing it", async () => {
    const { POST } = await import("../app/api/assistant/route.js");
    const res = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json", "content-length": "9000000" },
        body: JSON.stringify({ message: "диван" }),
      })
    );
    assert.equal(res.status, 413);
  });

  it("requires a JSON content type so cross-site simple-form posts cannot spend AI budget", async () => {
    const { POST } = await import("../app/api/assistant/route.js");
    const res = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ message: "вино на диване" }),
      })
    );
    assert.equal(res.status, 415);
  });

  it("enforces the assistant body cap on the actual stream, not only content-length", async () => {
    const { POST } = await import("../app/api/assistant/route.js");
    const res = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: `а${"б".repeat(20_000)}` }),
      })
    );
    assert.equal(res.status, 413);
  });

  it("keeps assistant demand capture Zero-PII and includes it in demand radar", () => {
    const route = readFileSync("app/api/assistant/route.ts", "utf8");
    assert.match(route, /extractDemandTopicQuery/);
    assert.match(route, /capture: "domain-topic-v2"/);
    assert.match(route, /!answer\.safetyRefusal/);
    assert.doesNotMatch(route, /query:\s*parsed\.data\.message\.slice/);
    const queries = readFileSync("lib/db/queries.ts", "utf8");
    assert.match(queries, /entity_id IN \('search', 'assistant'\)/);
    assert.match(queries, /meta\.capture !== "domain-topic-v2"/);
  });
});
