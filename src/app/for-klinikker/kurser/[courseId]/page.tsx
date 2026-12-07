// Updated: 2026-12-07 - One page per course, with Event schema on that URL.
import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import {
  buildCourseEventSchema,
  courseDataset,
  formatCourseDateDetails,
  formatCourseDuration,
  formatCourseLocation,
  getCourseAbsoluteUrl,
  getCourseBySlug,
  getCourseDurationDays,
  getCoursePath,
  getCourseSlug,
  getCourseTopics,
  getProviderName,
  getPublicCourseNote,
  getTodayIsoInCopenhagen,
  getCourseStatusBadge,
} from "@/lib/courses";

export const revalidate = 86400;
export const dynamicParams = false;

interface CoursePageProps {
  params: Promise<{ courseId: string }>;
}

export function generateStaticParams() {
  return courseDataset.courses.map((course) => ({
    courseId: getCourseSlug(course),
  }));
}

function getCourseOrNotFound(courseId: string) {
  const course = getCourseBySlug(courseId);
  if (!course) notFound();
  return course;
}

export async function generateMetadata({
  params,
}: CoursePageProps): Promise<Metadata> {
  const { courseId } = await params;
  const course = getCourseOrNotFound(courseId);
  const providerName = getProviderName(
    course.provider,
    courseDataset.provider_abbreviations,
  );
  const title = `${course.title} | Kurser for fysioterapeuter`;
  const description = `${course.title} afholdes ${formatCourseDateDetails(course.date_details)} i ${formatCourseLocation(course.location)}. Udbyder: ${providerName}.`;
  const path = getCoursePath(course);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: getCourseAbsoluteUrl(course),
      type: "website",
      locale: "da_DK",
      siteName: "Fysfinder",
    },
  };
}

export default async function CoursePage({ params }: CoursePageProps) {
  const { courseId } = await params;
  const course = getCourseOrNotFound(courseId);
  const { provider_abbreviations } = courseDataset;
  const todayIso = getTodayIsoInCopenhagen();
  const isUpcoming = course.start_date >= todayIso;
  const eventSchema = isUpcoming
    ? buildCourseEventSchema(course, provider_abbreviations)
    : null;
  const pageUrl = getCourseAbsoluteUrl(course);
  const providerName = getProviderName(course.provider, provider_abbreviations);
  const dateDetails = formatCourseDateDetails(course.date_details);
  const durationDays = getCourseDurationDays(course);
  const duration = durationDays ? formatCourseDuration(durationDays) : null;
  const location = formatCourseLocation(course.location);
  const topics = getCourseTopics(course);
  const publicNote = getPublicCourseNote(course);
  const statusBadge = isUpcoming ? getCourseStatusBadge(course) : null;

  const breadcrumbItems = [
    { text: "For klinikker", link: "/for-klinikker" },
    { text: "Kurser", link: "/for-klinikker/kurser" },
    { text: course.title },
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "For klinikker",
          item: "https://www.fysfinder.dk/for-klinikker",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Kurser",
          item: "https://www.fysfinder.dk/for-klinikker/kurser",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: course.title,
          item: pageUrl,
        },
      ],
    },
    ...(eventSchema
      ? [{ "@context": "https://schema.org", ...eventSchema }]
      : []),
  ];

  return (
    <div className="mx-auto w-full max-w-4xl py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Breadcrumbs items={breadcrumbItems} />

      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-wide text-gray-500">
          {course.type}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#1f2b28] md:text-4xl">
          {course.title}
        </h1>
        <p className="mt-3 text-lg text-gray-600">
          {dateDetails}
          {duration ? ` · ${duration}` : ""} · {location}
        </p>
        {!isUpcoming && (
          <p className="mt-3 text-sm font-medium text-gray-500">
            Dette kursus er afholdt.
          </p>
        )}
        {statusBadge && (
          <p className="mt-3 text-sm font-medium text-[#1f2b28]">
            {statusBadge.label}
          </p>
        )}
      </header>

      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-gray-500">Dato</dt>
          <dd className="font-medium text-[#1f2b28]">{dateDetails}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Sted</dt>
          <dd className="font-medium text-[#1f2b28]">
            {location} · {course.format}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Udbyder</dt>
          <dd className="font-medium text-[#1f2b28]">{providerName}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Pris</dt>
          <dd className="font-medium text-[#1f2b28]">
            {course.price_text ?? "Ikke oplyst"}
          </dd>
        </div>
        {topics.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="text-gray-500">Emne</dt>
            <dd className="font-medium text-[#1f2b28]">{topics.join(", ")}</dd>
          </div>
        )}
      </dl>

      {publicNote && (
        <p className="mt-6 text-sm text-gray-700">{publicNote}</p>
      )}

      {course.requires_review && isUpcoming && (
        <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Vi har ikke kunnet bekræfte alle oplysninger direkte hos udbyderen.
          Kontrollér dato, pris og sted, før du tilmelder dig.
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <a href={course.source_url} target="_blank" rel="noopener noreferrer">
            Se kurset hos udbyder
            <ExternalLink aria-hidden="true" className="ml-2 h-4 w-4" />
          </a>
        </Button>
        <Button asChild variant="outline">
          <Link href="/for-klinikker/kurser">Alle kurser</Link>
        </Button>
      </div>
    </div>
  );
}
