import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import sitemap from "../app/sitemap.js";
import { getFallbackCompanies, getFallbackSolutions } from "../lib/db/fallback.js";
import {
  cityStaticParams,
  getFooterCityLinks,
  getIndexableCities,
  getIndexableLandings,
  resolveCityParams,
  resolveLandingParams,
} from "../lib/landing.js";
import { buildSolutionFaq, buildSolutionJsonLd, serializeJsonLd } from "../lib/solutions/structured-data.js";
import { CATEGORY_GUIDES } from "../lib/landings/category-guides.js";
import { CATEGORIES } from "../lib/categories.js";
import { getFooterLandingLinksByCity } from "../lib/landing.js";
import { absoluteUrl, cityAlternates, pageAlternates, pageSocialMeta } from "../lib/site.js";
import { NextRequest } from "next/server";
import { proxy } from "../proxy.js";
import { buildCompanyProfileInsights, selectRelatedSolutionsForCompany } from "../lib/companies/profile-insights.js";
import { companyCategoryHref } from "../lib/companies/navigation.js";


describe("canonical host redirects", () => {
  it("redirects apex and www HTTP URLs to the HTTPS apex while preserving path and query", () => {
    for (const source of [
      "http://chistolab.pro/solutions?type=stain",
      "http://www.chistolab.pro/rating?verified=1",
    ]) {
      const response = proxy(new NextRequest(source));
      assert.equal(response.status, 301);
      const target = new URL(response.headers.get("location") ?? "");
      assert.equal(target.protocol, "https:");
      assert.equal(target.hostname, "chistolab.pro");
      assert.ok(target.pathname === "/solutions" || target.pathname === "/rating");
      assert.ok(target.search.length > 0);
    }
  });

  it("still redirects HTTPS www but leaves HTTPS apex and local development alone", () => {
    const www = proxy(new NextRequest("https://www.chistolab.pro/brands"));
    assert.equal(www.status, 301);
    assert.equal(www.headers.get("location"), "https://chistolab.pro/brands");

    const apex = proxy(new NextRequest("https://chistolab.pro/brands"));
    assert.equal(apex.status, 200);
    assert.equal(apex.headers.get("location"), null);

    const local = proxy(new NextRequest("http://localhost:3000/brands"));
    assert.equal(local.status, 200);
    assert.equal(local.headers.get("location"), null);
  });
});


describe("company profile SEO insights", () => {
  it("uses only existing trust signals and turns missing evidence into pre-order questions", () => {
    const companies = getFallbackCompanies();
    const verified = companies.find((company) => company.slug === "spectrclean");
    const sparse = companies.find((company) => company.slug === "chistiy-kit");
    assert.ok(verified && sparse);

    const verifiedInsights = buildCompanyProfileInsights(verified);
    assert.ok(verifiedInsights.visibleFacts.some((fact) => fact.includes("сверены редакцией")));
    assert.ok(verifiedInsights.visibleFacts.some((fact) => fact.includes("стартовая цена")));
    assert.ok(verifiedInsights.clarificationQuestions.some((question) => question.includes("независимые отзывы")));

    const sparseInsights = buildCompanyProfileInsights(sparse);
    assert.ok(!sparseInsights.visibleFacts.some((fact) => fact.includes("сверены редакцией")));
    assert.ok(sparseInsights.clarificationQuestions.some((question) => question.includes("химия и техника")));
    assert.ok(sparseInsights.clarificationQuestions.some((question) => question.includes("договор")));
  });

  it("links companies only to published protocols of their own service categories", () => {
    const company = getFallbackCompanies().find((item) => item.slug === "spectrclean");
    assert.ok(company);
    const related = selectRelatedSolutionsForCompany(company, getFallbackSolutions());
    assert.ok(related.length > 0);
    assert.ok(related.every((solution) => solution.status === "published"));
    assert.ok(related.every((solution) => solution.relatedCategory && company.categories.includes(solution.relatedCategory)));
    assert.ok(related.every((solution) => solution.slug && solution.title));
  });
});


