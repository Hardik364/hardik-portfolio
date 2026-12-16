import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyView } from "@/components/case-study";
import { caseStudies, getCaseStudy, nextCaseStudy } from "@/lib/case-studies";

type Props = { params: Promise<{ slug: string }> };

// Only the case studies that exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cs = getCaseStudy((await params).slug);
  if (!cs) return {};
  const title = `${cs.name} — case study · Hardik Bajaj`;
  const description = `${cs.tagline}. ${cs.summary.split(". ")[0]}.`;
  return {
    title,
    description,
    alternates: { canonical: `/work/${cs.slug}` },
    openGraph: { title, description, type: "article", siteName: "Hardik Bajaj" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const cs = getCaseStudy(slug);
  if (!cs) notFound();
  const index = caseStudies.indexOf(cs);
  return <CaseStudyView cs={cs} next={nextCaseStudy(slug)} index={index} total={caseStudies.length} />;
}
