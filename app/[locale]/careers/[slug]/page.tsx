import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPageMetadata } from "@/lib/seo/page-metadata";
import { getCareerJobBySlugAction } from "@/lib/careers/actions";
import { JobDetailTemplate } from "@/components/careers/detail";

interface CareerPageProps { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: CareerPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const job = await getCareerJobBySlugAction(slug);
  if (!job) notFound();
  return getPageMetadata({ locale, path: `/careers/${encodeURIComponent(job.slug)}`,
    title: `${locale === "ar" ? job.titleAr : job.titleEn} — ${locale === "ar" ? "مسند تك" : "Musnad Tech"}`,
    description: locale === "ar" ? job.descriptionAr : job.descriptionEn,
  });
}

export default async function CareerPage({ params }: CareerPageProps) {
  const { locale, slug } = await params;
  return <JobDetailTemplate slug={slug} locale={locale} />;
}