describe("company structured data integrity", () => {
  it("does not claim LocalBusiness rich data when the address is unverified", () => {
    const page = readFileSync(new URL("../app/companies/[slug]/page.tsx", import.meta.url), "utf8");
    assert.ok(page.includes('company.address ? "LocalBusiness" : "Organization"'), "company schema must fall back to Organization without a verified street address");
    assert.ok(page.includes("company.address && company.priceFrom !== undefined"), "priceRange is a LocalBusiness-only property and must not appear on Organization fallback");
  });
});

describe("brand profile SEO transparency", () => {
  it("explains the public trust-index formula and links the advertising policy", () => {
    const page = readFileSync(new URL("../app/brands/[slug]/page.tsx", import.meta.url), "utf8");
    assert.ok(page.includes("BRAND_SCORE_WEIGHTS"), "brand profile must expose score weights");
    assert.ok(page.includes("использование профи"), "brand profile must separate adoption evidence");
    assert.ok(page.includes("интерес читателей"), "brand profile must separate audience interest");
    assert.ok(page.includes('href="/advertising"'), "brand profile must link advertising independence policy");
    assert.ok(page.includes("не оценка качества продукта"), "brand profile must not present the index as product-quality verdict");
  });

  it("does not emit Product rich-result schema on multi-product brand profiles", () => {
    const page = readFileSync(new URL("../app/brands/[slug]/page.tsx", import.meta.url), "utf8");
    assert.ok(!page.includes('"@type": "Product"'), "brand profiles list multiple products and must not claim single-product rich results");
  });
});


describe("company navigation for closed markets", () => {
  it("falls back to the rating instead of linking disabled-market landings that 404", () => {
    assert.equal(companyCategoryHref("almaty", "apartments", false), "/rating?category=apartments");
    assert.equal(companyCategoryHref(undefined, "apartments", true), "/rating?category=apartments");
    assert.equal(companyCategoryHref("minsk", "apartments", true), "/minsk/uborka-kvartir");
  });
});

describe("regional SEO architecture", () => {
  it("exposes city hubs only for open cities", () => {
    assert.deepEqual(
      cityStaticParams().map((p) => p.city).sort(),
      ["minsk", "moscow"]
    );
    assert.equal(resolveCityParams("minsk")?.city.slug, "minsk");
    assert.equal(resolveCityParams("spb"), undefined);
    // Рынок KZ закрыт флагом — хаб Алматы не генерируется.
    assert.equal(resolveCityParams("almaty"), undefined);
    assert.equal(resolveCityParams("companies"), undefined);
    assert.equal(resolveLandingParams("moscow", "uborka-kvartir")?.category.id, "apartments");
    assert.equal(resolveLandingParams("moscow", "ne-sushchestvuet"), undefined);
  });

  it("maps regional hreflang to the first open city of each market", () => {
    const moscow = cityAlternates("moscow", "uborka-kvartir");
    assert.equal(moscow.canonical, absoluteUrl("/moscow/uborka-kvartir"));
    const languages = moscow.languages ?? {};
    assert.equal(languages["ru-BY"], absoluteUrl("/minsk/uborka-kvartir"));
    assert.equal(languages["ru-RU"], absoluteUrl("/moscow/uborka-kvartir"));
    // Закрытый рынок не попадает в hreflang-кластер.
    assert.equal(languages["ru-KZ"], undefined);
    // x-default стабилен внутри кластера: первый индексируемый рынок (BY → minsk),
    // а не canonical текущей страницы.
    assert.equal(languages["x-default"], absoluteUrl("/minsk/uborka-kvartir"));

    const hub = cityAlternates("moscow");
    assert.equal((hub.languages ?? {})["ru-RU"], absoluteUrl("/moscow"));
    assert.equal((hub.languages ?? {})["x-default"], absoluteUrl("/minsk"));
  });

  it("drops hreflang alternates for thin regional pages", () => {
    // В обоих открытых городах сейчас хватает компаний во всех категориях,
    // поэтому тонкость моделируем явным includeCitySlugs.
    const alternates = cityAlternates("moscow", "uborka-posle-remonta", { includeCitySlugs: new Set(["minsk"]) });
    const languages = alternates.languages ?? {};
    // Москва не входит в список индексируемых для категории — её hreflang не отдаётся.
    assert.equal(languages["ru-RU"], undefined);
    assert.equal(languages["ru-BY"], absoluteUrl("/minsk/uborka-posle-remonta"));
    assert.equal(languages["x-default"], absoluteUrl("/minsk/uborka-posle-remonta"));
  });

  it("keeps indexable city hubs and landings consistent with the company threshold", () => {
    const companies = getFallbackCompanies();
    const cities = getIndexableCities(companies).map((c) => c.city);
    assert.ok(cities.includes("minsk"));
    assert.ok(cities.includes("moscow"));
    // Закрытый рынок исключён из хабов даже при наличии компаний в данных.
    assert.ok(!cities.includes("almaty"));
    assert.deepEqual(getIndexableCities([]), []);

    const landings = getIndexableLandings(companies);
    assert.ok(landings.length > 0);
    assert.ok(landings.every((l) => cities.includes(l.city)));
    assert.deepEqual(getIndexableLandings([]), []);

    const footerCities = getFooterCityLinks(companies);
    assert.deepEqual(
      footerCities.map((l) => l.href).sort(),
      ["/minsk", "/moscow"]
    );
  });
});

