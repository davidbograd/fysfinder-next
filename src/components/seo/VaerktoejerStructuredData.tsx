// Tool JSON-LD. FAQPage for BMI and the calorie calculator stays here because
// those articles have no FAQ block. Other FAQ blocks come from FaqSection.
import { ToolSlug } from "@/lib/tools/registry";
import {
  resolvePublishedToolRating,
  ToolRatingStats,
} from "@/lib/tools/tool-ratings";

interface StructuredDataProps {
  type: "overview" | "tool";
  name: string;
  description: string;
  breadcrumbs: {
    text: string;
    link?: string;
  }[];
  tools?: {
    title: string;
    description: string;
    href: string;
    imageUrl: string;
    imageAlt: string;
  }[];
  toolType?: "calculator" | "translator" | "screening";
  calculatorType?: "bmi" | "calorie" | "rm" | "other";
  toolSlug?: ToolSlug;
  ratingStats?: ToolRatingStats;
}

export default function VaerktoejerStructuredData({
  type,
  name,
  description,
  breadcrumbs,
  tools,
  toolType,
  calculatorType,
  toolSlug,
  ratingStats,
}: StructuredDataProps) {
  const baseUrl = "https://www.fysfinder.dk";

  // Published rating for this tool, or null when it has not earned one yet.
  const publishedRating = toolSlug
    ? resolvePublishedToolRating(toolSlug, ratingStats)
    : null;

  const aggregateRating = publishedRating
    ? { "@type": "AggregateRating", ...publishedRating }
    : null;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@id": item.link ? `${baseUrl}${item.link}` : undefined,
        name: item.text,
      },
    })),
  };

  // Enhanced WebApplication schema for tool pages
  const webAppSchema =
    type === "tool"
      ? {
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name,
          description,
          applicationCategory: "HealthApplication",
          operatingSystem: "Web",
          browserRequirements: "JavaScript enabled",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "DKK",
            availability: "https://schema.org/InStock",
          },
          provider: {
            "@type": "Organization",
            name: "Fysfinder",
            url: baseUrl,
          },
          featureList: [
            "Gratis beregning",
            "Øjeblikkelige resultater",
            "Ingen registrering påkrævet",
            "Mobilvenlig",
          ],
          audience: {
            "@type": "Audience",
            audienceType: "Sundhedsinteresserede",
          },
          // Calculators carry their rating on the SoftwareApplication schema
          // below, so it is only attached here for the non-calculator tools.
          ...(toolType !== "calculator" && aggregateRating
            ? { aggregateRating }
            : {}),
        }
      : null;

  // HowTo schema removed - no steps needed

  // FAQ schema for the calculators that do not have an "Ofte stillede spørgsmål"
  // block in their markdown. Pages with that block emit FAQPage from FaqSection,
  // so RM is intentionally not duplicated here.
  const getFAQSchema = () => {
    if (calculatorType === "bmi") {
      return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Hvad er BMI?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "BMI (Body Mass Index) er en beregning der bruges til at vurdere om din vægt er sund i forhold til din højde. Det beregnes ved at dividere vægten i kg med højden i meter i anden potens.",
            },
          },
          {
            "@type": "Question",
            name: "Hvad er et normalt BMI?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Et normalt BMI er mellem 18,5 og 24,9 ifølge Verdenssundhedsorganisationen (WHO). Under 18,5 betragtes som undervægt, 25-29,9 som overvægt, og 30+ som svært overvægt.",
            },
          },
          {
            "@type": "Question",
            name: "Er BMI-beregneren gratis at bruge?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Ja, vores BMI-beregner er helt gratis at bruge. Du behøver ikke at registrere dig eller give personlige oplysninger.",
            },
          },
          {
            "@type": "Question",
            name: "Tager BMI højde for muskelmasse?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Nej, BMI tager ikke højde for muskelmasse eller fedtfordeling. Derfor kan atleter med høj muskelmasse have et højt BMI uden at være overvægtige.",
            },
          },
        ],
      };
    } else if (calculatorType === "calorie") {
      return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Hvad er TDEE?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "TDEE (Total Daily Energy Expenditure) er dit totale daglige energiforbrug, som inkluderer grundstofskifte (BMR), fysisk aktivitet og fordøjelse.",
            },
          },
          {
            "@type": "Question",
            name: "Hvad er BMR?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "BMR (Basal Metabolic Rate) eller grundstofskifte er det antal kalorier din krop forbrænder i hvile for at opretholde basale kropsfunktioner som vejrtrækning og blodcirkulation.",
            },
          },
          {
            "@type": "Question",
            name: "Hvor mange kalorier skal jeg spise for at tabe mig?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "For at tabe vægt skal du spise færre kalorier end din TDEE. Et moderat kalorieunderskud på 300-500 kalorier om dagen vil resultere i et gradvist og sundt vægttab.",
            },
          },
          {
            "@type": "Question",
            name: "Er kalorieberegneren præcis?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Kalorieberegneren giver et godt estimat baseret på videnskabeligt anerkendte formler. Individuelle forskelle kan dog påvirke dit faktiske kaloriebehov.",
            },
          },
        ],
      };
    }
    return null;
  };

  const faqSchema = getFAQSchema();

  // Calculator-specific schema
  const calculatorSchema =
    toolType === "calculator"
      ? {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name,
          description,
          applicationCategory: "CalculatorApplication",
          applicationSubCategory:
            calculatorType === "bmi"
              ? "BMI Calculator"
              : calculatorType === "calorie"
              ? "Calorie Calculator"
              : calculatorType === "rm"
              ? "RM Calculator"
              : "Calculator",
          operatingSystem: "Web",
          permissions: "none",
          isAccessibleForFree: true,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "DKK",
          },
          ...(aggregateRating ? { aggregateRating } : {}),
        }
      : null;

  // Schema for the overview page
  const overviewSchema =
    type === "overview" && tools
      ? {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name,
          description,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: tools.map((tool, index) => ({
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "WebApplication",
                name: tool.title,
                description: tool.description,
                applicationCategory: "HealthApplication",
                operatingSystem: "Web",
                offers: {
                  "@type": "Offer",
                  price: "0",
                  priceCurrency: "DKK",
                  availability: "https://schema.org/InStock",
                },
                provider: {
                  "@type": "Organization",
                  name: "Fysfinder",
                },
                image: `${baseUrl}${tool.imageUrl}`,
                url: `${baseUrl}${tool.href}`,
              },
            })),
          },
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {webAppSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
        />
      )}
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      {calculatorSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(calculatorSchema) }}
        />
      )}
      {overviewSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(overviewSchema) }}
        />
      )}
    </>
  );
}
