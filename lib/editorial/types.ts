export type EditorialKind = "ingredient" | "product" | "appliance";

export interface EditorialTable {
  caption: string;
  columns: string[];
  rows: string[][];
}

export interface EditorialStep {
  title: string;
  text: string;
}

export interface EditorialSource {
  label: string;
  url: string;
  note?: string;
}

export interface EditorialFaq {
  question: string;
  answer: string;
}

export interface EditorialArticle {
  kind: EditorialKind;
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  teaser: string;
  directAnswer: string;
  intro: string[];
  facts: { label: string; value: string; note?: string }[];
  comparison?: EditorialTable;
  worksWhen: string[];
  doesNotWorkWhen: string[];
  steps?: EditorialStep[];
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  mistakes: string[];
  faq: EditorialFaq[];
  sources: EditorialSource[];
  solutionSlugs: string[];
  relatedSlugs: string[];
  productId?: string;
  schemaProduct?: { name: string; brand: string };
  datePublished: string;
  dateModified?: string;
}