describe("sitemap", () => {
  it("includes static pages, city hubs and only indexable landings", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    for (const path of ["/", "/solutions", "/rating", "/brands", "/terms", "/privacy"]) {
      assert.ok(urls.includes(absoluteUrl(path)), `missing ${path}`);
    }
    for (const city of ["/minsk", "/moscow"]) {
      assert.ok(urls.includes(absoluteUrl(city)), `missing city hub ${city}`);
    }
    const companies = getFallbackCompanies();
    const landings = getIndexableLandings(companies);
    for (const { city, category } of landings) {
      assert.ok(urls.includes(absoluteUrl(`/${city}/${category}`)), `missing landing /${city}/${category}`);
    }
    // Страниц закрытых рынков и скрытых городов в sitemap нет.
    assert.ok(!urls.some((u) => u.includes("/almaty") || u.includes("/spb") || u.includes("/brest")));
    // Обратная проверка: в sitemap только индексируемые посадочные, без «тонких».
    const indexableSet = new Set(landings.map((l) => absoluteUrl(`/${l.city}/${l.category}`)));
    const citySlugs = new Set(cityStaticParams().map((p) => p.city));
    for (const url of urls) {
      const match = url.match(/\/([^/]+)\/([^/]+)$/);
      if (match && citySlugs.has(match[1])) {
        assert.ok(indexableSet.has(url), `thin landing in sitemap: ${url}`);
      }
    }
  });
});

describe("social metadata", () => {
  it("keeps a fallback large image when a page overrides nested OpenGraph metadata", () => {
    const meta = pageSocialMeta("/rating", "Рейтинг", "Описание");
    assert.ok(meta.openGraph.images);
    const ogImage = meta.openGraph.images[0];
    assert.equal(ogImage.url, absoluteUrl("/opengraph-image"));
    assert.equal(ogImage.width, 1200);
    assert.equal(ogImage.height, 630);
    assert.deepEqual(meta.twitter.images, [absoluteUrl("/opengraph-image")]);

    const ownImageMeta = pageSocialMeta("/solutions/vino-na-divane", "Протокол", "Описание", "article", { includeFallbackImage: false });
    assert.equal("images" in ownImageMeta.openGraph, false);
    assert.equal("images" in ownImageMeta.twitter, false);
  });
});

