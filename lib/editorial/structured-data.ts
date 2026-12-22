import type { EditorialArticle } from "./types";
import { editorialPath, editorialHubPath, editorialKindLabel } from "./index";
import { absoluteUrl, ORGANIZATION_ID } from "@/lib/site";

export function buildEditorialJsonLd(article: EditorialArticle) {
  const url = absoluteUrl(editorialPath(article));
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: article.title,
      description: article.metaDescription,
      datePublished: article.datePublished,
      ...(article.dateModified ? { dateModified: article.dateModified } : {}),
      author: { "@id": ORGANIZATION_ID },
      publisher: { "@id": ORGANIZATION_ID },
      mainEntityOfPage: url,
      articleSection: editorialKindLabel(article.kind),
      citation: article.sources.map((source) => source.url),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumbs`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Главная", item: absoluteUrl("/") },
        {
          "@type": "ListItem",
          position: 2,
          name: article.kind === "appliance" ? "Техника" : "Средства и химия",
          item: absoluteUrl(editorialHubPath(article.kind)),
        },
        { "@type": "ListItem", position: 3, name: article.title, item: url },
      ],
    },
  ];

  if (article.steps?.length) {
    graph.push({
      "@type": "HowTo",
      "@id": `${url}#howto`,
      name: article.title,
      description: article.directAnswer,
      author: { "@id": ORGANIZATION_ID },
      step: article.steps.map((step, index) => ({
        "@type": "HowToStep",
        position: index + 1,
        name: step.title,
        text: step.text,
        url: `${url}#step-${index + 1}`,
      })),
    });
  }

  if (article.faq.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: article.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  if (article.schemaProduct) {
    graph.push({
      "@type": "Product",
      "@id": `${url}#product`,
      name: article.schemaProduct.name,
      brand: { "@type": "Brand", name: article.schemaProduct.brand },
      category: "Профессиональная чистящая химия",
      description: article.metaDescription,
      url,
      isRelatedTo: { "@id": `${url}#article` },
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}
