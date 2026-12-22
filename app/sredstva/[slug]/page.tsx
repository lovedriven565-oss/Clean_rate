import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { EditorialArticlePage } from "@/components/editorial/EditorialArticlePage";
import { editorialPath, getEditorialArticle, getEditorialArticlesByKind } from "@/lib/editorial";
import { buildEditorialJsonLd } from "@/lib/editorial/structured-data";
import { getAllSolutions } from "@/lib/db/queries";
import { pageAlternates, pageSocialMeta } from "@/lib/site";
import { serializeJsonLd } from "@/lib/solutions/structured-data";

export function generateStaticParams() {
  return getEditorialArticlesByKind("ingredient")
    .concat(getEditorialArticlesByKind("product"))
    .map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = getEditorialArticle("ingredient", slug) ?? getEditorialArticle("product", slug);
  if (!article) return {};
  const path = editorialPath(article);
  return {
    title: article.metaTitle,
    description: article.metaDescription,
    alternates: pageAlternates(path),
    ...pageSocialMeta(path, article.metaTitle, article.metaDescription, "article"),
  };
}

export default async function ChemistryArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getEditorialArticle("ingredient", slug) ?? getEditorialArticle("product", slug);
  if (!article) notFound();

  const solutions = await getAllSolutions();
  const jsonLd = buildEditorialJsonLd(article);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <EditorialArticlePage article={article} solutions={solutions} />
      <Footer />
    </div>
  );
}
