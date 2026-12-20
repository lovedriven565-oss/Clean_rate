import type { PriceEstimate, Solution } from "@/lib/types";
import { formatMarketCurrency } from "@/lib/format";
import { MARKETS, isCountryCode } from "@/lib/markets";
import { ORGANIZATION_ID, absoluteUrl } from "@/lib/site";
import { solutionCoverWebp } from "./covers";
import { solutionVideoPoster } from "./video-posters";
import { SEVERITY_LABELS, SURFACE_LABELS, howToTitle } from "./meta";
import { getSolutionAnswerGuide } from "./answer-engine";
import { parseVideoSource } from "./video";
import { SOLUTION_VIDEO_UPLOAD_DATES } from "./editorial";


const HOW_TO_TOOL_BRAND_IDS = new Set(["karcher", "bosch", "dyson", "dreame", "vileda-pro"]);

function isHowToTool(product: { brandId?: string }): boolean {
  return Boolean(product.brandId && HOW_TO_TOOL_BRAND_IDS.has(product.brandId));
}

function supplyName(product: { brandName?: string; productName?: string; note?: string }): string {
  if (product.productName) {
    return product.brandName && !product.productName.startsWith(product.brandName)
      ? `${product.brandName} ${product.productName}`
      : product.productName;
  }
  const noteProduct = product.note?.split("—")[0]?.trim();
  return noteProduct || product.brandName || "Профессиональное средство";
}

function conciseStepName(instruction: string): string {
  const clean = instruction.replace(/[.!?\s]+$/, "");
  if (clean.length <= 90) return clean;
  const cut = clean.slice(0, 89);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export interface FaqItem {
  question: string;
  answer: string;
}

function formatEstimate(estimate: PriceEstimate): string {
    // getMarket намеренно откатывает закрытый KZ на BY для пользовательского региона,
  // но смета Алматы должна оставаться в тенге даже до открытия рынка.
  const currency = isCountryCode(estimate.countryCode) ? MARKETS[estimate.countryCode].currency : undefined;
  const min = currency ? formatMarketCurrency(estimate.priceMin, currency) : `${estimate.priceMin} ${estimate.currency}`;
  const max = currency ? formatMarketCurrency(estimate.priceMax, currency) : `${estimate.priceMax} ${estimate.currency}`;
  const unit = estimate.unit ? ` за ${estimate.unit}` : "";
  // В seed город хранится в именительном падеже («Москва»), а в FAQ нужен предложный («в Москве»).
  const marketCity = isCountryCode(estimate.countryCode)
    ? MARKETS[estimate.countryCode].cities.find((city) => city.name === estimate.city)
    : undefined;
  const city = estimate.city ? ` в ${marketCity?.nameIn ?? estimate.city}` : "";
  return `${min} – ${max}${unit}${city}`;
}

/**
 * FAQ собирается из данных решения — один источник и для UI-аккордеона, и для FAQPage JSON-LD.
 * Сметы передаются по всем рынкам, чтобы статическая страница отвечала на вопрос о цене без cookie.
 */
export function buildSolutionFaq(solution: Solution, estimates: PriceEstimate[] = []): FaqItem[] {
  const guide = getSolutionAnswerGuide(solution);
  const faq: FaqItem[] = [
    {
      question: `Что делать в первую очередь по протоколу «${solution.title.toLowerCase()}»?`,
      answer: guide.directAnswer,
    },
    {
      question: `Можно ли убрать «${solution.title.toLowerCase()}» самостоятельно?`,
      answer: `Да, если случай ${SEVERITY_LABELS[solution.severity].toLowerCase()}. Используйте протокол из ${solution.diySteps.length} шагов на этой странице, обязательно соблюдайте запреты и сначала проверьте средство на скрытом участке.`,
    },
    {
      question: "Когда лучше вызвать профессионала?",
      answer: solution.whenToCallPro,
    },
  ];

  if (solution.warnings.length > 0) {
    faq.push({
      question: "Чего нельзя делать?",
      answer: solution.warnings.join(" "),
    });
  }

  if (solution.diyCostNote) {
    faq.push({
      question: "Сколько стоит решить задачу самостоятельно?",
      answer: `Ориентировочно ${solution.diyCostNote}.`,
    });
  }

  if (estimates.length > 0) {
    faq.push({
      question: "Сколько стоит вызвать мастера?",
      answer: `Ориентир по рынкам: ${estimates.map(formatEstimate).join("; ")}.${
        solution.proTimeNote ? ` Время работы — ${solution.proTimeNote}.` : ""
      }`,
    });
  }

  return faq;
}

export function buildSolutionJsonLd(
  solution: Solution,
  url: string,
  faq: FaqItem[],
  breadcrumbs: { name: string; url: string }[]
) {
  // Источники → citation только для реальных URL; текстовые референсы
  // (техкарты, стандарты) остаются в UI и не попадают в schema.
  const citations = (solution.sources ?? []).filter((s) => /^https?:\/\//.test(s));

  const howTo: Record<string, unknown> = {
    "@type": "HowTo",
    "@id": `${url}#howto`,
    name: howToTitle(solution),
    description: getSolutionAnswerGuide(solution).directAnswer,
    image: [absoluteUrl(solutionCoverWebp(solution, 1280))],
    author: { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
    ...(solution.reviewedBy
      ? {
          reviewedBy: {
            "@type": "Organization",
            "@id": ORGANIZATION_ID,
            name: solution.reviewedBy,
            url: absoluteUrl("/"),
          },
        }
      : {}),
    ...(solution.datePublished ? { datePublished: solution.datePublished } : {}),
    ...(solution.dateModified ? { dateModified: solution.dateModified } : {}),
    ...(citations.length > 0 ? { citation: citations.map((url) => ({ "@type": "CreativeWork", url })) } : {}),
    supply: (solution.recommendedProducts ?? [])
      .filter((product) => !isHowToTool(product))
      .map((product) => ({
        "@type": "HowToSupply",
        name: supplyName(product),
      })),
    tool: (solution.recommendedProducts ?? [])
      .filter(isHowToTool)
      .map((product) => ({
        "@type": "HowToTool",
        name: supplyName(product),
      })),
    step: solution.diySteps.map((step) => ({
      "@type": "HowToStep",
      position: step.order,
      name: conciseStepName(step.instruction),
      text: step.tip ? `${step.instruction} ${step.tip}` : step.instruction,
    })),
    about: { "@type": "Thing", name: SURFACE_LABELS[solution.surface] },
  };

  const faqPage = {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  const breadcrumbList = {
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };

  const graph: Record<string, unknown>[] = [howTo, faqPage, breadcrumbList];

  const videoSource = parseVideoSource(solution.videoUrl);
  const videoUploadDate = SOLUTION_VIDEO_UPLOAD_DATES[solution.slug];
  if (videoSource) {
    const videoNode: Record<string, unknown> = {
      "@type": "VideoObject",
      "@id": `${url}#video`,
      name: `Иллюстрация протокола: ${solution.title}`,
      description: getSolutionAnswerGuide(solution).directAnswer,
      thumbnailUrl: [absoluteUrl(solutionVideoPoster(solution.slug) ?? solutionCoverWebp(solution, 1280))],
      ...(videoUploadDate ? { uploadDate: videoUploadDate } : {}),
      ...(videoSource.kind === "iframe"
        ? { embedUrl: videoSource.embedUrl }
        : { contentUrl: videoSource.url }),
    };
    graph.push(videoNode);
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/** Безопасная сериализация для <script type="application/ld+json"> */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
