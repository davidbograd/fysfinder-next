// Updated: 2026-12-07 - Balance the blog heading and keep the intro from leaving a short last line.
import { BlogList } from "@/components/features/blog-og-ordbog/BlogList";
import { getBlogPosts } from "@/lib/blog";
import { getAuthorForStructuredData } from "@/lib/authors";
import type { BlogPost } from "@/lib/blog";

interface BlogStructuredDataProps {
  posts: BlogPost[];
}

function BlogStructuredData({ posts }: BlogStructuredDataProps) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": ["WebPage", "Blog", "CollectionPage"],
    name: "Fysfinder Blog",
    description: "Læs de seneste blogindlæg om fysioterapi, sundhed og velvære",
    author: {
      "@type": "Person",
      name: "Joachim Bograd",
      jobTitle: "Fysioterapeut",
      description:
        "Uddannet Bachelor i fysioterapi fra Københavns Professionshøjskole",
      sameAs: ["https://www.linkedin.com/in/joachim-bograd-43b0a120a/"],
      affiliation: {
        "@type": "MedicalOrganization",
        name: "Fysfinder",
        url: "https://www.fysfinder.dk",
      },
    },
    about: {
      "@type": "MedicalSpecialty",
      name: "Fysioterapi",
      relevantSpecialty: {
        "@type": "MedicalSpecialty",
        name: "Physical Therapy",
      },
    },
    specialty: "Fysioterapi",
    medicalAudience: "Patienter og sundhedsprofessionelle",
    blogPosts: posts.map((post) => {
      const authorData = getAuthorForStructuredData(post.author);
      return {
        "@type": "BlogPosting",
        name: post.title,
        description: post.description,
        datePublished: post.datePublished,
        url: `https://www.fysfinder.dk/blog/${post.slug}`,
        author: authorData || {
          "@type": "Person",
          name: "Joachim Bograd",
          jobTitle: "Fysioterapeut",
        },
      };
    }),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}

export const metadata = {
  title: "Fysfinder blog | Alt om fysioterapi, sundhed og velvære",
  description: "Læs de seneste blogindlæg om fysioterapi, sundhed og velvære",
};

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <div className="container mx-auto py-8">
      <BlogStructuredData posts={posts} />
      <div className="max-w-7xl mx-auto">
        <div className="mb-12">
          <h1 className="mb-4 text-balance text-3xl font-bold md:text-4xl">
            Fysfinder Blog
          </h1>
          <p className="max-w-2xl text-pretty text-xl text-gray-600">
            Her finder du spændende artikler om fysioterapi, sundhed og velvære.
          </p>
        </div>
        <BlogList posts={posts} />
      </div>
    </div>
  );
}