describe("solution structured data", () => {
  const solution = getFallbackSolutions()[0];
  const url = absoluteUrl(`/solutions/${solution.slug}`);
  const faq = buildSolutionFaq(solution, []);
  const jsonLd = buildSolutionJsonLd(solution, url, faq, [
    { name: "Главная", url: absoluteUrl("/") },
    { name: solution.title, url },
  ]);

  it("emits HowTo + FAQPage + BreadcrumbList without a hardcoded currency", () => {
    const graph = jsonLd["@graph"] as Record<string, unknown>[];
    const types = graph.map((n) => n["@type"]);
    assert.ok(types.includes("HowTo"));
    assert.ok(types.includes("FAQPage"));
    assert.ok(types.includes("BreadcrumbList"));
    const serialized = JSON.stringify(jsonLd);
    assert.ok(!serialized.includes('"currency":"BYN"'));
    const howTo = graph.find((n) => n["@type"] === "HowTo") as Record<string, unknown>;
    assert.ok(Array.isArray(howTo.image));
    // author/publisher ссылаются на единый узел Organization по @id
    assert.equal((howTo.author as Record<string, unknown>)["@id"], `${absoluteUrl("/")}#organization`);
    assert.equal((howTo.publisher as Record<string, unknown>)["@id"], `${absoluteUrl("/")}#organization`);
    // E-E-A-T: проверяющий, документированная дата контентной партии и честная дата реальной актуализации.
    assert.equal(typeof howTo.reviewedBy, "object");
    assert.equal(howTo.datePublished, "2026-10-16");
    assert.ok(typeof howTo.dateModified === "string");
    // Свободный текст стоимости не должен попадать в estimatedCost
    assert.equal(howTo.estimatedCost, undefined);
  });


  it("omits dateModified for protocols without a verified editorial correction", () => {
    const unreviewed = getFallbackSolutions().find((item) => item.slug === "mandarin-na-kovre");
    assert.ok(unreviewed);
    const graph = buildSolutionJsonLd(unreviewed, absoluteUrl(`/solutions/${unreviewed.slug}`), [], [])["@graph"] as Record<string, unknown>[];
    const howTo = graph.find((node) => node["@type"] === "HowTo") as Record<string, unknown>;
    assert.equal(howTo.datePublished, "2026-12-17");
    assert.equal(howTo.dateModified, undefined);
  });

  it("escapes < in serialized JSON-LD", () => {
    const out = serializeJsonLd({ html: "<script>" });
    assert.ok(!out.includes("<script>"));
    assert.ok(out.includes("\\u003c"));
  });
});

describe("category guides and footer linking", () => {
  it("provides unique guide content for every category", () => {
    for (const category of CATEGORIES) {
      const guide = CATEGORY_GUIDES[category.id];
      assert.ok(guide, `missing guide for ${category.id}`);
      assert.ok(guide.priceFactors.length >= 4, `${category.id}: priceFactors`);
      assert.ok(guide.checklist.length >= 5, `${category.id}: checklist`);
      assert.ok(guide.faq.length >= 4, `${category.id}: faq`);
      // Страница мульти-рыночная — валюта не должна быть зашита в текст гайда.
      for (const item of guide.faq) {
        assert.ok(!item.answer.includes("BYN"), `${category.id}: hardcoded currency in "${item.question}"`);
      }
    }
  });

  it("footer links only indexable landings of open cities", () => {
    const companies = getFallbackCompanies();
    const byCity = getFooterLandingLinksByCity(companies);
    const indexable = new Set(getIndexableLandings(companies).map((l) => `/${l.city}/${l.category}`));
    assert.ok(byCity.length >= 2, "expected at least 2 indexable cities");
    for (const city of byCity) {
      assert.ok(city.links.length > 0, `city ${city.cityName} has no links`);
      for (const link of city.links) {
        assert.ok(indexable.has(link.href), `non-indexable link ${link.href}`);
      }
    }
    // Без компаний посадочные «тонкие» — ссылок на noindex-страницы нет.
    assert.deepEqual(getFooterLandingLinksByCity([]), []);
  });
});

describe("llms.txt", () => {
  it("describes the platform and links key sections and protocols", async () => {
    const { GET } = await import("../app/llms.txt/route.js");
    const response = await GET();
    assert.equal(response.headers.get("content-type"), "text/plain; charset=utf-8");
    const text = await response.text();
    assert.ok(text.includes("ChistoLab"));
    assert.ok(text.includes("/solutions"));
    assert.ok(text.includes("/rating/methodology"));
    assert.ok(text.includes("/solutions/vino-na-divane"));
    assert.ok(text.includes("/minsk"));
  });
});
